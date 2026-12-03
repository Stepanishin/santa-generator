import { fal } from "@fal-ai/client";
import { readFile } from "fs/promises";
import path from "path";
import { CHARACTERS, FAL_MODELS, type CharacterId, type Lang } from "./config";
import { collections } from "./db";

fal.config({ credentials: process.env.FAL_KEY });

export async function textToSpeech(text: string, voice: string, lang: Lang): Promise<string> {
  const result = await fal.subscribe(FAL_MODELS.tts, {
    input: {
      text,
      voice,
      language_code: lang,
      stability: 0.55,
      similarity_boost: 0.8,
      style: 0.35,
      speed: 0.95,
    },
  });
  const url = (result.data as { audio?: { url?: string } }).audio?.url;
  if (!url) throw new Error("TTS returned no audio");
  return url;
}

/** Character images live in /public; the video model needs a public URL, so upload once and cache. */
export async function characterImageUrl(id: CharacterId): Promise<string> {
  const { assets } = await collections();
  const cached = await assets.findOne({ _id: `character:${id}` });
  if (cached) return cached.url;

  const character = CHARACTERS.find((c) => c.id === id);
  if (!character) throw new Error(`Unknown character ${id}`);
  const file = await readFile(path.join(process.cwd(), "public", character.image));
  const url = await fal.storage.upload(new Blob([new Uint8Array(file)], { type: "image/jpeg" }));
  await assets.updateOne(
    { _id: `character:${id}` },
    { $set: { url, createdAt: new Date() } },
    { upsert: true },
  );
  return url;
}

export async function uploadToFal(data: Buffer | Uint8Array, type: string): Promise<string> {
  return fal.storage.upload(new Blob([new Uint8Array(data)], { type }));
}

/** Santa (or Mrs. Claus) holding a framed print of the uploaded photo. */
export async function composeHoldingPhoto(characterUrl: string, photoUrl: string): Promise<string> {
  const result = await fal.subscribe(FAL_MODELS.imageEdit, {
    input: {
      prompt:
        "Edit the first image: the person now holds a small framed photograph at chest height with both hands, angled toward the camera. " +
        "The framed photograph shows the second image. Keep the person's face, beard, expression, closed mouth, clothing, pose " +
        "above the chest, lighting and background exactly the same. Photorealistic, natural hands, warm Christmas lighting.",
      image_urls: [characterUrl, photoUrl],
      aspect_ratio: "9:16",
      output_format: "jpeg",
      num_images: 1,
    },
  });
  const url = (result.data as { images?: { url?: string }[] }).images?.[0]?.url;
  if (!url) throw new Error("Image edit returned no image");
  return url;
}

export async function submitAvatarVideo(imageUrl: string, audioUrl: string): Promise<string> {
  const { request_id } = await fal.queue.submit(FAL_MODELS.avatar, {
    input: {
      image_url: imageUrl,
      audio_url: audioUrl,
      prompt:
        "A warm, friendly character speaking directly to the camera with natural gentle head movement, soft smile, expressive eyes, subtle festive ambience.",
    },
  });
  return request_id;
}

export type AvatarStatus =
  | { state: "pending"; position?: number }
  | { state: "done"; videoUrl: string }
  | { state: "failed"; error: string };

export async function getAvatarStatus(requestId: string): Promise<AvatarStatus> {
  const status = await fal.queue.status(FAL_MODELS.avatar, { requestId });
  if (status.status === "IN_QUEUE") return { state: "pending", position: status.queue_position };
  if (status.status === "IN_PROGRESS") return { state: "pending" };
  try {
    const result = await fal.queue.result(FAL_MODELS.avatar, { requestId });
    const url = (result.data as { video?: { url?: string } }).video?.url;
    if (!url) return { state: "failed", error: "Video model returned no video" };
    return { state: "done", videoUrl: url };
  } catch (e) {
    return { state: "failed", error: e instanceof Error ? e.message : "Video generation failed" };
  }
}
