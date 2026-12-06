import { z } from "zod";
import {
  CHARACTERS,
  ENABLED_LANGS,
  MAX_SCRIPT_CHARS,
  MIN_SCRIPT_CHARS,
  OCCASIONS,
  RECIPIENT_KINDS,
  TONES,
  VOICES,
  type Lang,
} from "./config";

const characterIds = CHARACTERS.map((c) => c.id) as [string, ...string[]];
const voiceIds = VOICES.map((v) => v.id) as [string, ...string[]];

export const RecipientSchema = z.object({
  name: z.string().trim().min(1).max(40),
  kind: z.enum(RECIPIENT_KINDS),
  age: z.number().int().min(1).max(120).optional(),
  details: z.string().trim().max(600).default(""),
  fromName: z.string().trim().max(40).default(""),
  occasion: z.enum(OCCASIONS).default("general"),
});

export const ScriptRequestSchema = z.object({
  lang: z.enum(ENABLED_LANGS as unknown as [Lang, ...Lang[]]),
  characterId: z.enum(characterIds),
  tone: z.enum(TONES),
  recipient: RecipientSchema,
  /** Whether a photo is (or will be) attached, so the script can mention it. */
  hasPhoto: z.boolean().default(false),
});

export const GiftSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  deliverOn: z.enum(["now", "dec24", "dec25"]),
});

export const ProjectInputSchema = ScriptRequestSchema.extend({
  voiceId: z.enum(voiceIds),
  script: z.string().trim().min(MIN_SCRIPT_CHARS).max(MAX_SCRIPT_CHARS),
  gift: GiftSchema.nullish(),
});

export type ProjectInput = z.infer<typeof ProjectInputSchema>;
