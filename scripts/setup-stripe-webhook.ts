/**
 * Creates (or reuses) the Stripe webhook endpoint for the deployed app and prints its signing secret.
 *   STRIPE_SECRET_KEY=sk_live_... APP_URL=https://your-domain npx tsx scripts/setup-stripe-webhook.ts
 * Put the printed whsec_... into STRIPE_WEBHOOK_SECRET on the server.
 */
import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
const appUrl = process.env.APP_URL?.replace(/\/$/, "");
if (!key || !appUrl) throw new Error("Set STRIPE_SECRET_KEY and APP_URL");

const stripe = new Stripe(key);
const url = `${appUrl}/api/stripe/webhook`;
const events: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
];

(async () => {
  const existing = (await stripe.webhookEndpoints.list({ limit: 100 })).data.find((w) => w.url === url);
  if (existing) {
    console.log(`Endpoint already exists: ${existing.id}. Its secret is only shown at creation; roll it in the Dashboard if lost.`);
    return;
  }
  const created = await stripe.webhookEndpoints.create({ url, enabled_events: events, description: "Nice List from Santa" });
  console.log(`Created ${created.id} for ${url}\nSTRIPE_WEBHOOK_SECRET=${created.secret}`);
})();
