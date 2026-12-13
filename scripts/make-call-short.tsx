/**
 * Formats (call.json "format"): "call" (default) phone-call screen, "joke" Santa's Christmas joke,
 * "reaction" a video message from Santa with the kid's reactions popping up ("reactions": [{ afterWord, text }]).
 * "Santa is calling" comedy shorts: phone-call screen + funny voice line + word captions + CTA.
 * Costs only one TTS call (~$0.05).
 *   npx tsx scripts/make-call-short.tsx shorts/f001
 * Folder needs call.json: { hook, caller, script, voice, characterId, music, title, description, tags, publishAt? }
 */
import React from "react";
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import { spawn } from "child_process";
import { existsSync } from "fs";
import { mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import ffmpegPath from "ffmpeg-static";
import satori from "satori";
import sharp from "sharp";
import { fal } from "@fal-ai/client";
import { CHARACTERS, FAL_MODELS } from "../lib/config";

const W = 1080;
const H = 1920;
const FPS = 30;

interface CallSpec {
  hook: string;
  caller: string;
  /** Name on the call screen, default "Santa Claus". */
  name?: string;
  script: string;
  voice: string;
  characterId: string;
  music: string;
  musicCredit: string;
  title: string;
  description: string;
  tags: string[];
  publishAt?: string;
  format?: "call" | "joke" | "reaction";
  /** reaction: kid's name shown on the video message. */
  kidName?: string;
  /** reaction: text bubbles shown right after the caption containing afterWord. */
  reactions?: { afterWord: string; text: string }[];
  /** joke: small label above the portrait, e.g. "Santa's joke #3". */
  label?: string;
}

function ff(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath!, ["-hide_banner", "-y", ...args]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (c) => (c === 0 ? resolve(err) : reject(new Error(err.slice(-1500)))));
  });
}

async function duration(file: string): Promise<number> {
  const out = await ff(["-i", file, "-f", "null", "-"]).catch((e) => String(e.message));
  const m = out.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}

let fontCache: { name: string; data: Buffer; weight: 600 | 700; style: "normal" }[] | null = null;
async function png(el: React.ReactNode, w = W, h = H): Promise<Buffer> {
  fontCache ??= [
    { name: "Fraunces", data: await readFile("node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff"), weight: 700, style: "normal" },
    { name: "Inter", data: await readFile("node_modules/@fontsource/inter/files/inter-latin-600-normal.woff"), weight: 600, style: "normal" },
  ];
  return sharp(Buffer.from(await satori(el, { width: w, height: h, fonts: fontCache }))).png().toBuffer();
}

type Ts = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
function chunks(ts: Ts[]) {
  const chars: { c: string; s: number; e: number }[] = [];
  for (const seg of ts) seg.characters.forEach((c, i) => chars.push({ c, s: seg.character_start_times_seconds[i], e: seg.character_end_times_seconds[i] }));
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
  const out: { text: string; s: number; e: number }[] = [];
  let g: typeof words = [];
  const push = () => {
    if (g.length) out.push({ text: g.map((x) => x.w).join(" "), s: g[0].s, e: g[g.length - 1].e });
    g = [];
  };
  for (const w of words) {
    g.push(w);
    if (g.length >= 3 || g.map((x) => x.w).join(" ").length >= 16 || /[.!?…,]$/.test(w.w)) push();
  }
  push();
  return out.map((c, i) => ({ ...c, e: i < out.length - 1 ? out[i + 1].s : c.e + 0.5 }));
}

(async () => {
  const dir = process.argv[2];
  const spec: CallSpec = JSON.parse(await readFile(path.join(dir, "call.json"), "utf8"));
  const character = CHARACTERS.find((c) => c.id === spec.characterId) ?? CHARACTERS[0];
  const tmp = await mkdtemp(path.join(tmpdir(), "call-"));
  try {
    // 1. Voice with word timings (cached in the folder).
    const ttsFile = path.join(dir, "tts.json");
    if (!existsSync(ttsFile)) {
      fal.config({ credentials: process.env.FAL_KEY });
      const r = await fal.subscribe(FAL_MODELS.tts, {
        input: { text: spec.script, voice: spec.voice, language_code: "en", stability: 0.35, similarity_boost: 0.8, style: 0.7, speed: 1.0, timestamps: true },
      });
      const d = r.data as unknown as { audio: { url: string }; timestamps: Ts[] };
      await writeFile(path.join(dir, "voice.mp3"), Buffer.from(await (await fetch(d.audio.url)).arrayBuffer()));
      await writeFile(ttsFile, JSON.stringify({ script: spec.script, timestamps: d.timestamps }, null, 1));
    }
    const tts = JSON.parse(await readFile(ttsFile, "utf8"));
    const voice = path.join(dir, "voice.mp3");
    const RING = 1.6; // "incoming call" before Santa speaks
    const talk = await duration(voice);
    const total = RING + talk + 0.6;

    // 2. Phone-call screen.
    const portrait = (await sharp(path.join("public", character.image)).resize(520, 520, { fit: "cover", position: "top" }).jpeg().toBuffer()).toString("base64");
    const bg = await sharp(path.join("public", character.image)).resize(W, H, { fit: "cover" }).blur(40).modulate({ brightness: 0.45 }).jpeg().toBuffer();
    const format = spec.format ?? "call";
    const bigPortrait = (await sharp(path.join("public", character.image)).resize(900, 900, { fit: "cover", position: "top" }).jpeg().toBuffer()).toString("base64");
    const ui =
      format === "joke"
        ? await png(
            <div style={{ width: W, height: H, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 380, color: "#fff", fontFamily: "Inter" }}>
              <div style={{ display: "flex", background: "#d4a73a", color: "#1f2a24", borderRadius: 999, padding: "12px 34px", fontSize: 44 }}>{spec.label ?? "Santa's Christmas joke"}</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`data:image/jpeg;base64,${bigPortrait}`} width={820} height={820} style={{ borderRadius: 48, marginTop: 40, border: "10px solid #d4a73a" }} alt="" />
            </div>,
          )
        : format === "reaction"
          ? await png(
              <div style={{ width: W, height: H, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 400, color: "#fff", fontFamily: "Inter" }}>
                <div style={{ display: "flex", flexDirection: "column", width: 900, borderRadius: 40, overflow: "hidden", background: "#111", border: "6px solid #ffffff33" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`data:image/jpeg;base64,${bigPortrait}`} width={888} height={760} style={{ objectFit: "cover" }} alt="" />
                  <div style={{ display: "flex", alignItems: "center", padding: "22px 30px", gap: 18, fontSize: 38 }}>
                    <div style={{ display: "flex", width: 22, height: 22, borderRadius: 11, background: "#e5484d" }} />
                    <div style={{ display: "flex" }}>{`Video message from Santa · for ${spec.kidName ?? "you"}`}</div>
                  </div>
                </div>
              </div>,
            )
          : null;
    const callUi = await png(
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 420, color: "#fff", fontFamily: "Inter" }}>
        <div style={{ display: "flex", fontSize: 40, color: "#ffffffaa" }}>{spec.caller}</div>
        <div style={{ display: "flex", fontFamily: "Fraunces", fontSize: 96, marginTop: 14 }}>{spec.name ?? "Santa Claus"}</div>
        <div style={{ display: "flex", fontSize: 38, color: "#ffffffaa", marginTop: 10 }}>North Pole · mobile</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/jpeg;base64,${portrait}`} width={420} height={420} style={{ borderRadius: 210, marginTop: 70, border: "8px solid #ffffff33" }} alt="" />
        <div style={{ display: "flex", marginTop: 380, gap: 260 }}>
          <div style={{ display: "flex", width: 150, height: 150, borderRadius: 75, background: "#e5484d", alignItems: "center", justifyContent: "center" }}>
            <svg width="70" height="70" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></svg>
          </div>
          <div style={{ display: "flex", width: 150, height: 150, borderRadius: 75, background: "#30a46c", alignItems: "center", justifyContent: "center" }}>
            <svg width="70" height="70" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>
      </div>,
    );
    const frame = path.join(tmp, "frame.png");
    await writeFile(frame, await sharp(bg).composite([{ input: ui ?? callUi }]).png().toBuffer());

    const hook = path.join(tmp, "hook.png");
    await writeFile(
      hook,
      await png(
        <div style={{ width: W, height: H, display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: 150 }}>
          <div style={{ display: "flex", background: "#fff", color: "#1f2a24", borderRadius: 28, padding: "24px 38px", fontFamily: "Inter", fontSize: 60, textAlign: "center", lineHeight: 1.15, maxWidth: 960 }}>{spec.hook}</div>
        </div>,
      ),
    );

    const pill = path.join(tmp, "pill.png");
    await writeFile(
      pill,
      await png(
        <div style={{ width: W, height: 120, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", background: "#b8332e", color: "#fff", borderRadius: 999, padding: "14px 36px", fontFamily: "Inter", fontSize: 46 }}>nicelistfromsanta.com</div>
        </div>,
        W,
        120,
      ),
    );

    const caps = chunks(tts.timestamps);
    const capFiles: string[] = [];
    for (const [i, c] of caps.entries()) {
      const f = path.join(tmp, `c${i}.png`);
      await writeFile(
        f,
        await png(
          <div style={{ width: W, height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", background: "rgba(0,0,0,0.65)", color: "#ffd84d", borderRadius: 22, padding: "14px 30px", fontFamily: "Inter", fontSize: 70, textAlign: "center" }}>{c.text}</div>
          </div>,
          W,
          220,
        ),
      );
      capFiles.push(f);
    }

    const reactions = (spec.reactions ?? []).map((r, i) => {
      const at = caps.find((c) => c.text.toLowerCase().includes(r.afterWord.toLowerCase()));
      if (!at) throw new Error(`reaction ${i}: no caption contains "${r.afterWord}"`);
      return { ...r, s: at.e + RING, e: at.e + RING + 2.4, file: path.join(tmp, `r${i}.png`) };
    });
    for (const r of reactions)
      await writeFile(
        r.file,
        await png(
          <div style={{ width: W, height: 300, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div style={{ display: "flex", background: "#ffd84d", color: "#1f2a24", borderRadius: 28, padding: "22px 36px", fontFamily: "Inter", fontSize: 62, textAlign: "center", lineHeight: 1.15, maxWidth: 960, transform: "rotate(-2deg)" }}>{r.text}</div>
          </div>,
          W,
          300,
        ),
      );

    const cta = path.join(tmp, "cta.png");
    await writeFile(
      cta,
      await png(
        <div style={{ width: W, height: H, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#b8332e", color: "#fbf6ee", padding: 80 }}>
          <div style={{ fontFamily: "Fraunces", fontSize: 88, textAlign: "center", lineHeight: 1.1, width: 900, display: "flex", justifyContent: "center", flexWrap: "wrap" }}>Want Santa to call YOUR kid by name?</div>
          <div style={{ fontFamily: "Inter", fontSize: 60, marginTop: 70, background: "#fbf6ee", color: "#b8332e", borderRadius: 999, padding: "22px 48px", display: "flex" }}>nicelistfromsanta.com</div>
          <div style={{ fontFamily: "Inter", fontSize: 44, marginTop: 40, color: "#fbf6eecc", display: "flex" }}>Personal video · $4.99</div>
        </div>,
      ),
    );

    // 3. Video: zooming call screen, "Incoming call…" pulse at start, captions synced (offset by RING), then CTA.
    const frames = Math.round(total * FPS);
    const callVid = path.join(tmp, "call.mp4");
    const inputs = ["-i", frame, "-i", hook, ...capFiles.flatMap((f) => ["-i", f]), "-i", pill, ...reactions.flatMap((r) => ["-i", r.file])];
    const pillIdx = 2 + capFiles.length;
    const flt = [
      `[0:v]scale=${W * 2}:${H * 2},zoompan=z='min(zoom+0.0005,1.06)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${W}x${H}:fps=${FPS},setsar=1[bg]`,
      `[bg][1:v]overlay=0:0:enable='lt(t,${(RING + 2.2).toFixed(2)})'[v0]`,
    ];
    caps.forEach((c, i) => {
      flt.push(`[v${i}][${i + 2}:v]overlay=0:1250:enable='between(t,${(c.s + RING).toFixed(2)},${(c.e + RING).toFixed(2)})'[v${i + 1}]`);
    });
    flt.push(`[v${caps.length}][${pillIdx}:v]overlay=0:1460[p0]`);
    reactions.forEach((r, i) => {
      flt.push(`[p${i}][${pillIdx + 1 + i}:v]overlay=0:90:enable='between(t,${r.s.toFixed(2)},${r.e.toFixed(2)})'[p${i + 1}]`);
    });
    flt.push(`[p${reactions.length}]format=yuv420p[v]`);
    await ff([...inputs, "-filter_complex", flt.join(";"), "-map", "[v]", "-frames:v", String(frames), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", callVid]);

    const ctaVid = path.join(tmp, "cta.mp4");
    await ff(["-loop", "1", "-t", "3", "-i", cta, "-vf", `scale=${W}:${H},fps=${FPS},setsar=1,format=yuv420p,fade=t=in:d=0.4`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", ctaVid]);
    const list = path.join(tmp, "list.txt");
    await writeFile(list, `file '${callVid}'\nfile '${ctaVid}'`);
    const video = path.join(tmp, "video.mp4");
    await ff(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", video]);
    const dur = total + 3;

    // 4. Audio: soft ringtone-ish music bed + Santa's voice after the "ring".
    await ff([
      "-i", video, "-stream_loop", "-1", "-i", spec.music, "-i", voice,
      "-filter_complex",
      `[1:a]volume=0.14,afade=t=in:d=0.3[m];[2:a]adelay=${RING * 1000}|${RING * 1000},volume=1.5[v];[m][v]amix=inputs=2:duration=first:normalize=0,atrim=0:${dur.toFixed(2)},afade=t=out:st=${(dur - 1).toFixed(2)}:d=1[a]`,
      "-map", "0:v", "-map", "[a]", "-t", dur.toFixed(2), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
      path.join(dir, "short.mp4"),
    ]);

    const yt = path.join(dir, "youtube.json");
    if (!existsSync(yt))
      await writeFile(
        yt,
        JSON.stringify(
          {
            title: spec.title,
            description: `${spec.description}\n\n${spec.musicCredit}`,
            tags: spec.tags,
            publishAt: spec.publishAt,
            pinnedComment: "Want Santa to call YOUR kid by name? 👉 nicelistfromsanta.com",
          },
          null,
          2,
        ),
      );
    console.log(`Wrote ${dir}/short.mp4 (${dur.toFixed(1)}s, ${caps.length} captions)`);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});
