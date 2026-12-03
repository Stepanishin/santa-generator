import type { Lang, Occasion, RecipientKind, Tone } from "./config";

export interface Dict {
  brand: string;
  nav: { create: string; pricing: string; faq: string };
  hero: { badge: string; title: string; subtitle: string; cta: string; note: string };
  how: { title: string; steps: [string, string][] };
  pricing: { title: string; subtitle: string; perVideo: string; features: string[] };
  faq: { title: string; items: [string, string][] };
  footer: string;
  legal: { terms: string; privacy: string; refunds: string; contact: string; consentPrefix: string; consentAnd: string };
  wizard: {
    steps: string[];
    back: string;
    next: string;
    who: {
      title: string;
      name: string;
      namePh: string;
      kind: string;
      kinds: Record<RecipientKind, string>;
      age: string;
      details: string;
      detailsPh: string;
      from: string;
      fromPh: string;
      occasion: string;
      occasions: Record<Occasion, string>;
      photo: string;
      photoHint: string;
      photoAdd: string;
      photoRemove: string;
      photoBad: string;
      language: string;
      languageHint: string;
    };
    look: { title: string; subtitle: string };
    voice: { title: string; subtitle: string; play: string; stop: string; noSample: string };
    message: {
      title: string;
      tone: string;
      tones: Record<Tone, string>;
      generate: string;
      regenerate: string;
      generating: string;
      writeOwn: string;
      pick: string;
      editor: string;
      editorPh: string;
      chars: (n: number, max: number) => string;
      tooShort: string;
    };
    preview: {
      title: string;
      listen: string;
      listening: string;
      summary: string;
      includes: string;
      buy: (price: string) => string;
      secure: string;
    };
  };
  result: {
    rendering: string;
    renderingHint: string;
    queued: string;
    done: (name: string) => string;
    failed: string;
    retry: string;
    download: string;
    copyLink: string;
    copied: string;
    share: string;
    another: string;
    shareText: (name: string) => string;
    notFound: string;
    confirming: string;
  };
  errors: {
    generic: string;
    limit: string;
    content: string;
  };
}

const en: Dict = {
  brand: "Nice List from Santa",
  nav: { create: "Create video", pricing: "Pricing", faq: "FAQ" },
  hero: {
    badge: "New for Christmas 2026",
    title: "A personal video message from Santa",
    subtitle:
      "Santa says their name, remembers what made this year special, and wishes them a magical Christmas. Ready in minutes.",
    cta: "Create your Santa video",
    note: "No sign-up. Write the message, hear Santa's voice, pay once, get the video.",
  },
  how: {
    title: "How it works",
    steps: [
      ["Tell us about them", "Name, age, and a few things Santa should know: achievements, hobbies, pets, wishes."],
      ["Add their photo", "Santa holds it in his hands and it appears on their Nice List certificate."],
      ["Pick Santa, voice and message", "AI writes three versions for the occasion. Pick one, edit it, or write your own."],
      ["Watch, download, share", "Santa speaks your message on video. Download it or share the link."],
    ],
  },
  pricing: {
    title: "One price. No sign-up.",
    subtitle: "Pay once, get your video. No subscription, no account.",
    perVideo: "per video",
    features: [
      "Santa says their name and talks about their year",
      "Their photo in Santa's hands",
      "Nice List certificate at the end",
      "HD video to download and share",
      "Free re-render if anything goes wrong",
    ],
  },
  faq: {
    title: "Questions",
    items: [
      ["How long is the video?", "Around 30 to 40 seconds, the sweet spot for kids' attention spans and for sharing."],
      ["How long does it take?", "Usually 5 to 15 minutes after payment. You can close the page: we email you the link when it's ready."],
      ["Can I change the message?", "Yes. Edit the AI text or write your own before you create the video."],
      ["Is it really Santa?", "Santa's video, voice and lip movements are created with AI from a professional Santa portrait, so every message can be truly personal. Kids just see Santa talking to them."],
      ["Can I add a photo?", "Yes. Santa holds their photo in a frame during the video, and it appears on the Nice List certificate at the end."],
      ["Is it only for kids?", "No. There are tones for adults, families and teams too: funny, heartfelt or encouraging."],
      ["Do I need an account?", "No. Just pay with your card, Apple Pay or Google Pay and keep the link to your video."],
      ["What if something goes wrong?", "If a video fails, you can re-render it for free from the same link."],
    ],
  },
  footer: "Made with Christmas magic. Santa Claus is a holiday tradition and is not affiliated with any brand.",
  legal: {
    terms: "Terms",
    privacy: "Privacy",
    refunds: "Refunds",
    contact: "Contact",
    consentPrefix: "By paying you agree to our",
    consentAnd: "and",
  },
  wizard: {
    steps: ["Who", "Santa", "Voice", "Message", "Create"],
    back: "Back",
    next: "Next",
    who: {
      title: "Who is this video for?",
      name: "Their name",
      namePh: "e.g. Emma",
      kind: "Who are they?",
      kinds: { child: "A child", adult: "An adult", family: "A family", team: "A team" },
      age: "Age (optional)",
      details: "What should Santa know?",
      detailsPh: "Learned to ride a bike, loves dinosaurs, has a puppy named Max, wants a telescope...",
      from: "From (optional)",
      fromPh: "e.g. Mom and Dad",
      occasion: "What's special this year?",
      occasions: {
        general: "Just Christmas",
        "good-grades": "Did great at school",
        "new-sibling": "New baby sibling",
        moving: "Moved to a new home",
        "first-christmas": "Baby's first Christmas",
        "big-achievement": "Big achievement",
        kindness: "So kind and helpful",
        "tough-year": "A tough year",
      },
      photo: "Their photo (optional)",
      photoHint: "Santa will hold it in the video and it goes on their Nice List certificate.",
      photoAdd: "Add a photo",
      photoRemove: "Remove",
      photoBad: "Please use a JPG, PNG or HEIC photo under 10 MB.",
      language: "Video language",
      languageHint: "Santa will speak this language.",
    },
    look: { title: "Choose your Santa", subtitle: "This is who will appear in the video." },
    voice: {
      title: "Choose a voice",
      subtitle: "Pick the voice that feels most like Santa to you.",
      play: "Play sample",
      stop: "Stop",
      noSample: "Sample coming soon",
    },
    message: {
      title: "Santa's message",
      tone: "Tone",
      tones: { magical: "Magical", funny: "Funny", heartfelt: "Heartfelt", encouraging: "Encouraging" },
      generate: "Write it for me",
      regenerate: "Write new versions",
      generating: "Santa's elves are writing...",
      writeOwn: "or write your own below",
      pick: "Use this",
      editor: "Final message",
      editorPh: "Ho ho ho! Hello Emma...",
      chars: (n, max) => `${n} / ${max} characters`,
      tooShort: "The message is too short.",
    },
    preview: {
      title: "Listen and create",
      listen: "Listen to Santa (free)",
      listening: "Warming up Santa's voice...",
      summary: "Your video",
      includes: "Included",
      buy: (price) => `Pay ${price} and create video`,
      secure: "Secure payment by Stripe. Apple Pay and Google Pay supported. We email you the video when it's ready.",
    },
  },
  result: {
    rendering: "Santa is recording your video...",
    renderingHint: "This usually takes 5 to 15 minutes. You can close this page: we'll email you the link as soon as it's ready.",
    queued: "Getting things ready...",
    done: (name) => `Santa's video for ${name} is ready!`,
    failed: "Something went wrong while recording this video. You can re-render it for free.",
    retry: "Re-render for free",
    download: "Download video",
    copyLink: "Copy link",
    copied: "Copied!",
    share: "Share",
    another: "Make another video",
    shareText: (name) => `Santa recorded a special message for ${name}!`,
    notFound: "This video doesn't exist.",
    confirming: "Confirming your payment...",
  },
  errors: {
    generic: "Something went wrong. Please try again.",
    limit: "You've reached today's free limit. Create your video, or come back tomorrow.",
    content: "Santa can't say that one. Please keep the message kind and family-friendly.",
  },
};

/** Add a language: write its Dict here and list it in ENABLED_LANGS (lib/config.ts). */
const DICTS: Partial<Record<Lang, Dict>> = { en };

export function getDict(lang: Lang): Dict {
  return DICTS[lang] ?? en;
}
