import { generateScripts } from "@/lib/ai";
import { errorResponse, json } from "@/lib/http";
import { consumeFree } from "@/lib/limits";
import { ScriptRequestSchema } from "@/lib/schemas";
import { getAnonId, getClientIp } from "@/lib/session";
import type { CharacterId } from "@/lib/config";

export async function POST(req: Request) {
  try {
    const input = ScriptRequestSchema.parse(await req.json());
    const [anonId, ip] = await Promise.all([getAnonId(), getClientIp()]);
    await consumeFree("script", { anonId, ip });

    const variants = await generateScripts({ ...input, characterId: input.characterId as CharacterId });
    return json({ variants });
  } catch (e) {
    return errorResponse(e);
  }
}
