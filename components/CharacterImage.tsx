"use client";

import { useState } from "react";
import type { Character } from "@/lib/config";

/** Shows the character portrait, or a festive placeholder until assets are generated. */
export function CharacterImage({ character, className = "" }: { character: Character; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <div
        className={`grid place-items-center bg-gradient-to-b from-berry to-pine text-center text-cream ${className}`}
      >
        <div className="px-3">
          <div className="text-5xl" aria-hidden>
            {character.persona === "mrs-claus" ? "🤶" : "🎅"}
          </div>
          <div className="mt-2 font-display text-lg">{character.name}</div>
        </div>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static asset with an onError fallback
    <img
      src={character.image}
      alt={character.name}
      onError={() => setBroken(true)}
      className={`object-cover ${className}`}
    />
  );
}
