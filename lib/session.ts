import { cookies, headers } from "next/headers";

export const ANON_COOKIE = "sv_anon";

/** Anonymous visitor id, set by middleware.ts. */
export async function getAnonId(): Promise<string> {
  const id = (await cookies()).get(ANON_COOKIE)?.value;
  if (!id) throw new Error("Missing visitor cookie");
  return id;
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
