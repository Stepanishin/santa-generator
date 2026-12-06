import Link from "next/link";
import { PRICE_CENTS } from "@/lib/config";

/** Always-visible buy button on phones (most of our traffic). */
export function StickyCta({ href = "/create", name = "sticky_create" }: { href?: string; name?: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 p-3 backdrop-blur md:hidden">
      <Link href={href} data-track={name} className="btn-primary block w-full py-3.5 text-center text-base">
        Create your Santa video · ${(PRICE_CENTS / 100).toFixed(2)}
      </Link>
    </div>
  );
}
