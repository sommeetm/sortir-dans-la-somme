"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { SOMME_SERVICE_TILES } from "@/lib/somme-tiles";

export function ServiceHubBar({
  hubHref = "/",
  hubLabel = "Tous les services",
}: {
  hubHref?: string;
  hubLabel?: string;
}) {
  const pathname = usePathname();

  return (
    <div className="flex items-center justify-between gap-3">
      <Link
        href={hubHref}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white transition shrink-0"
      >
        <LayoutGrid className="w-3.5 h-3.5 text-amber-300" />
        <span>{hubLabel}</span>
      </Link>

      <nav
        aria-label="Autres outils Somme"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
      >
        {SOMME_SERVICE_TILES.filter((t) => t.href !== pathname).map((tile) => (
          <Link
            key={tile.id}
            href={tile.href}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white/90 hover:text-white whitespace-nowrap transition shrink-0"
          >
            {tile.shortMobileLabel}
          </Link>
        ))}
      </nav>
    </div>
  );
}
