/**
 * Instagram publishing (Instagram API with Instagram Login, host graph.instagram.com).
 * Reels can't be scheduled via the API, so we keep our own queue (social_queue) and the
 * server ticker publishes due items. The token (60-day, refreshable) is kept in our db.
 */
import { db } from "./db";

const VERSION = process.env.INSTAGRAM_API_VERSION || "v23.0";
/** Instagram-login tokens ("IG…") use graph.instagram.com; Facebook/unified-login tokens ("EAA…") use graph.facebook.com. */
function graphFor(token: string): string {
  return token.startsWith("EAA") ? `https://graph.facebook.com/${VERSION}` : `https://graph.instagram.com/${VERSION}`;
}
const REFRESH_EVERY_MS = 7 * 86400_000;

export interface QueueItem {
  _id: string; // e.g. "ig:f001"
  platform: "instagram";
  videoUrl: string;
  caption: string;
  comment?: string;
  publishAt: Date;
  status: "queued" | "publishing" | "done" | "failed";
  attempts: number;
  mediaId?: string;
  permalink?: string;
  error?: string;
  updatedAt: Date;
}

interface TokenDoc {
  _id: "instagram";
  igUserId: string;
  token: string;
  refreshedAt: Date;
}

async function call<T>(method: "GET" | "POST", path: string, params: Record<string, string>): Promise<T> {
  const body = new URLSearchParams(params);
  const url = path.startsWith("http") ? path : `${graphFor(params.access_token ?? "")}${path}`;
  const res = await fetch(method === "GET" ? `${url}?${body}` : url, {
    method,
    body: method === "POST" ? body : undefined,
    signal: AbortSignal.timeout(60_000),
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok || json.error) throw new Error(`Instagram ${method} ${path}: ${json.error?.message || res.status}`);
  return json;
}

/** Current token: the refreshed one in the db, else the one from env (first run). */
async function credentials(): Promise<{ igUserId: string; token: string }> {
  const col = (await db()).collection<TokenDoc>("integrations");
  const doc = await col.findOne({ _id: "instagram" });
  if (doc) return doc;
  const igUserId = process.env.INSTAGRAM_USER_ID;
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!igUserId || !token) throw new Error("Instagram not connected (INSTAGRAM_USER_ID / INSTAGRAM_ACCESS_TOKEN)");
  await col.updateOne({ _id: "instagram" }, { $set: { igUserId, token, refreshedAt: new Date() } }, { upsert: true });
  return { igUserId, token };
}

/** Long-lived tokens last 60 days; refresh weekly so they never expire. */
export async function refreshTokenIfDue(): Promise<void> {
  const col = (await db()).collection<TokenDoc>("integrations");
  const doc = await col.findOne({ _id: "instagram" });
  // Facebook system-user tokens don't expire; only Instagram-login tokens need refreshing.
  if (!doc || doc.token.startsWith("EAA") || Date.now() - doc.refreshedAt.getTime() < REFRESH_EVERY_MS) return;
  const r = await call<{ access_token: string }>("GET", "https://graph.instagram.com/refresh_access_token", {
    grant_type: "ig_refresh_token",
    access_token: doc.token,
  });
  await col.updateOne({ _id: "instagram" }, { $set: { token: r.access_token, refreshedAt: new Date() } });
}

export async function whoAmI(): Promise<{ id: string; username: string }> {
  const { igUserId, token } = await credentials();
  return call("GET", `/${igUserId}`, { fields: "id,username", access_token: token });
}

async function publishReel(videoUrl: string, caption: string): Promise<{ mediaId: string; permalink?: string }> {
  const { igUserId, token } = await credentials();
  const container = await call<{ id: string }>("POST", `/${igUserId}/media`, {
    media_type: "REELS",
    video_url: videoUrl,
    caption,
    share_to_feed: "true",
    thumb_offset: "2500",
    access_token: token,
  });
  const deadline = Date.now() + 10 * 60_000;
  for (;;) {
    const s = await call<{ status_code: string; status?: string }>("GET", `/${container.id}`, { fields: "status_code,status", access_token: token });
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`container ${s.status_code}: ${s.status ?? ""}`);
    if (Date.now() > deadline) throw new Error("container not ready after 10 min");
    await new Promise((r) => setTimeout(r, 10_000));
  }
  const pub = await call<{ id: string }>("POST", `/${igUserId}/media_publish`, { creation_id: container.id, access_token: token });
  let permalink: string | undefined;
  try {
    permalink = (await call<{ permalink: string }>("GET", `/${pub.id}`, { fields: "permalink", access_token: token })).permalink;
  } catch {
    // informational only
  }
  return { mediaId: pub.id, permalink };
}

/** Publishes due queue items, one at a time. Called by the server ticker. */
export async function publishDue(): Promise<void> {
  if (!process.env.INSTAGRAM_ACCESS_TOKEN && !process.env.INSTAGRAM_USER_ID) return;
  const q = (await db()).collection<QueueItem>("social_queue");
  const item = await q.findOneAndUpdate(
    { status: "queued", publishAt: { $lte: new Date() }, attempts: { $lt: 3 } },
    { $set: { status: "publishing", updatedAt: new Date() }, $inc: { attempts: 1 } },
    { sort: { publishAt: 1 }, returnDocument: "after" },
  );
  if (!item) return;
  try {
    const { mediaId, permalink } = await publishReel(item.videoUrl, item.caption);
    await q.updateOne({ _id: item._id }, { $set: { status: "done", mediaId, permalink, updatedAt: new Date() }, $unset: { error: "" } });
    console.log(`Instagram published ${item._id}: ${permalink ?? mediaId}`);
    if (item.comment) {
      const { token } = await credentials();
      await call("POST", `/${mediaId}/comments`, { message: item.comment, access_token: token }).catch((e) =>
        console.error("IG comment failed", e.message),
      );
    }
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error(`Instagram publish failed ${item._id}:`, error);
    await q.updateOne(
      { _id: item._id },
      { $set: { status: item.attempts >= 3 ? "failed" : "queued", error, updatedAt: new Date(), publishAt: new Date(Date.now() + 15 * 60_000) } },
    );
  }
}
