"use client";

import type { ClientEvent } from "./events";

const UTM_KEY = "sv_utm";

/** Remembers the first UTM tags a visitor arrived with, so later events keep the source. */
function utm(): Record<string, string> | undefined {
  try {
    const p = new URLSearchParams(window.location.search);
    const fresh: Record<string, string> = {};
    for (const k of ["source", "medium", "campaign", "content"]) {
      const v = p.get(`utm_${k}`);
      if (v) fresh[k] = v;
    }
    if (Object.keys(fresh).length) {
      localStorage.setItem(UTM_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const saved = localStorage.getItem(UTM_KEY);
    return saved ? JSON.parse(saved) : undefined;
  } catch {
    return undefined;
  }
}

export function track(type: ClientEvent, props?: Record<string, string | number | boolean>): void {
  try {
    const body = JSON.stringify({
      type,
      path: window.location.pathname,
      referrer: document.referrer && !document.referrer.includes(window.location.host) ? document.referrer : undefined,
      utm: utm(),
      props,
    });
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
    }
  } catch {
    // ignore
  }
}
