/**
 * Generates a ~5s "kid reacts" intro clip for an ad/short from the folder's child.jpg.
 *   npx tsx scripts/make-intro.ts shorts/ad01
 * Writes intro-still.jpg and intro.mp4 (cached).
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import { existsSync } from "fs";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import { fal } from "@fal-ai/client";
import { FAL_MODELS } from "../lib/config";
import { uploadToFal } from "../lib/fal";

const STILL_PROMPT =
  "Same girl from the photo, same face, hair and red sweater. She sits on the couch next to the decorated Christmas tree in a cozy living room at evening, " +
  "holding a tablet in both hands and looking down at its screen, warm fairy lights, shot from slightly in front of her, vertical phone video still, photorealistic, candid home video look.";
const MOTION_PROMPT =
  "The girl looks at the tablet screen, her eyes go wide, she gasps and covers her mouth with one hand in amazement, then breaks into a huge excited smile. " +
  "Handheld home video, natural motion, warm Christmas lights twinkling in the background.";

(async () => {
  const dir = process.argv[2];
  fal.config({ credentials: process.env.FAL_KEY });
  const f = (n: string) => path.join(dir, n);
  if (!existsSync(f("intro-still.jpg"))) {
    const child = await uploadToFal(await readFile(f("child.jpg")), "image/jpeg");
    const r = await fal.subscribe(FAL_MODELS.imageEdit, {
      input: { prompt: STILL_PROMPT, image_urls: [child], aspect_ratio: "9:16", output_format: "jpeg", num_images: 1 },
    });
    const url = (r.data as { images: { url: string }[] }).images[0].url;
    await writeFile(f("intro-still.jpg"), Buffer.from(await (await fetch(url)).arrayBuffer()));
    console.log("still ready");
  }
  if (!existsSync(f("intro.mp4"))) {
    const still = await uploadToFal(await readFile(f("intro-still.jpg")), "image/jpeg");
    const r = await fal.subscribe("fal-ai/kling-video/v2.1/standard/image-to-video", {
      input: { prompt: MOTION_PROMPT, image_url: still, duration: "5", negative_prompt: "blur, distortion, extra fingers, deformed hands, text" },
    });
    const url = (r.data as { video: { url: string } }).video.url;
    await writeFile(f("intro.mp4"), Buffer.from(await (await fetch(url)).arrayBuffer()));
    console.log("intro ready");
  }
  process.exit(0);
})().catch((e) => {
  console.error("FAIL", e.message, JSON.stringify(e.body ?? "").slice(0, 400));
  process.exit(1);
});
