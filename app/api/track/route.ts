import { z } from "zod";
import { CLIENT_EVENTS, recordEvent } from "@/lib/events";
import { collections } from "@/lib/db";
import { getAnonId } from "@/lib/session";

const Body = z.object({
  type: z.enum(CLIENT_EVENTS),
  path: z.string().max(300).optional(),
  referrer: z.string().max(500).optional(),
  utm: z
    .object({
      source: z.string().max(80).optional(),
      medium: z.string().max(80).optional(),
      campaign: z.string().max(120).optional(),
      content: z.string().max(120).optional(),
    })
    .optional(),
  props: z.record(z.string().max(40), z.union([z.string().max(200), z.number(), z.boolean()])).optional(),
});

const MAX_PER_VISITOR_PER_DAY = 400;

/** First-party analytics: fire-and-forget events from the browser. Always answers 204. */
export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return new Response(null, { status: 204 });
    const anonId = await getAnonId().catch(() => undefined);

    if (anonId) {
      const day = new Date().toISOString().slice(0, 10);
      const { usage } = await collections();
      const doc = await usage.findOneAndUpdate(
        { _id: `anon:${anonId}:events:${day}` },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + 2 * 86400_000) } },
        { upsert: true, returnDocument: "after" },
      );
      if (doc && doc.count > MAX_PER_VISITOR_PER_DAY) return new Response(null, { status: 204 });
    }

    const ua = req.headers.get("user-agent") ?? "";
    if (/bot|crawl|spider|preview|headless/i.test(ua)) return new Response(null, { status: 204 });
    await recordEvent({ ...parsed.data, anonId, device: /Mobi|Android|iPhone/i.test(ua) ? "mobile" : "desktop" });
  } catch {
    // analytics must never break the site
  }
  return new Response(null, { status: 204 });
}
