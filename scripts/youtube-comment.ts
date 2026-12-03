/**
 * Posts the pinned-comment text from youtube.json once the video is public.
 *   npx tsx scripts/youtube-comment.ts shorts/001
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { google } from "googleapis";

const dir = process.argv[2];
const metaPath = path.join(dir, "youtube.json");
const meta = JSON.parse(readFileSync(metaPath, "utf8"));
const auth = new google.auth.OAuth2(process.env.YOUTUBE_CLIENT_ID, process.env.YOUTUBE_CLIENT_SECRET);
auth.setCredentials({ refresh_token: process.env.YOUTUBE_REFRESH_TOKEN });
const yt = google.youtube({ version: "v3", auth });

(async () => {
  if (meta.commentId) return console.log("Comment already posted");
  const v = (await yt.videos.list({ part: ["status"], id: [meta.videoId] })).data.items?.[0];
  if (v?.status?.privacyStatus !== "public") return console.log(`Not public yet (${v?.status?.privacyStatus})`);
  const res = await yt.commentThreads.insert({
    part: ["snippet"],
    requestBody: { snippet: { videoId: meta.videoId, topLevelComment: { snippet: { textOriginal: meta.pinnedComment } } } },
  });
  writeFileSync(metaPath, JSON.stringify({ ...meta, commentId: res.data.id }, null, 2));
  console.log(`Comment posted on https://youtube.com/shorts/${meta.videoId}. Pin it in YouTube Studio.`);
})().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});
