"use client";

import Link from "next/link";
import { ENABLED_LANGS, LANG_NAMES, type Lang } from "@/lib/config";
import { useLang } from "./LangProvider";

export function Header() {
  const { lang, t, setLang } = useLang();
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-cream/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold text-pine">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-berry text-cream">
            ✦
          </span>
          <span className="hidden sm:inline">{t.brand}</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/#pricing" className="hidden rounded-full px-3 py-2 text-ink/70 hover:text-ink md:inline">
            {t.nav.pricing}
          </Link>
          <Link href="/#faq" className="hidden rounded-full px-3 py-2 text-ink/70 hover:text-ink md:inline">
            {t.nav.faq}
          </Link>
          {ENABLED_LANGS.length > 1 && (
            <>
              <label className="sr-only" htmlFor="lang">
                Language
              </label>
              <select
            id="lang"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            className="rounded-full border border-line bg-white px-3 py-2 text-ink"
          >
            {ENABLED_LANGS.map((l) => (
              <option key={l} value={l}>
                {LANG_NAMES[l]}
              </option>
            ))}
              </select>
            </>
          )}
          <Link
            href="/create"
            data-track="header_create"
            className="rounded-full bg-berry px-4 py-2 font-medium text-cream shadow-sm hover:bg-berry-dark"
          >
            {t.nav.create}
          </Link>
        </nav>
      </div>
    </header>
  );
}
