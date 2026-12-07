import { collections } from "./db";
import { sendGiftEmail } from "./email";
import { publishDue, refreshTokenIfDue } from "./instagram";
import { refreshRender, startRender } from "./render";

const EVERY_MS = 20_000;
/** A project left "queued" this long was paid but never started (crash between steps). */
const STUCK_QUEUED_MS = 2 * 60_000;

let running = false;

/**
 * Drives renders forward without a browser: polls the video model, runs the
 * finishing pass and sends the email even if the buyer closed the tab.
 */
async function tick(): Promise<void> {
  if (running) return;
  running = true;
  try {
    const { projects } = await collections();
    const active = await projects
      .find({ status: { $in: ["rendering", "finishing"] } })
      .limit(50)
      .toArray();
    for (const p of active) {
      await refreshRender(p).catch((e) => console.error("tick refresh", p._id, e));
    }

    const stuck = await projects
      .find({ status: "queued", paidAt: { $exists: true }, updatedAt: { $lt: new Date(Date.now() - STUCK_QUEUED_MS) } })
      .limit(20)
      .toArray();
    for (const p of stuck) {
      await startRender(p._id).catch((e) => console.error("tick start", p._id, e));
    }

    // Scheduled gift deliveries (Dec 24 / Dec 25 mornings).
    const gifts = await projects
      .find({ status: "done", "gift.deliverAt": { $lte: new Date() }, "gift.sentAt": { $exists: false } })
      .limit(50)
      .toArray();
    for (const p of gifts) {
      await sendGiftEmail(p).catch((e) => console.error("tick gift", p._id, e));
    }

    // Instagram queue (Reels can't be scheduled via the API).
    await refreshTokenIfDue().catch((e) => console.error("IG token refresh failed", e));
    await publishDue().catch((e) => console.error("IG publish failed", e));
  } catch (e) {
    console.error("tick failed", e);
  } finally {
    running = false;
  }
}

declare global {
  var __santaTicker: ReturnType<typeof setInterval> | undefined;
}

export function startTicker(): void {
  if (global.__santaTicker || !process.env.MONGODB_URI) return;
  global.__santaTicker = setInterval(tick, EVERY_MS);
  console.log("Render ticker started");
}
