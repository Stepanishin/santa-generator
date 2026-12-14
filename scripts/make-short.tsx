/**
 * Builds a 1080x1920 YouTube Short / Instagram Reel from a Santa clip.
 *   npx tsx scripts/make-short.tsx shorts/001
 * Expects in the folder: santa.mp4, tts.json (script + ElevenLabs character timestamps),
 * child.jpg (optional) and short.json (hook text, CTA, recipient name).
 * If intro.mp4 exists (scripts/make-intro.ts), its first INTRO_S seconds play first with the hook on top.
 */
import React from "react";
import { spawn } from "child_process";
import { mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { existsSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import ffmpegPath from "ffmpeg-static";
import satori from "satori";
import sharp from "sharp";
import { outroCard } from "../lib/cards";

const W = 1080;
const H = 1920;

interface ShortConfig {
  hook: string;
  name: string;
  kind: "child" | "adult" | "family" | "team";
  ctaTitle: string;
  ctaUrl: string;
  ctaNote: string;
  /** Optional music bed (mixed quietly under everything). */
  music?: string;
  niceS?: number;
  ctaS?: number;
}

function ff(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath!, ["-hide_banner", "-loglevel", "error", "-y", ...args]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (c) => (c === 0 ? resolve() : reject(new Error(err.slice(-1500)))));
  });
}

async function fonts() {
  const dir = "node_modules/@fontsource";
  return [
    { name: "Fraunces", data: await readFile(`${dir}/fraunces/files/fraunces-latin-700-normal.woff`), weight: 700 as const, style: "normal" as const },
    { name: "Inter", data: await readFile(`${dir}/inter/files/inter-latin-600-normal.woff`), weight: 600 as const, style: "normal" as const },
  ];
}

async function png(el: React.ReactNode, w: number, h: number): Promise<Buffer> {
  const svg = await satori(el, { width: w, height: h, fonts: await fonts() });
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** Groups ElevenLabs character timings into short caption chunks (max ~3 words / 18 chars). */
function captionChunks(ts: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] }[]) {
  const chars: { c: string; s: number; e: number }[] = [];
  for (const seg of ts)
    seg.characters.forEach((c, i) => chars.push({ c, s: seg.character_start_times_seconds[i], e: seg.character_end_times_seconds[i] }));

  const words: { w: string; s: number; e: number }[] = [];
  let cur: typeof chars = [];
  const flush = () => {
    const w = cur.map((x) => x.c).join("").trim();
    if (w) words.push({ w, s: cur[0].s, e: cur[cur.length - 1].e });
    cur = [];
  };
  for (const ch of chars) {
    if (ch.c === " ") flush();
    else cur.push(ch);
  }
  flush();

  const chunks: { text: string; s: number; e: number }[] = [];
  let group: typeof words = [];
  const push = () => {
    if (!group.length) return;
    chunks.push({ text: group.map((g) => g.w).join(" "), s: group[0].s, e: group[group.length - 1].e });
    group = [];
  };
  for (const w of words) {
    group.push(w);
    const len = group.map((g) => g.w).join(" ").length;
    if (group.length >= 3 || len >= 16 || /[.!?…,]$/.test(w.w)) push();
  }
  push();
  // Make captions continuous: each stays until the next one starts.
  return chunks.map((c, i) => ({ ...c, e: i < chunks.length - 1 ? chunks[i + 1].s : c.e + 0.4 }));
}

async function main() {
  const dir = process.argv[2];
  if (!dir) throw new Error("usage: make-short.tsx <folder>");
  const cfg: ShortConfig = JSON.parse(await readFile(path.join(dir, "short.json"), "utf8"));
  const tts = JSON.parse(await readFile(path.join(dir, "tts.json"), "utf8"));
  const tmp = await mkdtemp(path.join(tmpdir(), "short-"));

  try {
    // Hook (top), captions (lower third), Nice List card and CTA card.
    const hook = path.join(tmp, "hook.png");
    await writeFile(
      hook,
      await png(
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", background: "#ffffff", color: "#1f2a24", borderRadius: 28, padding: "22px 36px", fontFamily: "Inter", fontSize: 58, textAlign: "center", lineHeight: 1.15, maxWidth: 940 }}>
            {cfg.hook}
          </div>
        </div>,
        W,
        320,
      ),
    );

    const chunks = captionChunks(tts.timestamps);
    const capFiles: { file: string; s: number; e: number }[] = [];
    for (const [i, c] of chunks.entries()) {
      const file = path.join(tmp, `cap${i}.png`);
      await writeFile(
        file,
        await png(
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", background: "rgba(0,0,0,0.6)", color: "#ffd84d", borderRadius: 22, padding: "14px 30px", fontFamily: "Inter", fontSize: 68, textAlign: "center" }}>
              {c.text}
            </div>
          </div>,
          W,
          200,
        ),
      );
      capFiles.push({ file, s: c.s, e: c.e });
    }

    const nice = path.join(tmp, "nice.png");
    const photo = existsSync(path.join(dir, "child.jpg")) ? tts.childUrl : undefined;
    await writeFile(nice, await sharp(await outroCard({ name: cfg.name, kind: cfg.kind, photoUrl: photo, year: new Date().getFullYear() })).resize(W, H).png().toBuffer());

    const cta = path.join(tmp, "cta.png");
    await writeFile(
      cta,
      await png(
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#b8332e", color: "#fbf6ee", padding: 80 }}>
          <svg width="160" height="160" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="32" fill="#fbf6ee" />
            <path d="M32 9c1.6 12.3 10.7 21.4 23 23-12.3 1.6-21.4 10.7-23 23-1.6-12.3-10.7-21.4-23-23 12.3-1.6 21.4-10.7 23-23z" fill="#b8332e" />
          </svg>
          <div style={{ fontFamily: "Fraunces", fontSize: 92, textAlign: "center", lineHeight: 1.1, marginTop: 60, width: 900, display: "flex", justifyContent: "center", flexWrap: "wrap" }}>{cfg.ctaTitle}</div>
          <div style={{ fontFamily: "Inter", fontSize: 60, marginTop: 70, background: "#fbf6ee", color: "#b8332e", borderRadius: 999, padding: "22px 48px", display: "flex" }}>{cfg.ctaUrl}</div>
          <div style={{ fontFamily: "Inter", fontSize: 44, marginTop: 40, color: "#fbf6eecc", display: "flex" }}>{cfg.ctaNote}</div>
        </div>,
        W,
        H,
      ),
    );

    // Santa clip: full-width over a blurred copy of itself, then overlays, then the two cards.
    const NICE_S = cfg.niceS ?? 3.5;
    const CTA_S = cfg.ctaS ?? 3.5;
    const inputs = ["-i", path.join(dir, "santa.mp4"), "-i", hook, ...capFiles.flatMap((c) => ["-i", c.file]),
      "-loop", "1", "-t", String(NICE_S), "-i", nice, "-loop", "1", "-t", String(CTA_S), "-i", cta,
      "-f", "lavfi", "-t", String(NICE_S + CTA_S), "-i", "anullsrc=r=44100:cl=stereo"];
    const niceIdx = 2 + capFiles.length;
    const ctaIdx = niceIdx + 1;
    const silIdx = ctaIdx + 1;
    const INTRO_S = 3.6;
    const introFile = path.join(dir, "intro.mp4");
    const hasIntro = existsSync(introFile);
    const introIdx = silIdx + 1;
    if (hasIntro) inputs.push("-t", String(INTRO_S), "-i", introFile, "-f", "lavfi", "-t", String(INTRO_S), "-i", "anullsrc=r=44100:cl=stereo");
    const musicIdx = introIdx + (hasIntro ? 2 : 0);
    if (cfg.music) inputs.push("-stream_loop", "-1", "-i", cfg.music);

    const f: string[] = [
      `[0:v]split[a][b]`,
      `[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=30:2,eq=brightness=-0.15[bg]`,
      `[b]scale=${W}:-2[fg]`,
      `[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,fps=30[base]`,
      hasIntro ? `[base]null[v0]` : `[base][1:v]overlay=0:120:enable='lt(t,3.5)'[v0]`,
    ];
    capFiles.forEach((c, i) => {
      f.push(`[v${i}][${2 + i}:v]overlay=0:880:enable='between(t,${c.s.toFixed(2)},${c.e.toFixed(2)})'[v${i + 1}]`);
    });
    const last = `v${capFiles.length}`;
    f.push(`[${last}]format=yuv420p[main]`);
    f.push(`[${niceIdx}:v]scale=${W}:${H},setsar=1,fps=30,format=yuv420p,fade=t=in:st=0:d=0.4[nice]`);
    f.push(`[${ctaIdx}:v]scale=${W}:${H},setsar=1,fps=30,format=yuv420p,fade=t=in:st=0:d=0.4[cta]`);
    f.push(`[0:a]aresample=44100,aformat=channel_layouts=stereo[a0]`);
    f.push(`[${silIdx}:a]aresample=44100,aformat=channel_layouts=stereo[a1]`);
    if (hasIntro) {
      f.push(`[1:v]split[h1][h2]`);
      f.push(`[${introIdx}:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=30[ib]`);
      f.push(`[ib][h1]overlay=0:120,format=yuv420p[intro]`);
      f.push(`[${introIdx + 1}:a]aresample=44100,aformat=channel_layouts=stereo[ai]`);
      f.push(`[intro][main][nice][cta]concat=n=4:v=1:a=0[vout]`);
      f.push(`[ai][a0][a1]concat=n=3:v=0:a=1[voice]`);
      f.push(`[h2]nullsink`);
    } else {
      f.push(`[main][nice][cta]concat=n=3:v=1:a=0[vout]`);
      f.push(`[a0][a1]concat=n=2:v=0:a=1[voice]`);
    }
    if (cfg.music) f.push(`[${musicIdx}:a]volume=0.12,aresample=44100,aformat=channel_layouts=stereo[m]`, `[voice][m]amix=inputs=2:duration=first:normalize=0[aout]`);
    else f.push(`[voice]anull[aout]`);

    const out = path.join(dir, "short.mp4");
    await ff([...inputs, "-filter_complex", f.join(";"), "-map", "[vout]", "-map", "[aout]",
      "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]);
    console.log(`Wrote ${out} (${chunks.length} captions)`);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
