/** Date helpers in US Eastern time (our customers' clock). */
const TZ = "America/New_York";

function easternParts(d = new Date()) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
  const get = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

/** Whole days until Dec 25 (0 on Christmas Day), or null after Christmas. */
export function daysUntilChristmas(now = new Date()): number | null {
  const { y, m, d } = easternParts(now);
  const today = Date.UTC(y, m - 1, d);
  const xmas = Date.UTC(y, 11, 25);
  const days = Math.round((xmas - today) / 86400_000);
  return days >= 0 ? days : null;
}

export type DeliverOn = "now" | "dec24" | "dec25";

/** 7:00 AM Eastern on the chosen day (12:00 UTC in December), or null for "now". */
export function deliveryTime(deliverOn: DeliverOn, now = new Date()): Date | null {
  if (deliverOn === "now") return null;
  const { y } = easternParts(now);
  return new Date(Date.UTC(y, 11, deliverOn === "dec24" ? 24 : 25, 12, 0, 0));
}

/** Delivery options that are still in the future. */
export function availableDeliveries(now = new Date()): DeliverOn[] {
  const opts: DeliverOn[] = ["now"];
  for (const o of ["dec24", "dec25"] as const) if ((deliveryTime(o, now)?.getTime() ?? 0) > now.getTime() + 30 * 60_000) opts.push(o);
  return opts;
}
