/**
 * Uploads a short to the Nice List from Santa channel.
 *   npx tsx scripts/youtube-upload.ts shorts/001            # schedule at publishAt from youtube.json
 *   npx tsx scripts/youtube-upload.ts shorts/001 --now      # publish immediately
 * youtube.json: { title, description, tags[], publishAt? (ISO) }
 * Writes the resulting video id back into youtube.json so a short is never uploaded twice.
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import { createReadStream, readFileSync, writeFileSync } from "fs";
import path from "path";
import { google } from "googleapis";

const dir = process.argv[2];
if (!dir) throw new Error("usage: youtube-upload.ts <folder> [--now]");
const now = process.argv.includes("--now");
const metaPath = path.join(dir, "youtube.json");
const meta = JSON.parse(readFileSync(metaPath, "utf8"));
if (meta.videoId) {
  console.log(`Already uploaded: https://youtube.com/shorts/${meta.videoId}`);
  process.exit(0);
}

const auth = new google.auth.OAuth2(process.env.YOUTUBE_CLIENT_ID, process.env.YOUTUBE_CLIENT_SECRET);
auth.setCredentials({ refresh_token: process.env.YOUTUBE_REFRESH_TOKEN });
const youtube = google.youtube({ version: "v3", auth });

(async () => {
  const scheduled = !now && meta.publishAt && new Date(meta.publishAt) > new Date();
  const res = await youtube.videos.insert({
    part: ["snippet", "status"],
    requestBody: {
      snippet: {
        title: meta.title,
        description: meta.description,
        tags: meta.tags,
        categoryId: "24", // Entertainment
        defaultLanguage: "en",
        defaultAudioLanguage: "en",
      },
      status: {
        privacyStatus: scheduled ? "private" : "public",
        ...(scheduled ? { publishAt: meta.publishAt } : {}),
        // Aimed at parents (it's an ad for a product), not at children.
        selfDeclaredMadeForKids: false,
        // Realistic AI-generated person: YouTube requires this disclosure.
        containsSyntheticMedia: true,
      },
    },
    media: { body: createReadStream(path.join(dir, "short.mp4")) },
  });
  const id = res.data.id!;
  writeFileSync(metaPath, JSON.stringify({ ...meta, videoId: id, uploadedAt: new Date().toISOString() }, null, 2));
  console.log(`Uploaded: https://youtube.com/shorts/${id} (${scheduled ? `scheduled ${meta.publishAt}` : "public now"})`);

  if (meta.pinnedComment) {
    try {
      await youtube.commentThreads.insert({
        part: ["snippet"],
        requestBody: { snippet: { videoId: id, topLevelComment: { snippet: { textOriginal: meta.pinnedComment } } } },
      });
      console.log("Comment posted (pin it in YouTube Studio)");
    } catch (e) {
      console.log("Comment not posted yet (allowed only after the video is public):", (e as Error).message.slice(0, 120));
    }
  }
})().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});
