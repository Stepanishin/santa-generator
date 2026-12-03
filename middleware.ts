import { NextResponse, type NextRequest } from "next/server";

const ANON_COOKIE = "sv_anon";

export function middleware(req: NextRequest) {
  if (req.cookies.get(ANON_COOKIE)) return NextResponse.next();

  const id = crypto.randomUUID();
  // Make the cookie visible to route handlers in this same request.
  req.cookies.set(ANON_COOKIE, id);
  const res = NextResponse.next({ request: { headers: req.headers } });
  res.cookies.set(ANON_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

export const config = {
  matcher: ["/((?!_next/|characters/|voices/|favicon.ico|api/stripe/webhook).*)"],
};
