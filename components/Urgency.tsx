import { daysUntilChristmas } from "@/lib/christmas";

/** Real countdown to Christmas (US Eastern), hidden after Dec 25. */
export function Urgency({ className = "" }: { className?: string }) {
  const days = daysUntilChristmas();
  if (days === null) return null;
  const text =
    days === 0
      ? "🎄 It's Christmas! Videos are ready in minutes."
      : `🎄 ${days} day${days === 1 ? "" : "s"} until Christmas · Order now and schedule it for Christmas morning`;
  return <div className={`bg-berry px-4 py-2 text-center text-sm font-medium text-cream ${className}`}>{text}</div>;
}
