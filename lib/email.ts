import { collections, type Project } from "./db";
import { LEGAL } from "./legal";

function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

function escape(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

async function send(to: string, subject: string, html: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.warn(`Email not configured, skipped: "${subject}" to ${to}`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to, subject, html, text, reply_to: LEGAL.contactEmail }),
  });
  if (!res.ok) {
    console.error("Email send failed", res.status, await res.text().catch(() => ""));
    return false;
  }
  return true;
}

function layout(body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#fbf6ee;font-family:Arial,Helvetica,sans-serif;color:#1f2a24">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid #e7dccb">
<tr><td style="padding:32px">${body}
<p style="margin-top:32px;font-size:12px;color:#888">${escape(LEGAL.brand)} · Questions? Just reply to this email.</p>
</td></tr></table></td></tr></table></body></html>`;
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:#b8332e;color:#fbf6ee;text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:999px">${label}</a>`;
}

const DELIVERY_LABEL = { now: "right now", dec24: "on the morning of December 24", dec25: "on Christmas morning" } as const;

function giftNote(p: Project): string {
  if (!p.gift) return "";
  return `<p style="font-size:14px;line-height:1.5;background:#fbf6ee;border-radius:12px;padding:12px 16px">🎁 We'll also email it to <b>${escape(p.gift.email)}</b> ${DELIVERY_LABEL[p.gift.deliverOn]}.</p>`;
}

/** Emails the video to the gift recipient once (now or at the scheduled morning). */
export async function sendGiftEmail(project: Project): Promise<void> {
  if (!project.gift || project.status !== "done") return;
  const { projects } = await collections();
  const claimed = await projects.updateOne(
    { _id: project._id, "gift.sentAt": { $exists: false } },
    { $set: { "gift.sentAt": new Date() } },
  );
  if (!claimed.modifiedCount) return;
  const from = project.recipient.fromName ? escape(project.recipient.fromName) : "Someone who loves you";
  const name = escape(project.recipient.name);
  const page = `${appUrl()}/v/${project._id}`;
  const ok = await send(
    project.gift.email,
    `🎅 A message from Santa for ${project.recipient.name}`,
    layout(`<h1 style="font-family:Georgia,serif;color:#1d4636;margin:0 0 12px">Santa recorded a message for ${name}!</h1>
<p style="line-height:1.5">${from} asked Santa to send ${name} a special Christmas video. Press play together!</p>
<p style="margin:28px 0">${button(page, "Watch Santa's message")}</p>
<p style="font-size:14px;color:#666">Merry Christmas from the North Pole 🎄</p>`),
    `${project.recipient.fromName || "Someone who loves you"} asked Santa to send ${project.recipient.name} a Christmas video: ${page}`,
  );
  if (!ok) await projects.updateOne({ _id: project._id }, { $unset: { "gift.sentAt": "" } });
}

/** Sends "your video is ready" once per project. */
export async function sendVideoReady(project: Project): Promise<void> {
  if (!project.email) return;
  const { projects } = await collections();
  const claimed = await projects.updateOne(
    { _id: project._id, readyEmailAt: { $exists: false } },
    { $set: { readyEmailAt: new Date() } },
  );
  if (!claimed.modifiedCount) return;

  const name = escape(project.recipient.name);
  const page = `${appUrl()}/v/${project._id}`;
  const ok = await send(
    project.email,
    `Santa's video for ${project.recipient.name} is ready 🎅`,
    layout(`<h1 style="font-family:Georgia,serif;color:#1d4636;margin:0 0 12px">Santa's video for ${name} is ready!</h1>
<p style="line-height:1.5">Santa just finished recording. Watch it, download it, or share the link with family.</p>
<p style="margin:28px 0">${button(page, "Watch the video")}</p>
<p style="font-size:14px;line-height:1.5">Direct download: <a href="${project.videoUrl}" style="color:#b8332e">${escape(project.videoUrl ?? "")}</a></p>
<p style="font-size:14px;color:#666">Keep this email: the link is how you get back to your video.</p>${giftNote(project)}`),
    `Santa's video for ${project.recipient.name} is ready!\n\nWatch: ${page}\nDownload: ${project.videoUrl}\n\nKeep this email: the link is how you get back to your video.`,
  );
  if (!ok) await projects.updateOne({ _id: project._id }, { $unset: { readyEmailAt: "" } });
}

/** Tells a paying customer their render failed and how to re-run it for free. */
export async function sendVideoFailed(project: Project): Promise<void> {
  if (!project.email) return;
  const { projects } = await collections();
  const claimed = await projects.updateOne(
    { _id: project._id, failedEmailAt: { $exists: false } },
    { $set: { failedEmailAt: new Date() } },
  );
  if (!claimed.modifiedCount) return;

  const page = `${appUrl()}/v/${project._id}`;
  await send(
    project.email,
    "We hit a snag with your Santa video",
    layout(`<h1 style="font-family:Georgia,serif;color:#1d4636;margin:0 0 12px">Something went wrong</h1>
<p style="line-height:1.5">We couldn't finish the video for ${escape(project.recipient.name)}. You won't be charged again: open the link and tap "Re-render for free".</p>
<p style="margin:28px 0">${button(page, "Open my video page")}</p>
<p style="font-size:14px;color:#666">If it fails again, reply to this email and we'll fix it or refund you.</p>`),
    `We couldn't finish the video for ${project.recipient.name}. Open ${page} and tap "Re-render for free". If it fails again, reply and we'll fix it or refund you.`,
  );
}
