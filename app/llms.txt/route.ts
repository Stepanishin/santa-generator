import { LEGAL } from "@/lib/legal";
import { SEO_PAGES } from "@/lib/seo-pages";
import { PRICE_USD, SITE_NAME, SITE_URL } from "@/lib/site";

/** llms.txt: a plain-text summary of the site for AI assistants (https://llmstxt.org). */
export function GET() {
  const body = `# ${SITE_NAME}

> ${SITE_NAME} (${SITE_URL}) creates personalized video messages from Santa Claus. Santa says the recipient's name, talks about their year, holds their photo and confirms they're on the Nice List, ending with a Nice List certificate. $${PRICE_USD} per video, one-time payment, no account or subscription. Videos are delivered by email in minutes.

## How it works
1. Enter the recipient's name, age, details about their year, and an optional photo.
2. Pick a Santa (Classic, Fireside, Snowy, Workshop) or Mrs. Claus, and a voice.
3. AI suggests three personalized scripts; pick one, edit it, or write your own. Listen to a free voice preview.
4. Pay $${PRICE_USD} with card, Apple Pay or Google Pay. The video arrives by email, ready to download and share.

## Who it's for
- Parents of kids aged roughly 2 to 10 (name, achievements, Nice List)
- Baby's first Christmas, new big brother or sister, kids who moved homes
- Adults, families and teams (funny or heartfelt tone)

## Key facts
- Price: $${PRICE_USD} USD per video, no subscription
- Delivery: usually 5 to 15 minutes, by email and link
- Format: vertical HD MP4, ~30 to 45 seconds, plays on any phone or TV
- Language: English (US)
- Free re-render if a video fails; see ${SITE_URL}/refunds
- Contact: ${LEGAL.contactEmail}

## Pages
- [Create a video](${SITE_URL}/create)
${SEO_PAGES.map((p) => `- [${p.title}](${SITE_URL}/${p.slug}): ${p.description}`).join("\n")}
- [Terms](${SITE_URL}/terms), [Privacy](${SITE_URL}/privacy), [Refunds](${SITE_URL}/refunds)
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
