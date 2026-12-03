import { readFile } from "fs/promises";
import path from "path";
import { ImageResponse } from "next/og";
import { PRICE_USD } from "@/lib/site";

export const runtime = "nodejs";
export const alt = "Nice List from Santa: a personalized video message from Santa";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview (Facebook, iMessage, X, Slack...). */
export default async function OgImage() {
  const [santa, font] = await Promise.all([
    readFile(path.join(process.cwd(), "public/characters/classic.jpg")),
    readFile(path.join(process.cwd(), "node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff")),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#1d4636", color: "#fbf6ee" }}>
        <img
          src={`data:image/jpeg;base64,${santa.toString("base64")}`}
          width={420}
          height={630}
          style={{ objectFit: "cover" }}
          alt=""
        />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px", flex: 1 }}>
          <div style={{ fontSize: 30, color: "#d9a441", letterSpacing: 4, display: "flex" }}>NICE LIST FROM SANTA</div>
          <div style={{ fontFamily: "Fraunces", fontSize: 66, lineHeight: 1.1, marginTop: 20, display: "flex" }}>
            A personal video message from Santa
          </div>
          <div style={{ fontSize: 30, marginTop: 28, color: "#fbf6eecc", display: "flex" }}>
            Their name, their photo, their Nice List certificate.
          </div>
          <div
            style={{
              marginTop: 40,
              alignSelf: "flex-start",
              background: "#b8332e",
              borderRadius: 999,
              padding: "16px 36px",
              fontSize: 32,
              display: "flex",
            }}
          >
            ${PRICE_USD} · Ready in minutes
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Fraunces", data: font, weight: 700, style: "normal" }] },
  );
}
