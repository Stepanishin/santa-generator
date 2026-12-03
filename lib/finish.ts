import { spawn } from "child_process";
import { existsSync } from "fs";
import { mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import ffmpegPath from "ffmpeg-static";
import { FRAME, outroCard } from "./cards";
import type { Project } from "./db";

const OUTRO_SECONDS = 4;

/** ffmpeg-static's path, falling back to the copy in node_modules or a system ffmpeg. */
function ffmpegBinary(): string | null {
  const candidates = [
    ffmpegPath,
    path.join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg"),
    "/usr/bin/ffmpeg",
    "/usr/local/bin/ffmpeg",
  ];
  return candidates.find((c): c is string => Boolean(c) && existsSync(c as string)) ?? null;
}

function run(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const bin = ffmpegBinary();
    if (!bin) return reject(new Error("ffmpeg binary not found"));
    // Single-threaded: slower, but keeps memory low on small servers.
    const p = spawn(bin, ["-hide_banner", "-y", "-threads", "1", "-filter_threads", "1", ...args]);
    let stderr = "";
    p.stderr.on("data", (d) => (stderr += d.toString()));
    p.on("error", reject);
    // `ffmpeg -i file` with no output exits 1 by design; callers that only probe ignore the code.
    p.on("close", (code) => (code === 0 ? resolve(stderr) : reject(Object.assign(new Error(stderr.slice(-800)), { stderr }))));
  });
}

async function hasAudio(file: string): Promise<boolean> {
  const out = await run(["-i", file]).catch((e: { stderr?: string }) => e.stderr ?? "");
  return /Stream #\d+:\d+.*Audio:/.test(out);
}

async function download(url: string, file: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

const FIT =
  `scale=${FRAME.width}:${FRAME.height}:force_original_aspect_ratio=decrease,` +
  `pad=${FRAME.width}:${FRAME.height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,fps=30,format=yuv420p`;
const AUDIO_FMT = "aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo";

/**
 * Final pass over the avatar video: appends the Nice List / Merry Christmas
 * card (with the photo). Returns the finished MP4.
 */
export async function finishVideo(project: Project, rawVideoUrl: string): Promise<Buffer> {
  const dir = await mkdtemp(path.join(tmpdir(), "santa-"));
  try {
    const input = path.join(dir, "in.mp4");
    const output = path.join(dir, "out.mp4");
    await download(rawVideoUrl, input);

    // The avatar model normally returns the speech track; fall back to our TTS file if not.
    let audioInput = input;
    if (!(await hasAudio(input))) {
      if (!project.audio?.url) throw new Error("Video has no audio track");
      audioInput = path.join(dir, "voice.mp3");
      await download(project.audio.url, audioInput);
    }
    const sameFile = audioInput === input;

    const encode = ["-c:v", "libx264", "-preset", "veryfast", "-threads", "1", "-crf", "22", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"];

    {
      const card = path.join(dir, "card.png");
      await writeFile(
        card,
        await outroCard({
          name: project.recipient.name,
          kind: project.recipient.kind,
          photoUrl: project.photoUrl,
          year: new Date().getFullYear(),
        }),
      );
      const audioIdx = sameFile ? 0 : 3;
      await run([
        "-i", input,
        "-loop", "1", "-t", String(OUTRO_SECONDS), "-i", card,
        "-f", "lavfi", "-t", String(OUTRO_SECONDS), "-i", "anullsrc=r=44100:cl=stereo",
        ...(sameFile ? [] : ["-i", audioInput]),
        "-filter_complex",
        [
          `[0:v]${FIT}[v0]`,
          `[${audioIdx}:a]${AUDIO_FMT}[a0]`,
          `[1:v]${FIT},fade=t=in:st=0:d=0.6[v1]`,
          `[2:a]${AUDIO_FMT}[a1]`,
          `[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]`,
        ].join(";"),
        "-map", "[v]", "-map", "[a]",
        ...encode,
        output,
      ]);
    }

    return await readFile(output);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
