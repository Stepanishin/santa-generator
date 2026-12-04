/**
 * $0 shorts from assets we already have (Santa clips, portraits, voice samples, Nice List cards, CC-BY music).
 *   npx tsx scripts/make-cheap-short.tsx names   shorts/c001
 *   npx tsx scripts/make-cheap-short.tsx meme    shorts/c002
 *   npx tsx scripts/make-cheap-short.tsx voices  shorts/c003
 * Each folder gets short.mp4 plus youtube.json (title/description) ready for scripts/youtube-upload.ts.
 */
import React from "react";
import { spawn } from "child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import ffmpegPath from "ffmpeg-static";
import satori from "satori";
import sharp from "sharp";
import { outroCard } from "../lib/cards";
import { CHARACTERS } from "../lib/config";

const W = 1080;
const H = 1920;
const FPS = 30;
const MUSIC_CREDIT = (track: string) => `Music: "${track}" by Kevin MacLeod (incompetech.com), CC BY 4.0`;

function ff(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath!, ["-hide_banner", "-loglevel", "error", "-y", ...args]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (c) => (c === 0 ? resolve() : reject(new Error(err.slice(-1500)))));
  });
}

let fontCache: { name: string; data: Buffer; weight: 600 | 700; style: "normal" }[] | null = null;
async function fonts() {
  fontCache ??= [
    { name: "Fraunces", data: await readFile("node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff"), weight: 700, style: "normal" },
    { name: "Inter", data: await readFile("node_modules/@fontsource/inter/files/inter-latin-600-normal.woff"), weight: 600, style: "normal" },
  ];
  return fontCache;
}
async function png(el: React.ReactNode, w = W, h = H): Promise<Buffer> {
  return sharp(Buffer.from(await satori(el, { width: w, height: h, fonts: await fonts() }))).png().toBuffer();
}

/** Transparent full-frame overlay with a white text box at the top. */
const topText = (text: string, size = 64) => (
  <div style={{ width: W, height: H, display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: 150 }}>
    <div style={{ display: "flex", background: "#ffffff", color: "#1f2a24", borderRadius: 28, padding: "24px 38px", fontFamily: "Inter", fontSize: size, textAlign: "center", lineHeight: 1.15, maxWidth: 960 }}>
      {text}
    </div>
  </div>
);

const ctaCard = (title: string) => (
  <div style={{ width: W, height: H, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#b8332e", color: "#fbf6ee", padding: 80 }}>
    <svg width="160" height="160" viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="32" fill="#fbf6ee" />
      <path d="M32 9c1.6 12.3 10.7 21.4 23 23-12.3 1.6-21.4 10.7-23 23-1.6-12.3-10.7-21.4-23-23 12.3-1.6 21.4-10.7 23-23z" fill="#b8332e" />
    </svg>
    <div style={{ fontFamily: "Fraunces", fontSize: 92, textAlign: "center", lineHeight: 1.1, marginTop: 60, width: 900, display: "flex", justifyContent: "center", flexWrap: "wrap" }}>{title}</div>
    <div style={{ fontFamily: "Inter", fontSize: 60, marginTop: 70, background: "#fbf6ee", color: "#b8332e", borderRadius: 999, padding: "22px 48px", display: "flex" }}>nicelistfromsanta.com</div>
    <div style={{ fontFamily: "Inter", fontSize: 44, marginTop: 40, color: "#fbf6eecc", display: "flex" }}>$4.99 · Their name · Their photo</div>
  </div>
);

/** A still image as a video segment with a slow zoom. */
async function stillSegment(img: string, seconds: number, out: string, zoom = true) {
  const frames = Math.round(seconds * FPS);
  const vf = zoom
    ? `scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},zoompan=z='min(zoom+0.0008,1.08)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${W}x${H}:fps=${FPS}`
    : `scale=${W}:${H},fps=${FPS}`;
  // zoompan turns ONE input frame into `frames` output frames, so feed it a single still (no -loop).
  const input = zoom ? ["-i", img] : ["-loop", "1", "-t", String(seconds), "-i", img];
  await ff([...input, "-vf", `${vf},setsar=1,format=yuv420p`, "-frames:v", String(frames), "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", out]);
}

/** A slice of a Santa clip, full-width over a blurred copy, optional overlay PNG on top. */
async function clipSegment(src: string, start: number, seconds: number, out: string, overlay?: string, keepAudio = false) {
  const inputs = ["-ss", String(start), "-t", String(seconds), "-i", src, ...(overlay ? ["-i", overlay] : [])];
  const f = [
    `[0:v]split[a][b]`,
    `[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=30:2,eq=brightness=-0.15[bg]`,
    `[b]scale=${W}:-2[fg]`,
    `[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=${FPS},setsar=1,format=yuv420p${overlay ? "[base];[base][1:v]overlay=0:0" : ""}[v]`,
  ];
  await ff([...inputs, "-filter_complex", f.join(";"), "-map", "[v]", ...(keepAudio ? ["-map", "0:a", "-c:a", "aac", "-ar", "44100", "-ac", "2"] : ["-an"]), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", out]);
}

function probeDuration(file: string): Promise<number> {
  return new Promise((resolve) => {
    const p = spawn(ffmpegPath!, ["-hide_banner", "-i", file]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", () => {
      const m = err.match(/Duration: (\d+):(\d+):([\d.]+)/);
      resolve(m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0);
    });
  });
}

/** Concatenates silent segments, then lays music under (and optional voice clips at given times). */
async function assemble(
  segments: string[],
  music: string,
  out: string,
  voices: { file: string; at: number }[] = [],
  musicVolume = 0.35,
) {
  const tmp = path.dirname(segments[0]);
  const list = path.join(tmp, "list.txt");
  await writeFile(list, segments.map((s) => `file '${s}'`).join("\n"));
  const video = path.join(tmp, "video.mp4");
  await ff(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", video]);
  const dur = await probeDuration(video);
  const inputs = ["-i", video, "-stream_loop", "-1", "-i", music, ...voices.flatMap((v) => ["-i", v.file])];
  const mix = [`[1:a]volume=${voices.length ? musicVolume : 0.8},afade=t=in:d=0.5[m]`];
  voices.forEach((v, i) => mix.push(`[${i + 2}:a]adelay=${Math.round(v.at * 1000)}|${Math.round(v.at * 1000)},volume=1.6[v${i}]`));
  mix.push(`[m]${voices.map((_, i) => `[v${i}]`).join("")}amix=inputs=${voices.length + 1}:duration=first:normalize=0,atrim=0:${dur.toFixed(2)},afade=t=out:st=${Math.max(0, dur - 1).toFixed(2)}:d=1[a]`);
  await ff([...inputs, "-filter_complex", mix.join(";"), "-map", "0:v", "-map", "[a]", "-t", dur.toFixed(2), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]);
}

const NAMES = ["Olivia", "Liam", "Emma", "Noah", "Ava", "Oliver", "Sophia", "Elijah", "Mia", "James", "Charlotte", "Lucas", "Amelia", "Henry"];

async function names(dir: string, tmp: string) {
  const segs: string[] = [];
  const hook = path.join(tmp, "hook.png");
  await writeFile(hook, await png(topText("Is your kid's name on Santa's Nice List?", 66)));
  const intro = path.join(tmp, "s0.mp4");
  await clipSegment("shorts/001/santa.mp4", 0.2, 2.2, intro, hook);
  segs.push(intro);
  for (const [i, name] of NAMES.entries()) {
    const card = path.join(tmp, `n${i}.png`);
    await writeFile(card, await sharp(await outroCard({ name, kind: "child", year: new Date().getFullYear() })).resize(W, H).png().toBuffer());
    const seg = path.join(tmp, `n${i}.mp4`);
    await stillSegment(card, 0.7, seg, false);
    segs.push(seg);
  }
  const ask = path.join(tmp, "ask.png");
  await writeFile(ask, await png(topText("Didn't see your kid's name? Comment it and Santa will check", 58)));
  const askSeg = path.join(tmp, "ask.mp4");
  await clipSegment("shorts/002/santa.mp4", 1.0, 2.6, askSeg, ask);
  segs.push(askSeg);
  const cta = path.join(tmp, "cta.png");
  await writeFile(cta, await png(ctaCard("Get a Nice List video with their name")));
  const ctaSeg = path.join(tmp, "cta.mp4");
  await stillSegment(cta, 3.2, ctaSeg, false);
  segs.push(ctaSeg);
  await assemble(segs, "assets/music/jingle-bells.mp3", path.join(dir, "short.mp4"));
  return {
    title: "Is your kid's name on Santa's Nice List? 👀🎅 #santa #christmas",
    description: `Comment your kid's name below 👇 Santa is checking his list twice 🎄\n\nGet a personalized Nice List video with your child's name and photo → nicelistfromsanta.com\n$4.99 · delivered by email\n\n${MUSIC_CREDIT("Jingle Bells")}\n\n#santa #nicelist #christmas #santaclaus #christmasmagic #momlife #babynames #shorts`,
    tags: ["nice list", "santa", "christmas", "baby names", "santa claus", "naughty or nice", "shorts"],
  };
}

async function meme(dir: string, tmp: string) {
  // Santa's real line from short 001: "I checked my list twice, and Emma... you're on the Nice List!"
  const tts = JSON.parse(await readFile("shorts/001/tts.json", "utf8"));
  const seg0 = tts.timestamps[0];
  const text: string = seg0.characters.join("");
  const at = text.indexOf("I checked my list");
  const start = Math.max(0, seg0.character_start_times_seconds[at] - 0.15);
  const end = seg0.character_end_times_seconds[seg0.characters.length - 1] + 0.4;

  const setup = path.join(tmp, "setup.png");
  await writeFile(setup, await png(topText("My kid after being good for ONE day before Christmas:", 62)));
  const s1 = path.join(tmp, "m1.mp4");
  await clipSegment("shorts/001/santa.mp4", start, end - start, s1, setup, true);
  const card = path.join(tmp, "card.png");
  await writeFile(card, await sharp(await outroCard({ name: "Emma", kind: "child", photoUrl: tts.childUrl, year: new Date().getFullYear() })).resize(W, H).png().toBuffer());
  const s2 = path.join(tmp, "m2.mp4");
  await stillSegment(card, 2.5, s2, true);
  const cta = path.join(tmp, "cta.png");
  await writeFile(cta, await png(ctaCard("Make one with your kid's name")));
  const s3 = path.join(tmp, "m3.mp4");
  await stillSegment(cta, 3, s3, false);

  // Voice comes from the clip itself: extract it and place it at t=0 over the music.
  const voice = path.join(tmp, "voice.m4a");
  await ff(["-i", s1, "-vn", "-c:a", "aac", voice]);
  const s1v = path.join(tmp, "m1v.mp4");
  await ff(["-i", s1, "-an", "-c:v", "copy", s1v]);
  await assemble([s1v, s2, s3], "assets/music/christmas-rap.mp3", path.join(dir, "short.mp4"), [{ file: voice, at: 0 }], 0.18);
  return {
    title: "My kid after being good for ONE day before Christmas 😂🎅 #santa #christmas",
    description: `Santa checked his list twice… 😂🎄\n\nGet a personalized Santa video with your kid's name and photo → nicelistfromsanta.com\n$4.99 · delivered by email\n\nThe child in this video is AI-generated for demonstration.\n${MUSIC_CREDIT("Christmas Rap")}\n\n#santa #christmas #momlife #parentinghumor #nicelist #santaclaus #funny #shorts`,
    tags: ["santa", "christmas", "parenting humor", "mom life", "nice list", "funny", "shorts"],
  };
}

async function voices(dir: string, tmp: string) {
  const segs: string[] = [];
  const voiceClips: { file: string; at: number }[] = [];
  let t = 0;
  const SEG = 3.6;
  const hook = path.join(tmp, "hook.png");
  await writeFile(hook, await png(topText("Which Santa should call your kid? Pick 1-5", 64)));
  for (const [i, c] of CHARACTERS.entries()) {
    const overlay = path.join(tmp, `o${i}.png`);
    await writeFile(
      overlay,
      await png(
        <div style={{ width: W, height: H, display: "flex", position: "relative" }}>
          {i === 0 && (
            <div style={{ position: "absolute", top: 150, left: 0, width: W, display: "flex", justifyContent: "center" }}>
              <div style={{ display: "flex", background: "#fff", color: "#1f2a24", borderRadius: 28, padding: "24px 38px", fontFamily: "Inter", fontSize: 64 }}>Which Santa should call your kid?</div>
            </div>
          )}
          <div style={{ position: "absolute", top: 1480, left: 0, width: W, display: "flex", justifyContent: "center" }}>
            <div style={{ display: "flex", alignItems: "center", background: "rgba(0,0,0,0.65)", color: "#fff", borderRadius: 999, padding: "20px 44px", fontFamily: "Inter", fontSize: 64 }}>
              <div style={{ display: "flex", color: "#ffd84d", marginRight: 24 }}>{String(i + 1)}</div>
              <div style={{ display: "flex" }}>{c.name}</div>
            </div>
          </div>
        </div>,
      ),
    );
    const still = path.join(tmp, `p${i}.mp4`);
    await stillSegment(path.join("public", c.image), SEG, still, true);
    const seg = path.join(tmp, `v${i}.mp4`);
    await ff(["-i", still, "-i", overlay, "-filter_complex", "[0:v][1:v]overlay=0:0,format=yuv420p[v]", "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", seg]);
    segs.push(seg);
    const clip = path.join(tmp, `a${i}.m4a`);
    await ff(["-i", path.join("public/voices", `${c.defaultVoice}.mp3`), "-t", String(SEG - 0.3), "-af", "afade=t=out:st=" + (SEG - 0.8) + ":d=0.5", "-c:a", "aac", clip]);
    voiceClips.push({ file: clip, at: t + 0.15 });
    t += SEG;
  }
  void hook;
  const cta = path.join(tmp, "cta.png");
  await writeFile(cta, await png(ctaCard("Pick your Santa. Add their name.")));
  const ctaSeg = path.join(tmp, "cta.mp4");
  await stillSegment(cta, 3, ctaSeg, false);
  segs.push(ctaSeg);
  await assemble(segs, "assets/music/deck-the-halls-b.mp3", path.join(dir, "short.mp4"), voiceClips, 0.15);
  return {
    title: "Which Santa should call your kid? Pick 1-5 🎅 #santa #christmas",
    description: `Comment 1, 2, 3, 4 or 5 👇\nEach one can record a personal video for your kid, with their name and photo → nicelistfromsanta.com\n$4.99 · delivered by email\n\n${MUSIC_CREDIT("Deck the Halls B")}\n\n#santa #christmas #santaclaus #mrsclaus #christmasmagic #momlife #nicelist #shorts`,
    tags: ["santa", "christmas", "mrs claus", "santa claus", "santa video", "shorts"],
  };
}

(async () => {
  const [kind, dir] = process.argv.slice(2);
  const make = { names, meme, voices }[kind as "names" | "meme" | "voices"];
  if (!make || !dir) throw new Error("usage: make-cheap-short.tsx names|meme|voices <folder>");
  await mkdir(dir, { recursive: true });
  const tmp = await mkdtemp(path.join(tmpdir(), "cheap-"));
  try {
    const yt = await make(dir, tmp);
    await writeFile(path.join(dir, "youtube.json"), JSON.stringify({ ...yt, pinnedComment: "Want one with YOUR kid's name and photo? 👉 nicelistfromsanta.com" }, null, 2));
    console.log(`Wrote ${dir}/short.mp4`);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});
