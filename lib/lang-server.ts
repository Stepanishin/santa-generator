import { cookies } from "next/headers";
import { DEFAULT_LANG, isLang, type Lang } from "./config";

export const LANG_COOKIE = "sv_lang";

/** English unless the visitor picked another language. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : DEFAULT_LANG;
}
