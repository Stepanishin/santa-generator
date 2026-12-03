import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-4xl font-semibold text-pine">{title}</h1>
      <p className="mt-2 text-sm text-ink/60">Effective {LEGAL.effectiveDate}</p>
      <div className="legal mt-8 space-y-4 leading-relaxed text-ink/85">{children}</div>
      <p className="mt-12 text-sm text-ink/60">
        See also: <Link href="/terms" className="underline">Terms</Link> ·{" "}
        <Link href="/privacy" className="underline">Privacy</Link> ·{" "}
        <Link href="/refunds" className="underline">Refunds</Link>
      </p>
    </main>
  );
}

export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="pt-4 font-display text-2xl font-semibold text-pine">{children}</h2>;
}
