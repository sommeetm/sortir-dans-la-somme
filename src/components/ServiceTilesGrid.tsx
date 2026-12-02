"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  Compass,
  Dices,
  PlusCircle,
  Sparkles,
  Umbrella,
} from "lucide-react";
import { SOMME_SERVICE_TILES, SommeServiceTile, TileIconKey } from "@/lib/somme-tiles";

function TileIcon({ icon }: { icon: TileIconKey }) {
  switch (icon) {
    case "sparkles":
      return <Sparkles className="w-6 h-6" />;
    case "compass":
      return <Compass className="w-6 h-6" />;
    case "umbrella":
      return <Umbrella className="w-6 h-6" />;
    case "dices":
      return <Dices className="w-6 h-6" />;
    case "calendar":
      return <Calendar className="w-6 h-6" />;
    case "plus":
      return <PlusCircle className="w-6 h-6" />;
  }
}

const BENTO_STYLES: Record<
  SommeServiceTile["tone"],
  { card: string; iconBox: string; badge: string }
> = {
  amber: {
    card: "bg-gradient-to-br from-amber-50/95 via-white to-orange-50/75 border-amber-200/80 hover:border-amber-400",
    iconBox: "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-amber-500/25",
    badge: "bg-amber-950 text-amber-200",
  },
  sea: {
    card: "bg-gradient-to-br from-blue-50/95 via-white to-indigo-50/75 border-blue-200/80 hover:border-blue-400",
    iconBox: "bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25",
    badge: "bg-slate-900 text-blue-200",
  },
  lagoon: {
    card: "bg-gradient-to-br from-cyan-50/95 via-white to-sky-50/75 border-cyan-200/80 hover:border-cyan-400",
    iconBox: "bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-sm shadow-cyan-500/25",
    badge: "bg-cyan-950 text-cyan-200",
  },
  emerald: {
    card: "bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/75 border-emerald-200/80 hover:border-emerald-400",
    iconBox: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25",
    badge: "bg-emerald-950 text-emerald-200",
  },
  slate: {
    card: "bg-white/95 border-slate-200/90 hover:border-slate-400",
    iconBox: "bg-slate-900 text-white shadow-sm",
    badge: "bg-slate-100 text-slate-800 border border-slate-200",
  },
};

export function ServiceTilesGrid({
  tiles = SOMME_SERVICE_TILES,
}: {
  tiles?: SommeServiceTile[];
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-4 sm:gap-5">
      {tiles.map((tile, index) => {
        const spanClass = index < 2 ? "md:col-span-3" : "md:col-span-2";
        const style = BENTO_STYLES[tile.tone];

        return (
          <Link
            key={tile.id}
            href={tile.href}
            className={`group relative overflow-hidden rounded-3xl border backdrop-blur-md p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99] ${spanClass} ${style.card}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${style.iconBox}`}
              >
                <TileIcon icon={tile.icon} />
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${style.badge}`}
                >
                  {tile.badge}
                </span>
                <span className="w-8 h-8 rounded-full bg-white/90 border border-slate-200/80 flex items-center justify-center text-slate-600 group-hover:bg-slate-900 group-hover:text-white transition">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="font-black text-lg sm:text-xl text-slate-950 tracking-tight leading-snug">
                {tile.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                {tile.description}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
