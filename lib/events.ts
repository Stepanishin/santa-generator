import { db } from "./db";

/** Events we accept from the browser (server-side ones are added by the server only). */
export const CLIENT_EVENTS = [
  "page_view",
  "cta_click",
  "wizard_step",
  "script_generate",
  "script_pick",
  "voice_sample_play",
  "photo_add",
  "audio_preview",
  "checkout_click",
  "inapp_pay_choice",
  "video_play",
  "video_download",
  "video_share",
  "video_copy_link",
] as const;
export type ClientEvent = (typeof CLIENT_EVENTS)[number];
export type ServerEvent = "purchase" | "video_ready" | "video_failed";

export interface EventDoc {
  type: ClientEvent | ServerEvent;
  anonId?: string;
  path?: string;
  referrer?: string;
  utm?: { source?: string; medium?: string; campaign?: string; content?: string };
  props?: Record<string, string | number | boolean>;
  device?: "mobile" | "desktop";
  ts: Date;
}

export async function recordEvent(e: Omit<EventDoc, "ts">): Promise<void> {
  try {
    await (await db()).collection<EventDoc>("events").insertOne({ ...e, ts: new Date() });
  } catch (err) {
    console.error("event not recorded", err);
  }
}
