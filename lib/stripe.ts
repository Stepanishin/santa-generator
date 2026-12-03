import Stripe from "stripe";
import { collections } from "./db";
import { recordEvent } from "./events";
import { queuePaid, startRender } from "./render";

/** Tags our Checkout Sessions: the Stripe account is shared with other apps whose events we must ignore. */
export const APP_TAG = "nicelistfromsanta";

let _stripe: Stripe | null = null;
export function stripe(): Stripe {
  if (!_stripe) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    _stripe = new Stripe(key);
  }
  return _stripe;
}

/**
 * Marks the project paid and starts its video. Called from both the webhook and
 * the success page; the payments collection keyed by session id makes it run once.
 */
export async function fulfillCheckout(sessionId: string): Promise<{ projectId: string } | null> {
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  // Not ours (another app on the same Stripe account) or not paid yet: nothing to do.
  if (session.metadata?.app !== APP_TAG || !session.metadata?.projectId) return null;
  if (session.payment_status !== "paid") return null;
  const projectId = session.metadata.projectId;
  const email = (session.customer_details?.email || session.customer_email || "").toLowerCase();

  const { payments, projects } = await collections();
  try {
    await payments.insertOne({
      _id: session.id,
      email,
      amountCents: session.amount_total ?? 0,
      projectId,
      createdAt: new Date(),
    });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return { projectId }; // already fulfilled
    throw e;
  }

  const paid = await projects.findOneAndUpdate(
    { _id: projectId },
    { $set: { paidAt: new Date(), ...(email ? { email } : {}), updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  await recordEvent({
    type: "purchase",
    anonId: paid?.anonId,
    props: { projectId, amountCents: session.amount_total ?? 0, livemode: session.livemode, character: paid?.characterId ?? "", photo: Boolean(paid?.photoUrl) },
  });
  if (await queuePaid(projectId)) await startRender(projectId);
  return { projectId };
}
