import Link from "next/link";
import { CHARACTERS, PRICE_CENTS } from "@/lib/config";
import { getDict } from "@/lib/i18n";
import { getLang } from "@/lib/lang-server";
import { CharacterImage } from "@/components/CharacterImage";
import { HeroNameForm } from "@/components/HeroNameForm";
import { HeroVideo } from "@/components/HeroVideo";
import { StickyCta } from "@/components/StickyCta";
import { Urgency } from "@/components/Urgency";
import { JsonLd } from "@/components/JsonLd";
import { LEGAL } from "@/lib/legal";
import { SEO_PAGES } from "@/lib/seo-pages";
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" } };

function usd(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export default async function Home() {
  const t = getDict(await getLang());

  return (
    <main className="pb-20 md:pb-0">
      <StickyCta />
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: SITE_NAME,
            url: SITE_URL,
            logo: `${SITE_URL}/apple-icon.png`,
            email: LEGAL.contactEmail,
          },
          { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: "Personalized video message from Santa",
            description: DEFAULT_DESCRIPTION,
            brand: { "@type": "Brand", name: SITE_NAME },
            image: `${SITE_URL}/characters/classic.jpg`,
            offers: {
              "@type": "Offer",
              price: (PRICE_CENTS / 100).toFixed(2),
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
              url: `${SITE_URL}/create`,
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: t.faq.items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
          },
        ]}
      />
      <Urgency />
      <section className="snow-bg relative overflow-hidden bg-pine text-cream">
        <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-5 px-4 py-8 md:grid-cols-2 md:content-center md:py-24">
          <div className="md:col-start-1 md:row-start-1 md:self-end">
            <span className="hidden rounded-full bg-cream/10 px-3 py-1 text-sm text-gold md:inline-block">{t.hero.badge}</span>
            <h1 className="font-display text-3xl leading-tight font-semibold md:mt-4 md:text-6xl">{t.hero.title}</h1>
            <p className="mt-2 max-w-xl text-base text-cream/80 md:mt-5 md:text-lg">{t.hero.subtitle}</p>
          </div>
          <div className="relative mx-auto w-full max-w-[210px] md:col-start-2 md:row-span-2 md:row-start-1 md:max-w-sm">
            <HeroVideo label="Tap for sound" className="md:rounded-3xl" videoClassName="aspect-[4/5] md:aspect-[9/16]" />
            <div className="mt-2 text-center text-xs text-cream/70 md:mt-3 md:text-sm">A real example: Emma&apos;s video, with her photo and Nice List certificate</div>
          </div>
          <div className="md:col-start-1 md:row-start-2 md:self-start">
            <HeroNameForm />
            <p className="mt-3 text-sm text-cream/60">{t.hero.note}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl font-semibold text-pine">{t.how.title}</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.how.steps.map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-line bg-snow p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-berry font-semibold text-cream">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-ink/70">{body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {CHARACTERS.map((c) => (
            <figure key={c.id} className="overflow-hidden rounded-2xl border border-line bg-snow">
              <CharacterImage character={c} className="aspect-[3/4] w-full" />
              <figcaption className="px-3 py-2 text-center text-sm font-medium">{c.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="font-display text-3xl font-semibold text-pine">Santa videos for every occasion</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SEO_PAGES.map((p) => (
            <Link key={p.slug} href={`/${p.slug}`} data-track={`occasion_card_${p.slug}`} className="rounded-2xl border border-line bg-snow p-5 hover:border-berry">
              <h3 className="font-semibold">{p.h1}</h3>
              <p className="mt-2 line-clamp-3 text-sm text-ink/70">{p.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section id="pricing" className="bg-snow py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold text-pine">{t.pricing.title}</h2>
          <p className="mt-2 text-ink/70">{t.pricing.subtitle}</p>
          <div className="mt-8 max-w-md rounded-3xl border-2 border-berry bg-cream p-8 shadow-lg">
            <div className="font-display text-5xl font-semibold">{usd(PRICE_CENTS)}</div>
            <div className="mt-1 text-sm text-ink/60">{t.pricing.perVideo}</div>
            <ul className="mt-6 space-y-2">
              {t.pricing.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="text-berry" aria-hidden>
                    ✓
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/create"
            data-track="pricing_create"
            className="mt-8 inline-block rounded-full bg-berry px-6 py-3 font-semibold text-cream hover:bg-berry-dark"
          >
            {t.hero.cta}
          </Link>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="font-display text-3xl font-semibold text-pine">{t.faq.title}</h2>
        <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-snow">
          {t.faq.items.map(([q, a]) => (
            <details key={q} className="group p-5">
              <summary className="cursor-pointer list-none font-medium">{q}</summary>
              <p className="mt-2 text-ink/70">{a}</p>
            </details>
          ))}
        </div>
      </section>

    </main>
  );
}
