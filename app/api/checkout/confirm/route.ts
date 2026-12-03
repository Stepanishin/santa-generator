import { errorResponse, json } from "@/lib/http";
import { fulfillCheckout } from "@/lib/stripe";

/** Called by the success page, so the video starts even if the webhook is slow or not configured. */
export async function POST(req: Request) {
  try {
    const { sessionId } = (await req.json()) as { sessionId?: string };
    if (!sessionId?.startsWith("cs_")) return json({ error: "invalid_session" }, 400);
    const result = await fulfillCheckout(sessionId);
    if (!result) return json({ error: "not_paid" }, 402);
    return json({ ok: true, projectId: result.projectId });
  } catch (e) {
    return errorResponse(e);
  }
}
