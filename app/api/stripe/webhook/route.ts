import { json } from "@/lib/http";
import { APP_TAG, fulfillCheckout, stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return json({ error: "not_configured" }, 400);

  let event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return json({ error: "bad_signature" }, 400);
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    // Shared Stripe account: acknowledge other apps' sessions without touching them.
    if (event.data.object.metadata?.app !== APP_TAG) return json({ received: true, ignored: true });
    try {
      await fulfillCheckout(event.data.object.id);
    } catch (e) {
      console.error("Fulfilment failed", e);
      return json({ error: "fulfilment_failed" }, 500); // Stripe retries
    }
  }
  return json({ received: true });
}
