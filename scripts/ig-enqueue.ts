/**
 * Puts a short into the Instagram queue; the server publishes it at publishAt.
 *   npx tsx scripts/ig-enqueue.ts shorts/f001 2026-12-08T00:00:00Z
 *   npx tsx scripts/ig-enqueue.ts --list
 * Caption comes from shorts/<n>/instagram.json { caption, comment? }.
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
import { readFile } from "fs/promises";
import path from "path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

(async () => {
  const { db } = await import("../lib/db");
  const q = (await db()).collection("social_queue");
  if (process.argv[2] === "--list") {
    for (const i of await q.find({}).sort({ publishAt: 1 }).toArray())
      console.log(`${String(i._id).padEnd(10)} ${i.status.padEnd(10)} ${i.publishAt.toISOString()} ${i.permalink ?? i.error ?? ""}`);
    process.exit(0);
  }
  const [dir, when] = process.argv.slice(2);
  const name = path.basename(dir);
  const meta = JSON.parse(await readFile(path.join(dir, "instagram.json"), "utf8"));
  const s3 = new S3Client({
    endpoint: process.env.SPACES_ENDPOINT,
    region: process.env.SPACES_REGION,
    credentials: { accessKeyId: process.env.SPACES_ACCESS_KEY_ID!, secretAccessKey: process.env.SPACES_SECRET_ACCESS_KEY! },
  });
  const key = `santa-video/shorts/${name}.mp4`;
  await s3.send(new PutObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key, Body: await readFile(path.join(dir, "short.mp4")), ContentType: "video/mp4", ACL: "public-read" }));
  const videoUrl = `https://${process.env.SPACES_BUCKET}.${new URL(process.env.SPACES_ENDPOINT!).host}/${key}`;
  await q.updateOne(
    { _id: `ig:${name}` as never },
    { $set: { platform: "instagram", videoUrl, caption: meta.caption, comment: meta.comment, publishAt: new Date(when), status: "queued", attempts: 0, updatedAt: new Date() } },
    { upsert: true },
  );
  console.log(`Queued ig:${name} for ${when}`);
  process.exit(0);
})().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});
