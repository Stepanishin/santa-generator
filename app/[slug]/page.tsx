import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CharacterImage } from "@/components/CharacterImage";
import { JsonLd } from "@/components/JsonLd";
import { StickyCta } from "@/components/StickyCta";
import { Urgency } from "@/components/Urgency";
import { CHARACTERS, PRICE_CENTS } from "@/lib/config";
import { SEO_PAGES, getSeoPage } from "@/lib/seo-pages";
import { PRICE_USD, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return SEO_PAGES.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getSeoPage((await params).slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `/${page.slug}` },
    openGraph: { title: page.title, description: page.description, url: `/${page.slug}` },
  };
}

export default async function OccasionPage({ params }: Props) {
  const page = getSeoPage((await params).slug);
  if (!page) notFound();
  const character = CHARACTERS.find((c) => (page.kind === "child" ? c.id === "classic" : c.id === "fireside")) ?? CHARACTERS[0];
  const createHref = `/create?kind=${page.kind}&occasion=${page.occasion}`;
  const others = SEO_PAGES.filter((p) => p.slug !== page.slug);

  return (
    <main className="pb-20 md:pb-0">
      <StickyCta href={createHref} name={`sticky_${page.slug}`} />
      <Urgency />
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: page.title,
            description: page.description,
            brand: { "@type": "Brand", name: SITE_NAME },
            image: `${SITE_URL}${character.image}`,
            offers: {
              "@type": "Offer",
              price: (PRICE_CENTS / 100).toFixed(2),
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
              url: `${SITE_URL}/${page.slug}`,
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: page.faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
              { "@type": "ListItem", position: 2, name: page.h1, item: `${SITE_URL}/${page.slug}` },
            ],
          },
        ]}
      />

      <section className="snow-bg bg-pine text-cream">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1fr_320px]">
          <div>
            <h1 className="font-display text-4xl leading-tight font-semibold md:text-5xl">{page.h1}</h1>
            <p className="mt-5 max-w-2xl text-lg text-cream/80">{page.intro}</p>
            <Link href={createHref} data-track={`occasion_hero_${page.slug}`} className="mt-8 inline-block rounded-full bg-berry px-7 py-4 text-lg font-semibold hover:bg-berry-dark">
              Create this video · ${PRICE_USD}
            </Link>
            <p className="mt-3 text-sm text-cream/60">No sign-up. Delivered by email in minutes.</p>
          </div>
          <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-3xl border-4 border-gold/70">
            <CharacterImage character={character} className="aspect-[3/4] w-full" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="font-display text-3xl font-semibold text-pine">What&apos;s in the video</h2>
        <ul className="mt-6 space-y-3">
          {page.points.map((p) => (
            <li key={p} className="flex gap-3">
              <span className="text-berry" aria-hidden>
                ✓
              </span>
              {p}
            </li>
          ))}
        </ul>

        <h2 className="mt-12 font-display text-3xl font-semibold text-pine">Example of what Santa says</h2>
        <blockquote className="mt-4 rounded-2xl border border-line bg-snow p-6 text-lg italic text-ink/80">
          &ldquo;{page.sample}&rdquo;
        </blockquote>
        <p className="mt-2 text-sm text-ink/60">Every message is written for your child from the details you share. You can edit it before Santa records.</p>

        <h2 className="mt-12 font-display text-3xl font-semibold text-pine">Questions</h2>
        <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-snow">
          {page.faqs.map(([q, a]) => (
            <div key={q} className="p-5">
              <h3 className="font-medium">{q}</h3>
              <p className="mt-1 text-ink/70">{a}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link href={createHref} data-track={`occasion_bottom_${page.slug}`} className="btn-primary inline-block px-8 py-4 text-lg">
            Create your Santa video
          </Link>
        </div>

        <h2 className="mt-16 font-display text-2xl font-semibold text-pine">More Santa video ideas</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {others.map((p) => (
            <li key={p.slug}>
              <Link href={`/${p.slug}`} className="text-berry underline">
                {p.h1}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
