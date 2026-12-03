/**
 * Funnel and traffic report from our own events.
 *   npx tsx scripts/stats.ts          # last 7 days
 *   npx tsx scripts/stats.ts 30       # last 30 days
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

(async () => {
  const { db } = await import("../lib/db");
  const days = Number(process.argv[2]) || 7;
  const since = new Date(Date.now() - days * 86400_000);
  const ev = (await db()).collection("events");

  const uniq = async (match: object) => (await ev.distinct("anonId", { ts: { $gte: since }, ...match })).length;
  const count = (match: object) => ev.countDocuments({ ts: { $gte: since }, ...match });

  const visitors = await uniq({ type: "page_view" });
  const steps = [
    ["Visitors", visitors],
    ["Opened wizard", await uniq({ type: "wizard_step", "props.step": 1 })],
    ["Reached Santa step", await uniq({ type: "wizard_step", "props.step": 2 })],
    ["Reached message step", await uniq({ type: "wizard_step", "props.step": 4 })],
    ["Generated a script", await uniq({ type: "script_generate" })],
    ["Reached checkout step", await uniq({ type: "wizard_step", "props.step": 5 })],
    ["Voice preview", await uniq({ type: "audio_preview" })],
    ["Clicked pay", await uniq({ type: "checkout_click" })],
    ["Purchased (live)", await uniq({ type: "purchase", "props.livemode": true })],
  ] as const;
  console.log(`\nFunnel, last ${days} days (unique visitors)`);
  for (const [name, n] of steps) {
    const pct = visitors ? ((Number(n) / visitors) * 100).toFixed(1) : "0";
    console.log(`  ${name.padEnd(24)} ${String(n).padStart(6)}  ${pct.padStart(5)}%`);
  }

  const purchases = await ev.find({ ts: { $gte: since }, type: "purchase", "props.livemode": true }).toArray();
  const revenue = purchases.reduce((s, p) => s + Number(p.props?.amountCents ?? 0), 0) / 100;
  console.log(`\nRevenue: $${revenue.toFixed(2)} from ${purchases.length} orders (fal cost ≈ $${(purchases.length * 2.5).toFixed(2)})`);
  console.log(`Videos ready: ${await count({ type: "video_ready" })}, failed: ${await count({ type: "video_failed" })}`);

  const top = async (field: string, match: object = { type: "page_view" }) =>
    ev
      .aggregate<{ _id: unknown; n: number }>([
        { $match: { ts: { $gte: since }, ...match, [field]: { $exists: true, $ne: null } } },
        { $group: { _id: `$${field}`, visitors: { $addToSet: "$anonId" } } },
        { $project: { n: { $size: "$visitors" } } },
        { $sort: { n: -1 } },
        { $limit: 8 },
      ])
      .toArray();

  const show = (title: string, rows: { _id: unknown; n: number }[], fmt = (v: unknown) => String(v)) => {
    console.log(`\n${title}`);
    if (!rows.length) console.log("  (none)");
    for (const r of rows) console.log(`  ${String(r.n).padStart(5)}  ${fmt(r._id)}`);
  };
  show("Top sources (utm_source)", await top("utm.source"));
  show("Top referrers", await top("referrer"), (v) => {
    try {
      return new URL(String(v)).host;
    } catch {
      return String(v);
    }
  });
  show("Top pages", await top("path"));
  show("Devices", await top("device"));
  show("Top CTA clicks", await top("props.name", { type: "cta_click" }));
  process.exit(0);
})();
