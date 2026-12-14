import { NextResponse } from "next/server";
import { APP_TAG, stripe } from "@/lib/stripe";

/**
 * Stable link to a Stripe Checkout session, used to hop from an in-app browser (Instagram/Facebook)
 * to Safari/Chrome where Apple Pay / Google Pay work. Stripe URLs carry a #fragment, which
 * x-safari-/intent: links can't pass reliably, so we redirect server-side instead.
 */
export async function GET(req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  // Behind the App Platform proxy req.url is localhost, so build redirects from the public URL.
  const base = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  const home = new URL("/", base);
  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) return NextResponse.redirect(home);
  try {
    const s = await stripe().checkout.sessions.retrieve(sessionId);
    if (s.metadata?.app !== APP_TAG) return NextResponse.redirect(home);
    if (s.status === "open" && s.url) return NextResponse.redirect(s.url);
    const id = s.metadata?.projectId;
    return NextResponse.redirect(new URL(id ? (s.status === "complete" ? `/v/${id}?session_id=${s.id}` : `/create?project=${id}`) : "/", base));
  } catch {
    return NextResponse.redirect(home);
  }
}
