"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { track } from "@/lib/track";

/** First-screen form: type the kid's name, land in the wizard with it filled in. */
export function HeroNameForm() {
  const [name, setName] = useState("");
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim().slice(0, 40);
    track("cta_click", { name: "hero_name_submit", filled: Boolean(n) });
    router.push(n ? `/create?name=${encodeURIComponent(n)}` : "/create");
  }

  return (
    <form onSubmit={submit} className="mt-2 flex max-w-md md:mt-4 flex-col gap-3 sm:flex-row">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={40}
        placeholder="Your kid's name"
        aria-label="Your kid's name"
        autoComplete="off"
        className="w-full rounded-full border-2 border-cream/30 bg-cream px-5 py-4 text-lg text-ink placeholder:text-ink/40 focus:border-gold focus:outline-none"
      />
      <button type="submit" className="shrink-0 rounded-full bg-berry px-6 py-4 text-lg font-semibold text-cream shadow-lg hover:bg-berry-dark">
        Make Santa&apos;s video →
      </button>
    </form>
  );
}
