/**
 * Generates everything a short needs from shorts/<n>/spec.json, then builds and (optionally) uploads it.
 *   npx tsx scripts/new-short.ts shorts/002 [--upload]
 * spec.json: { childPrompt, script, characterId, voice, short: {...short.json}, youtube: {...youtube.json} }
 * Steps are cached: re-running skips files that already exist.
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import { execFileSync } from "child_process";
import { existsSync } from "fs";
import { readFile, writeFile } from "fs/promises";
import path from "path";

async function download(url: string, file: string) {
  await writeFile(file, Buffer.from(await (await fetch(url)).arrayBuffer()));
}

(async () => {
  const dir = process.argv[2];
  const spec = JSON.parse(await readFile(path.join(dir, "spec.json"), "utf8"));
  const { fal } = await import("@fal-ai/client");
  const { characterImageUrl, composeHoldingPhoto, getAvatarStatus, submitAvatarVideo } = await import("../lib/fal");
  fal.config({ credentials: process.env.FAL_KEY });
  const f = (n: string) => path.join(dir, n);

  await writeFile(f("short.json"), JSON.stringify(spec.short, null, 2));
  if (!existsSync(f("youtube.json"))) await writeFile(f("youtube.json"), JSON.stringify(spec.youtube, null, 2));

  let tts = existsSync(f("tts.json")) ? JSON.parse(await readFile(f("tts.json"), "utf8")) : null;
  if (!tts) {
    console.log("1/4 child photo + voice");
    const img = await fal.subscribe("fal-ai/flux-pro/v1.1", {
      input: { prompt: spec.childPrompt, image_size: "square_hd", num_images: 1, output_format: "jpeg" },
    });
    const childUrl = (img.data as { images: { url: string }[] }).images[0].url;
    await download(childUrl, f("child.jpg"));
    const v = await fal.subscribe("fal-ai/elevenlabs/tts/multilingual-v2", {
      input: { text: spec.script, voice: spec.voice, language_code: "en", stability: 0.5, similarity_boost: 0.8, style: 0.45, speed: 0.95, timestamps: true },
    });
    const d = v.data as { audio: { url: string }; timestamps: unknown };
    await download(d.audio.url, f("voice.mp3"));
    tts = { script: spec.script, audioUrl: d.audio.url, childUrl, timestamps: d.timestamps };
    await writeFile(f("tts.json"), JSON.stringify(tts, null, 1));
  }

  if (!existsSync(f("santa.mp4"))) {
    console.log("2/4 Santa holding the photo");
    const composed = await composeHoldingPhoto(await characterImageUrl(spec.characterId), tts.childUrl);
    await download(composed, f("composed.jpg"));
    console.log("3/4 talking video (several minutes)");
    const req = await submitAvatarVideo(composed, tts.audioUrl);
    for (;;) {
      await new Promise((r) => setTimeout(r, 20000));
      const s = await getAvatarStatus(req);
      if (s.state === "done") {
        await download(s.videoUrl, f("santa.mp4"));
        break;
      }
      if (s.state === "failed") throw new Error(s.error);
    }
  }

  console.log("4/4 building the short");
  execFileSync("npx", ["tsx", "scripts/make-short.tsx", dir], { stdio: "inherit" });
  if (process.argv.includes("--upload")) execFileSync("npx", ["tsx", "scripts/youtube-upload.ts", dir], { stdio: "inherit" });
  process.exit(0);
})().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});
