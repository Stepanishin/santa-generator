import { errorResponse, json, loadOwnedProject } from "@/lib/http";
import { consumeFree } from "@/lib/limits";
import { audioKey, ensureAudio } from "@/lib/render";
import { getAnonId, getClientIp } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

/** Free voice preview of the current script. Cached, so replaying it costs nothing. */
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const project = await loadOwnedProject(id);
    if (!project) return json({ error: "not_found" }, 404);

    if (project.audio?.key !== audioKey(project)) {
      const [anonId, ip] = await Promise.all([getAnonId(), getClientIp()]);
      await consumeFree("audio", { anonId, ip });
    }
    const audioUrl = await ensureAudio(project);
    return json({ audioUrl });
  } catch (e) {
    return errorResponse(e);
  }
}
