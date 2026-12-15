"use client";

import { useRef, useState } from "react";
import { track } from "@/lib/track";

export const SAMPLE_VIDEO = "https://shortsgenerator.fra1.digitaloceanspaces.com/santa-video/public/sample-emma.mp4";
export const SAMPLE_POSTER = "https://shortsgenerator.fra1.digitaloceanspaces.com/santa-video/public/sample-emma.jpg";

/** Real example of the product: autoplays muted, tap to hear Santa. */
export function HeroVideo({ label, className = "", videoClassName = "aspect-[9/16]" }: { label: string; className?: string; videoClassName?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  function unmute() {
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    v.currentTime = 0;
    void v.play();
    setMuted(false);
    track("cta_click", { name: "hero_sound" });
  }

  return (
    <div className={`relative overflow-hidden rounded-3xl border-4 border-gold/70 shadow-2xl ${className}`}>
      <video
        ref={ref}
        src={SAMPLE_VIDEO}
        poster={SAMPLE_POSTER}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className={`${videoClassName} w-full bg-ink object-cover`}
        aria-label="Example: a personalized video message from Santa for Emma"
      />
      {muted && (
        <button
          type="button"
          onClick={unmute}
          className="absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-ink/75 px-5 py-2.5 text-sm font-semibold text-cream backdrop-blur"
        >
          🔊 {label}
        </button>
      )}
    </div>
  );
}
