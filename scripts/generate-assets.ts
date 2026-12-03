/**
 * One-off: generates character portraits and voice samples into /public.
 *   npm run assets              # only missing files
 *   npm run assets -- --force   # regenerate everything
 * Cost: ~5 images + ~6 short TTS clips, well under $1 on fal.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { fal } from "@fal-ai/client";
import { existsSync } from "fs";
import { writeFile } from "fs/promises";
import path from "path";
import { CHARACTERS, FAL_MODELS, VOICES } from "../lib/config";

const IMAGE_MODEL = process.env.FAL_IMAGE_MODEL || "fal-ai/flux-pro/v1.1";
const force = process.argv.includes("--force");
fal.config({ credentials: process.env.FAL_KEY });

const SAMPLE: Record<"santa" | "mrs-claus", string> = {
  santa: "Ho ho ho! Merry Christmas! The elves and I have been watching, and I'm so proud of you this year.",
  "mrs-claus": "Hello, sweetheart! Merry Christmas from the North Pole. Santa and I have been talking all about you!",
};

async function download(url: string, file: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed ${res.status} for ${url}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  for (const c of CHARACTERS) {
    const file = path.join("public", c.image);
    if (existsSync(file) && !force) continue;
    console.log(`Image: ${c.name}`);
    const result = await fal.subscribe(IMAGE_MODEL, {
      input: { prompt: c.imagePrompt, image_size: "portrait_16_9", num_images: 1, output_format: "jpeg" },
    });
    const url = (result.data as { images?: { url: string }[] }).images?.[0]?.url;
    if (!url) throw new Error(`No image for ${c.id}`);
    await download(url, file);
  }

  for (const v of VOICES) {
    const file = path.join("public", "voices", `${v.id}.mp3`);
    if (existsSync(file) && !force) continue;
    console.log(`Voice sample: ${v.id}`);
    const result = await fal.subscribe(FAL_MODELS.tts, {
      input: { text: SAMPLE[v.persona], voice: v.id, language_code: "en", speed: 0.95 },
    });
    const url = (result.data as { audio?: { url: string } }).audio?.url;
    if (!url) throw new Error(`No audio for ${v.id}`);
    await download(url, file);
  }
  console.log("Done. Review the images in public/characters before launch.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
