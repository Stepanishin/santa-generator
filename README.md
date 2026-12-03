# Nice List from Santa

Personalized Christmas video messages from Santa (or Mrs. Claus). US market, English first, with the i18n plumbing ready for more languages.

## Flow

1. **Who:** name, kind (child / adult / family / team), age, details, "from".
2. **Santa:** 5 looks (`lib/config.ts` → `CHARACTERS`).
3. **Voice:** ElevenLabs voices via fal, with pre-generated samples.
4. **Message:** OpenAI writes 3 variants; pick, edit, or write your own (max 550 chars ≈ 40 s).
5. **Create:** free voice preview, then Stripe Checkout (1 / 3 / 6 video packs). Leftover credits are tied to the buyer's email.
6. **Result page `/v/[id]`:** polls the render, then plays, downloads and shares the video. Anyone with the link can watch.

Free tier, per visitor per day: 12 script generations and 4 voice previews (`FREE_LIMITS`). Buyers with credits get 5x.

## Stack

- Next.js 15 (App Router) + Tailwind 4
- MongoDB (projects, wallets, payments, usage limits)
- OpenAI (`OPENAI_MODEL`, default `gpt-5-mini`): scripts, plus `omni-moderation-latest` for user text
- fal.ai: `fal-ai/elevenlabs/tts/multilingual-v2` (voice) and `fal-ai/kling-video/ai-avatar/v2/standard` (talking video)
- Stripe Checkout (one-time payments, no subscription)

## Setup

```bash
cp .env.example .env.local   # fill in the keys
npm install
npm run assets               # generates public/characters/*.jpg and public/voices/*.mp3 via fal
npm run dev
```

Stripe webhook locally:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

The success page also confirms the payment itself (`/api/checkout/confirm`), so the app works without the webhook too. Both paths are idempotent through the `payments` collection.

Recommended Mongo indexes:

```js
db.usage.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
db.projects.createIndex({ anonId: 1 })
```

## Unit economics (check current fal prices)

| Item | Cost |
|---|---|
| Video, Kling AI Avatar v2 Standard, ~$0.056/s × 40 s | ~$2.25 |
| Voice, ~550 chars | ~$0.05–0.10 |
| Script (OpenAI mini) | <$0.01 |
| **Per video** | **~$2.40** |

Prices: 1 video $4.99, 3 for $12.99, 6 for $22.99. Stripe takes ~3% + $0.30.
To change the length cap, edit `MAX_SCRIPT_CHARS`. Cost scales with seconds.

## Adding a language

1. Add a `Dict` for it in `lib/i18n.ts`.
2. Add the code to `ENABLED_LANGS` in `lib/config.ts`.

The language switcher and the wizard's language picker appear automatically once there are 2+ languages. Scripts are written in the chosen language and the voice gets `language_code`.

## Before launch

- Run `npm run assets` and review the portraits.
- Check that every voice name in `VOICES` works on fal (the samples script fails loudly if one doesn't).
- fal output URLs are not permanent. For long-lived links, copy finished videos to your own storage (R2/S3) in `refreshRender`.
- Terms, privacy and refund pages. COPPA: the app asks for a first name and details from parents and stores no photos of children. Keep it that way.
