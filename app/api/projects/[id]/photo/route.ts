import sharp from "sharp";
import { collections } from "@/lib/db";
import { uploadToFal } from "@/lib/fal";
import { errorResponse, json, loadOwnedProject } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

/** Uploads the recipient's photo. It is normalised to a 1024px JPEG with metadata (GPS etc.) stripped. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const project = await loadOwnedProject(id);
    if (!project) return json({ error: "not_found" }, 404);
    if (!["draft", "failed"].includes(project.status)) return json({ error: "locked" }, 409);

    const file = (await req.formData()).get("photo");
    if (!(file instanceof File)) return json({ error: "no_file" }, 400);
    if (file.size > MAX_BYTES || (file.type && !TYPES.includes(file.type))) {
      return json({ error: "bad_file" }, 400);
    }

    let jpeg: Buffer;
    try {
      jpeg = await sharp(Buffer.from(await file.arrayBuffer()))
        .rotate() // honour EXIF orientation before metadata is dropped
        .resize(1024, 1024, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 88 })
        .toBuffer();
    } catch {
      return json({ error: "bad_file" }, 400);
    }

    const photoUrl = await uploadToFal(jpeg, "image/jpeg");
    await (await collections()).projects.updateOne(
      { _id: id },
      { $set: { photoUrl, updatedAt: new Date() }, $unset: { composedImage: "" } },
    );
    return json({ photoUrl });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const project = await loadOwnedProject(id);
    if (!project) return json({ error: "not_found" }, 404);
    if (!["draft", "failed"].includes(project.status)) return json({ error: "locked" }, 409);
    await (await collections()).projects.updateOne(
      { _id: id },
      { $unset: { photoUrl: "", composedImage: "" }, $set: { updatedAt: new Date() } },
    );
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
