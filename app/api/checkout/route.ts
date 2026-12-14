import { z } from "zod";
import { PRICE_CENTS } from "@/lib/config";
import { errorResponse, json, loadOwnedProject } from "@/lib/http";
import { APP_TAG, stripe } from "@/lib/stripe";

const Body = z.object({ projectId: z.string().min(1) });

export async function POST(req: Request) {
  try {
    const { projectId } = Body.parse(await req.json());
    const project = await loadOwnedProject(projectId);
    if (!project) return json({ error: "not_found" }, 404);
    if (project.paidAt) return json({ error: "already_paid" }, 409);

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: PRICE_CENTS,
            product_data: {
              name: "Personal video message from Santa",
              description: `For ${project.recipient.name}`,
            },
          },
        },
      ],
      metadata: { app: APP_TAG, projectId },
      payment_intent_data: { metadata: { app: APP_TAG, projectId } },
      allow_promotion_codes: true,
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "true" },
      success_url: `${appUrl}/v/${projectId}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/create?project=${projectId}`,
    });
    return json({ url: session.url, id: session.id });
  } catch (e) {
    return errorResponse(e);
  }
}
