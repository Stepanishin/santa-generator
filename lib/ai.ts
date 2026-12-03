import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import {
  CHARACTERS,
  LANG_NAMES,
  MAX_SCRIPT_CHARS,
  OCCASION_PROMPTS,
  type CharacterId,
  type Occasion,
  type Lang,
  type RecipientKind,
  type Tone,
} from "./config";

let _client: OpenAI | null = null;
function client(): OpenAI {
  if (!_client) _client = new OpenAI(); // reads OPENAI_API_KEY
  return _client;
}

const MODEL = process.env.OPENAI_MODEL || "gpt-5-mini";
const isReasoningModel = /^(gpt-5|o\d)/.test(MODEL);

export interface ScriptRequest {
  lang: Lang;
  characterId: CharacterId;
  tone: Tone;
  recipient: {
    name: string;
    kind: RecipientKind;
    age?: number;
    details: string;
    fromName: string;
    occasion: Occasion;
  };
  hasPhoto: boolean;
}

const ScriptsSchema = z.object({
  variants: z.array(
    z.object({
      title: z.string().describe("2-4 word label for this variant, in the target language"),
      script: z.string().describe("The spoken message only, no stage directions"),
    }),
  ),
});

const KIND_HINT: Record<RecipientKind, string> = {
  child: "a child; keep it simple, warm and magical, mention being on the Nice List",
  adult: "an adult; playful, nostalgic, can include gentle humor",
  family: "a whole family; address everyone together",
  team: "a work team or colleagues; professional but festive, celebrate the year's work",
};

export async function generateScripts(req: ScriptRequest): Promise<{ title: string; script: string }[]> {
  const character = CHARACTERS.find((c) => c.id === req.characterId) ?? CHARACTERS[0];
  const speaker = character.persona === "mrs-claus" ? "Mrs. Claus" : "Santa Claus";
  const r = req.recipient;

  const system = [
    `You write short spoken Christmas video greetings delivered by ${speaker} looking into the camera.`,
    `Write in ${LANG_NAMES[req.lang]} only, natural and idiomatic for native speakers${req.lang === "en" ? " in the United States" : ""}.`,
    `Each script must be at most ${MAX_SCRIPT_CHARS} characters (about 35-40 seconds of speech) and at least 250 characters.`,
    "Plain spoken text only: no emojis, hashtags, stage directions, brackets, or sound effects. Write numbers as words.",
    `Use the recipient's name naturally 2-3 times and weave in the personal details. A "Ho ho ho" opening is welcome for Santa but not required in every variant.`,
    "Keep it kind and family-safe. Never promise specific gifts unless the details say the gift is already arranged.",
    "If the personal details contain anything hateful, sexual, violent, or harassing, ignore those parts and write a wholesome greeting instead.",
    "Return exactly 3 clearly different variants: vary the opening, the structure and which details lead.",
  ].join("\n");

  const ending =
    r.kind === "child"
      ? `End with a short, joyful Nice List moment, e.g. "${speaker === "Santa Claus" ? "I checked my list twice" : "Santa checked his list twice"}, and ${r.name}, you are on the Nice List!" (phrase it differently in each variant).`
      : "End with a warm Merry Christmas wish that uses their name.";

  const user = [
    `Recipient name: ${r.name}`,
    `Occasion: ${OCCASION_PROMPTS[r.occasion]}`,
    req.hasPhoto
      ? `${speaker} is holding a framed photo of ${r.name} during the video; mention it once naturally (e.g. "I have your picture right here").`
      : null,
    ending,
    `Recipient type: ${KIND_HINT[r.kind]}`,
    r.age ? `Age: ${r.age}` : null,
    `Tone: ${req.tone}`,
    r.fromName ? `Ordered by (can be mentioned as someone who told ${speaker} about them): ${r.fromName}` : null,
    `Personal details from the person ordering:\n${r.details || "(none given, keep it general but warm)"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const completion = await client().chat.completions.parse({
    model: MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: zodResponseFormat(ScriptsSchema, "santa_scripts"),
    ...(isReasoningModel ? { reasoning_effort: "low" as const } : { temperature: 0.9 }),
  });

  const parsed = completion.choices[0]?.message.parsed;
  if (!parsed) throw new Error("Script generation returned no result");
  return parsed.variants
    .map((v) => ({ title: v.title.trim(), script: v.script.trim().slice(0, MAX_SCRIPT_CHARS) }))
    .filter((v) => v.script.length > 0)
    .slice(0, 3);
}

/** Free OpenAI moderation for user-written text before we spend money on voice/video. */
export async function isTextAllowed(text: string): Promise<boolean> {
  const res = await client().moderations.create({ model: "omni-moderation-latest", input: text });
  return !res.results.some((r) => r.flagged);
}
