import { isTextAllowed } from "@/lib/ai";
import { collections } from "@/lib/db";
import { errorResponse, json, loadOwnedProject, publicProject } from "@/lib/http";
import { refreshRender } from "@/lib/render";
import { ProjectInputSchema } from "@/lib/schemas";
import type { CharacterId } from "@/lib/config";
import { deliveryTime } from "@/lib/christmas";

type Ctx = { params: Promise<{ id: string }> };

/** Anyone with the link can see a finished video; only the owner sees the draft details. */
export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const owned = await loadOwnedProject(id);
    let project = owned ?? (await (await collections()).projects.findOne({ _id: id }));
    if (!project) return json({ error: "not_found" }, 404);
    project = await refreshRender(project);
    return json(publicProject(project, Boolean(owned)));
  } catch (e) {
    return errorResponse(e);
  }
}

/** Updates a draft (or a failed project before a retry). */
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const project = await loadOwnedProject(id);
    if (!project) return json({ error: "not_found" }, 404);
    if (!["draft", "failed"].includes(project.status)) return json({ error: "locked" }, 409);

    const input = ProjectInputSchema.parse(await req.json());
    if (input.script !== project.script && !(await isTextAllowed(`${input.recipient.name}\n${input.script}`))) {
      return json({ error: "content_not_allowed" }, 422);
    }
    const { projects } = await collections();
    const updated = await projects.findOneAndUpdate(
      { _id: id },
      {
        ...(input.gift ? {} : { $unset: { gift: "" } }),
        $set: {
          ...(input.gift ? { gift: { ...input.gift, deliverAt: deliveryTime(input.gift.deliverOn) ?? undefined } } : {}),
          lang: input.lang,
          recipient: input.recipient,
          tone: input.tone,
          characterId: input.characterId as CharacterId,
          voiceId: input.voiceId,
          script: input.script,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );
    return json(publicProject(updated!, true));
  } catch (e) {
    return errorResponse(e);
  }
}
