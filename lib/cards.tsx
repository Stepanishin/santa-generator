import React from "react";
import { readFile } from "fs/promises";
import path from "path";
import satori from "satori";
import sharp from "sharp";

export const FRAME = { width: 720, height: 1280 } as const;

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 700; style: "normal" }[]> | null = null;
function fonts() {
  const dir = (pkg: string) => path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files");
  fontsPromise ??= Promise.all([
    readFile(path.join(dir("fraunces"), "fraunces-latin-700-normal.woff")).then((data) => ({
      name: "Fraunces",
      data,
      weight: 700 as const,
      style: "normal" as const,
    })),
    readFile(path.join(dir("inter"), "inter-latin-600-normal.woff")).then((data) => ({
      name: "Inter",
      data,
      weight: 600 as const,
      style: "normal" as const,
    })),
  ]);
  return fontsPromise;
}

async function toPng(element: React.ReactNode, width: number, height: number): Promise<Buffer> {
  const svg = await satori(element, { width, height, fonts: await fonts() });
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function photoDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const jpg = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(420, 420, { fit: "cover" })
      .jpeg({ quality: 85 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Closing card: "Nice List" certificate for kids, a Merry Christmas card for everyone else. */
export async function outroCard(opts: {
  name: string;
  kind: "child" | "adult" | "family" | "team";
  photoUrl?: string;
  year: number;
}): Promise<Buffer> {
  const photo = opts.photoUrl ? await photoDataUri(opts.photoUrl) : null;
  const isChild = opts.kind === "child";

  return toPng(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(180deg, #1d4636 0%, #12302a 100%)",
        fontFamily: "Inter",
        color: "#fbf6ee",
      }}
    >
      <div
        style={{
          width: 600,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "56px 40px",
          borderRadius: 32,
          background: "#fbf6ee",
          color: "#1f2a24",
          border: "10px solid #d9a441",
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: 4, whiteSpace: "nowrap", color: "#b8332e", display: "flex" }}>
          {isChild ? "OFFICIAL NORTH POLE RECORD" : "FROM THE NORTH POLE"}
        </div>
        <div
          style={{
            fontFamily: "Fraunces",
            fontSize: isChild ? 84 : 72,
            marginTop: 18,
            color: "#1d4636",
            display: "flex",
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          {isChild ? "Nice List" : "Merry Christmas"}
        </div>
        <div style={{ fontSize: 30, color: "#1f2a24aa", display: "flex" }}>{String(opts.year)}</div>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- rendered by satori, not the browser
          <img
            src={photo}
            width={300}
            height={300}
            style={{ borderRadius: 150, border: "8px solid #d9a441", marginTop: 36, objectFit: "cover" }}
            alt=""
          />
        )}
        <div
          style={{
            fontFamily: "Fraunces",
            fontSize: opts.name.length > 14 ? 56 : 72,
            marginTop: 32,
            textAlign: "center",
            display: "flex",
          }}
        >
          {opts.name}
        </div>
        {/* Icons are drawn as SVG: the bundled fonts have no ✓ or ★ glyphs. */}
        <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 16, color: "#b8332e" }}>
          {isChild ? (
            <>
              <svg width="56" height="56" viewBox="0 0 24 24">
                <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#b8332e" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span style={{ fontSize: 60, fontWeight: 600 }}>APPROVED</span>
            </>
          ) : (
            [0, 1, 2].map((i) => (
              <svg key={i} width="48" height="48" viewBox="0 0 24 24">
                <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="#d9a441" />
              </svg>
            ))
          )}
        </div>
        <div style={{ marginTop: 28, fontSize: 26, color: "#1f2a24aa", display: "flex" }}>
          {isChild ? "Signed, Santa Claus" : "With love, Santa"}
        </div>
      </div>
    </div>,
    FRAME.width,
    FRAME.height,
  );
}
