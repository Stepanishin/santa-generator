import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { LimitError } from "./limits";
import { collections, type Project } from "./db";
import { getAnonId } from "./session";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(e: unknown) {
  if (e instanceof ZodError) return json({ error: "invalid_input", issues: e.issues }, 400);
  if (e instanceof LimitError) return json({ error: "free_limit", kind: e.kind }, 429);
  console.error(e);
  return json({ error: "server_error" }, 500);
}

/** Loads a project only if the current visitor (browser) created it. */
export async function loadOwnedProject(id: string): Promise<Project | null> {
  const { projects } = await collections();
  const project = await projects.findOne({ _id: id });
  if (!project) return null;
  return project.anonId === (await getAnonId()) ? project : null;
}

/** Fields that are safe to send to the browser. */
export function publicProject(p: Project, owner: boolean) {
  return {
    id: p._id,
    status: p.status,
    lang: p.lang,
    characterId: p.characterId,
    recipientName: p.recipient.name,
    videoUrl: p.videoUrl ?? null,
    paid: Boolean(p.paidAt),
    error: p.status === "failed" ? "render_failed" : null,
    ...(owner
      ? {
          recipient: p.recipient,
          tone: p.tone,
          voiceId: p.voiceId,
          script: p.script,
          audioUrl: p.audio?.url ?? null,
          photoUrl: p.photoUrl ?? null,
          gift: p.gift ? { email: p.gift.email, deliverOn: p.gift.deliverOn } : null,
        }
      : {}),
  };
}
