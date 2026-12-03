"use client";

import Link from "next/link";
import { LEGAL } from "@/lib/legal";
import { useLang } from "./LangProvider";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="mt-16 border-t border-line py-8 text-center text-sm text-ink/60">
      <div className="mx-auto max-w-6xl space-y-3 px-4">
        <nav className="flex flex-wrap justify-center gap-4">
          <Link href="/terms" className="hover:text-ink">{t.legal.terms}</Link>
          <Link href="/privacy" className="hover:text-ink">{t.legal.privacy}</Link>
          <Link href="/refunds" className="hover:text-ink">{t.legal.refunds}</Link>
          <a href={`mailto:${LEGAL.contactEmail}`} className="hover:text-ink">{t.legal.contact}</a>
        </nav>
        <p>{t.footer}</p>
      </div>
    </footer>
  );
}
