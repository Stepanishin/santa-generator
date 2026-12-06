import { createHash } from "crypto";
import { collections, type Project } from "./db";
import { characterImageUrl, composeHoldingPhoto, getAvatarStatus, submitAvatarVideo, textToSpeech } from "./fal";
import { sendGiftEmail, sendVideoFailed, sendVideoReady } from "./email";
import { recordEvent } from "./events";
import { finishVideo } from "./finish";
import { storeVideo } from "./storage";

/** A "finishing" job older than this is assumed dead (server restart) and is retried. */
const FINISH_STALE_MS = 5 * 60 * 1000;

export function audioKey(p: Pick<Project, "script" | "voiceId" | "lang">): string {
  return createHash("sha256").update(`${p.voiceId}|${p.lang}|${p.script}`).digest("hex");
}

/** Returns a TTS url for the project's current script, generating it only when something changed. */
export async function ensureAudio(project: Project): Promise<string> {
  const key = audioKey(project);
  if (project.audio?.key === key) return project.audio.url;
  const url = await textToSpeech(project.script, project.voiceId, project.lang);
  const { projects } = await collections();
  await projects.updateOne({ _id: project._id }, { $set: { audio: { url, key }, updatedAt: new Date() } });
  return url;
}

/** Character image, with the recipient's photo in their hands when one was uploaded. */
async function ensureStartImage(project: Project): Promise<string> {
  const base = await characterImageUrl(project.characterId);
  if (!project.photoUrl) return base;

  const key = `${project.characterId}|${project.photoUrl}`;
  if (project.composedImage?.key === key) return project.composedImage.url;
  try {
    const url = await composeHoldingPhoto(base, project.photoUrl);
    const { projects } = await collections();
    await projects.updateOne({ _id: project._id }, { $set: { composedImage: { url, key } } });
    return url;
  } catch (e) {
    // The photo still appears on the closing card, so a failed edit shouldn't block the video.
    console.error("Photo compose failed, using plain character", e);
    return base;
  }
}

/** Moves a queued (paid) project into rendering. Only a "queued" project is started. */
export async function startRender(projectId: string): Promise<void> {
  const { projects } = await collections();
  const project = await projects.findOneAndUpdate(
    { _id: projectId, status: "queued" },
    { $set: { status: "rendering", updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!project) return;

  try {
    const [audioUrl, imageUrl] = await Promise.all([ensureAudio(project), ensureStartImage(project)]);
    const falRequestId = await submitAvatarVideo(imageUrl, audioUrl);
    await projects.updateOne({ _id: projectId }, { $set: { falRequestId, updatedAt: new Date() } });
  } catch (e) {
    await markFailed(project, e instanceof Error ? e.message : "Could not start video");
  }
}

/** Advances a rendering project: polls the avatar model, then appends the closing card. */
export async function refreshRender(project: Project): Promise<Project> {
  const { projects } = await collections();

  if (project.status === "rendering" && project.falRequestId) {
    const status = await getAvatarStatus(project.falRequestId);
    if (status.state === "pending") return project;
    if (status.state === "failed") {
      await markFailed(project, status.error);
      return (await projects.findOne({ _id: project._id })) ?? project;
    }
    const claimed = await projects.findOneAndUpdate(
      { _id: project._id, status: "rendering" },
      { $set: { status: "finishing", rawVideoUrl: status.videoUrl, updatedAt: new Date() }, $inc: { finishAttempts: 1 } },
      { returnDocument: "after" },
    );
    if (!claimed) return (await projects.findOne({ _id: project._id })) ?? project;
    return finish(claimed);
  }

  if (project.status === "finishing" && Date.now() - project.updatedAt.getTime() > FINISH_STALE_MS) {
    const reclaimed = await projects.findOneAndUpdate(
      { _id: project._id, status: "finishing", updatedAt: project.updatedAt },
      { $set: { updatedAt: new Date() }, $inc: { finishAttempts: 1 } },
      { returnDocument: "after" },
    );
    if (reclaimed) return finish(reclaimed);
  }
  return project;
}

async function finish(project: Project): Promise<Project> {
  const { projects } = await collections();
  const raw = project.rawVideoUrl!;
  let videoUrl = raw;
  try {
    let mp4: Buffer;
    try {
      // A previous attempt died mid-way (e.g. the server ran out of memory): don't loop forever.
      if ((project.finishAttempts ?? 1) > 2) throw new Error("Too many finishing attempts");
      mp4 = await finishVideo(project, raw);
    } catch (e) {
      // Better to deliver the plain talking video than nothing.
      console.error("Finishing pass failed, delivering raw video", e);
      mp4 = Buffer.from(await (await fetch(raw)).arrayBuffer());
    }
    videoUrl = await storeVideo(project._id, mp4);
  } catch (e) {
    console.error("Storing video failed, using the temporary fal URL", e);
  }
  const done = await projects.findOneAndUpdate(
    { _id: project._id, status: "finishing" },
    { $set: { status: "done", videoUrl, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (done) {
    await sendVideoReady(done).catch((e) => console.error("Ready email failed", e));
    if (done.gift && !done.gift.deliverAt) await sendGiftEmail(done).catch((e) => console.error("Gift email failed", e));
    await recordEvent({
      type: "video_ready",
      anonId: done.anonId,
      props: { projectId: done._id, minutes: Math.round((Date.now() - (done.paidAt ?? done.createdAt).getTime()) / 60000) },
    });
  }
  return done ?? project;
}

/** Marks the render failed. The project stays paid, so the customer can retry for free. */
async function markFailed(project: Project, error: string): Promise<void> {
  const { projects } = await collections();
  const res = await projects.updateOne(
    { _id: project._id, status: { $in: ["queued", "rendering", "finishing"] } },
    { $set: { status: "failed", error, updatedAt: new Date() } },
  );
  if (res.modifiedCount) await recordEvent({ type: "video_failed", anonId: project.anonId, props: { projectId: project._id, error: error.slice(0, 180) } });
  if (res.modifiedCount && project.paidAt) {
    await sendVideoFailed(project).catch((e) => console.error("Failure email failed", e));
  }
}

/** Queues a paid project (first render or retry after a failure). */
export async function queuePaid(projectId: string): Promise<boolean> {
  const { projects } = await collections();
  const res = await projects.updateOne(
    { _id: projectId, paidAt: { $exists: true }, status: { $in: ["draft", "failed"] } },
    {
      $set: { status: "queued", updatedAt: new Date() },
      $unset: { error: "", falRequestId: "", rawVideoUrl: "", failedEmailAt: "" },
    },
  );
  return res.modifiedCount === 1;
}
