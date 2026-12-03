import { errorResponse, json, loadOwnedProject } from "@/lib/http";
import { queuePaid, startRender } from "@/lib/render";

type Ctx = { params: Promise<{ id: string }> };

/** Retries a paid video whose render failed. Unpaid projects go through checkout instead. */
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const project = await loadOwnedProject(id);
    if (!project) return json({ error: "not_found" }, 404);
    if (!project.paidAt) return json({ error: "payment_required" }, 402);
    if (!(await queuePaid(id))) return json({ error: "not_retryable" }, 409);
    await startRender(id);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
