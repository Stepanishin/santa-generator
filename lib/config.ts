export const LANGS = ["en", "es", "fr", "de", "it", "pt"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";

/**
 * Languages offered in the UI and for videos. The script writer and voices already
 * support all LANGS; to launch one, add its Dict in lib/i18n.ts and list it here.
 */
export const ENABLED_LANGS: readonly Lang[] = ["en"];

export const LANG_NAMES: Record<Lang, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
};

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (ENABLED_LANGS as readonly string[]).includes(v);
}

export type CharacterId = "classic" | "fireside" | "snowy" | "workshop" | "mrs-claus";

export interface Character {
  id: CharacterId;
  name: string;
  /** Who speaks: drives the script persona and the default voice. */
  persona: "santa" | "mrs-claus";
  image: string; // served from /public
  defaultVoice: string;
  /** Prompt used by scripts/generate-characters.ts to create the image. */
  imagePrompt: string;
}

const PORTRAIT =
  "photorealistic portrait, head and shoulders, looking straight into the camera, mouth closed, warm cinematic lighting, shallow depth of field, 9:16 vertical, high detail, friendly expression";

export const CHARACTERS: Character[] = [
  {
    id: "classic",
    name: "Classic Santa",
    persona: "santa",
    image: "/characters/classic.jpg",
    defaultVoice: "Bill",
    imagePrompt: `Santa Claus with a full white beard, red velvet suit with white fur trim, sitting in a cozy living room with a decorated Christmas tree and twinkling lights behind him, ${PORTRAIT}`,
  },
  {
    id: "fireside",
    name: "Fireside Santa",
    persona: "santa",
    image: "/characters/fireside.jpg",
    defaultVoice: "Brian",
    imagePrompt: `Black Santa Claus with a full white beard, red suit with white fur trim, gold-rimmed glasses, sitting in a leather armchair next to a crackling fireplace with stockings, ${PORTRAIT}`,
  },
  {
    id: "snowy",
    name: "Snowy Santa",
    persona: "santa",
    image: "/characters/snowy.jpg",
    defaultVoice: "George",
    imagePrompt: `Santa Claus with a full white beard and red hat, standing outdoors at the North Pole at night, gentle snowfall, a sleigh and soft northern lights in the background, ${PORTRAIT}`,
  },
  {
    id: "workshop",
    name: "Workshop Santa",
    persona: "santa",
    image: "/characters/workshop.jpg",
    defaultVoice: "Callum",
    imagePrompt: `Santa Claus with a full white beard, red suit with rolled-up sleeves, in a magical toy workshop full of wooden toys, wrapped presents and warm lanterns, ${PORTRAIT}`,
  },
  {
    id: "mrs-claus",
    name: "Mrs. Claus",
    persona: "mrs-claus",
    image: "/characters/mrs-claus.jpg",
    defaultVoice: "Matilda",
    imagePrompt: `Mrs. Claus, a kind elderly woman with white hair in a bun, round glasses, red velvet dress with white fur trim, in a cozy North Pole kitchen with gingerbread cookies and Christmas lights, ${PORTRAIT}`,
  },
];

export interface Voice {
  /** ElevenLabs voice name as accepted by fal-ai/elevenlabs/tts/multilingual-v2. */
  id: string;
  label: string;
  description: string;
  persona: "santa" | "mrs-claus";
}

export const VOICES: Voice[] = [
  { id: "Bill", label: "Grandpa Warm", description: "Gentle, kind, classic", persona: "santa" },
  { id: "Brian", label: "Deep & Jolly", description: "Deep storyteller", persona: "santa" },
  { id: "George", label: "Old-World", description: "Warm British charm", persona: "santa" },
  { id: "Callum", label: "Husky", description: "Rugged, hearty", persona: "santa" },
  { id: "Matilda", label: "Sweet Mrs. Claus", description: "Warm and friendly", persona: "mrs-claus" },
  { id: "Charlotte", label: "Cheerful Mrs. Claus", description: "Bright and playful", persona: "mrs-claus" },
];

export const TONES = ["magical", "funny", "heartfelt", "encouraging"] as const;
export type Tone = (typeof TONES)[number];

export const RECIPIENT_KINDS = ["child", "adult", "family", "team"] as const;
export type RecipientKind = (typeof RECIPIENT_KINDS)[number];

/**
 * ~40 seconds of speech. Video cost scales per second, so the cap protects margin.
 * Kling AI Avatar v2 Standard on fal: ~$0.056/s => ~$2.25 for a 40s video.
 */
export const MAX_SCRIPT_CHARS = 550;
export const MIN_SCRIPT_CHARS = 40;

/** One video, one price. Cost per video is ~$2.50 (video + voice + photo edit) before Stripe fees. */
export const PRICE_CENTS = 499;

/** Free tries before paying, per visitor per day: script drafts and voice previews (no free videos). */
export const FREE_LIMITS = {
  script: 12, // AI script generations (each returns several variants)
  audio: 4, // voice previews
} as const;

/**
 * Site-wide daily caps on free features, so bots can't run up the AI bill.
 * ~$0.05 per voice preview, <$0.01 per script batch. Override with env vars.
 */
export const FREE_GLOBAL_DAILY = {
  script: Number(process.env.FREE_SCRIPT_DAILY_CAP) || 2000,
  audio: Number(process.env.FREE_AUDIO_DAILY_CAP) || 300,
} as const;

export const FAL_MODELS = {
  tts: "fal-ai/elevenlabs/tts/multilingual-v2",
  avatar: "fal-ai/kling-video/ai-avatar/v2/standard",
  /** Puts the uploaded photo into Santa's hands (~$0.04 per image). */
  imageEdit: "fal-ai/nano-banana/edit",
} as const;

export const OCCASIONS = [
  "general",
  "good-grades",
  "new-sibling",
  "moving",
  "first-christmas",
  "big-achievement",
  "kindness",
  "tough-year",
] as const;
export type Occasion = (typeof OCCASIONS)[number];

/** What the script writer is told for each occasion. */
export const OCCASION_PROMPTS: Record<Occasion, string> = {
  general: "A classic Christmas greeting.",
  "good-grades": "Celebrate how hard they worked at school this year and their good grades.",
  "new-sibling": "They became a big brother or sister this year; praise how loving and helpful they are.",
  moving: "They moved to a new home this year; reassure them Santa knows the new address and is proud of how brave they were.",
  "first-christmas": "This is the baby's very first Christmas; speak warmly to the baby and the proud family.",
  "big-achievement": "Celebrate a big achievement from this year (see the details).",
  kindness: "Celebrate their kindness, sharing and helping others this year.",
  "tough-year": "It was a hard year for them; be gentle, comforting and hopeful without dwelling on details.",
};

/** Photos go to the child, adult and family flows, not to team videos. */
export const PHOTO_KINDS: readonly RecipientKind[] = ["child", "adult", "family"];
