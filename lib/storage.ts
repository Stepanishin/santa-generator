import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { uploadToFal } from "./fal";

/** Everything this app writes goes under this prefix, so a shared bucket stays tidy. */
const PREFIX = "santa-video";

let client: S3Client | null | undefined;
function spaces(): S3Client | null {
  if (client !== undefined) return client;
  const { SPACES_ENDPOINT, SPACES_REGION, SPACES_ACCESS_KEY_ID, SPACES_SECRET_ACCESS_KEY, SPACES_BUCKET } = process.env;
  client =
    SPACES_ENDPOINT && SPACES_ACCESS_KEY_ID && SPACES_SECRET_ACCESS_KEY && SPACES_BUCKET
      ? new S3Client({
          endpoint: SPACES_ENDPOINT,
          region: SPACES_REGION || "us-east-1",
          credentials: { accessKeyId: SPACES_ACCESS_KEY_ID, secretAccessKey: SPACES_SECRET_ACCESS_KEY },
        })
      : null;
  return client;
}

/**
 * Stores a finished video permanently and returns its public URL.
 * Falls back to fal storage (temporary URLs) when Spaces isn't configured, e.g. in local dev.
 */
export async function storeVideo(projectId: string, mp4: Buffer): Promise<string> {
  const s3 = spaces();
  if (!s3) {
    console.warn("Spaces not configured: video stored on fal (temporary URL)");
    return uploadToFal(mp4, "video/mp4");
  }
  const bucket = process.env.SPACES_BUCKET!;
  const key = `${PREFIX}/videos/${projectId}.mp4`;
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: mp4,
      ContentType: "video/mp4",
      ACL: "public-read",
      CacheControl: "public, max-age=31536000, immutable",
      ContentDisposition: `inline; filename="santa-video.mp4"`,
    }),
  );
  const host = new URL(process.env.SPACES_ENDPOINT!).host; // e.g. fra1.digitaloceanspaces.com
  return `https://${bucket}.${host}/${key}`;
}
