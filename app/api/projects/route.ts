import { nanoid } from "nanoid";
import { isTextAllowed } from "@/lib/ai";
import { collections, type Project } from "@/lib/db";
import { errorResponse, json, publicProject } from "@/lib/http";
import { ProjectInputSchema } from "@/lib/schemas";
import { getAnonId } from "@/lib/session";
import type { CharacterId } from "@/lib/config";
import { deliveryTime } from "@/lib/christmas";

/** Creates a draft project from the wizard state. */
export async function POST(req: Request) {
  try {
    const input = ProjectInputSchema.parse(await req.json());
    if (!(await isTextAllowed(`${input.recipient.name}\n${input.script}`))) {
      return json({ error: "content_not_allowed" }, 422);
    }
    const now = new Date();
    const project: Project = {
      _id: nanoid(12),
      anonId: await getAnonId(),
      lang: input.lang,
      recipient: input.recipient,
      tone: input.tone,
      characterId: input.characterId as CharacterId,
      voiceId: input.voiceId,
      script: input.script,
      ...(input.gift ? { gift: { ...input.gift, deliverAt: deliveryTime(input.gift.deliverOn) ?? undefined } } : {}),
      status: "draft",
      createdAt: now,
      updatedAt: now,
    };
    await (await collections()).projects.insertOne(project);
    return json(publicProject(project, true), 201);
  } catch (e) {
    return errorResponse(e);
  }
}
