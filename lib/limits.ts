import { collections } from "./db";
import { FREE_GLOBAL_DAILY, FREE_LIMITS } from "./config";

export class LimitError extends Error {
  constructor(public kind: keyof typeof FREE_LIMITS) {
    super(`Daily free limit reached for ${kind}`);
  }
}

/**
 * Counts one free use for the visitor and for their IP.
 */
export async function consumeFree(
  kind: keyof typeof FREE_LIMITS,
  subjects: { anonId: string; ip: string },
): Promise<void> {
  const { usage } = await collections();
  const day = new Date().toISOString().slice(0, 10);
  const limit = FREE_LIMITS[kind];
  // IPs are shared (offices, families), so they get a looser cap.
  const checks: Array<[string, number]> = [
    [`anon:${subjects.anonId}`, limit],
    [`ip:${subjects.ip}`, limit * 4],
    ["global", FREE_GLOBAL_DAILY[kind]],
  ];
  const expiresAt = new Date(Date.now() + 2 * 24 * 3600 * 1000);

  for (const [subject, max] of checks) {
    const doc = await usage.findOneAndUpdate(
      { _id: `${subject}:${kind}:${day}` },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after" },
    );
    if (doc && doc.count > max) throw new LimitError(kind);
  }
}
