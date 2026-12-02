"use client";

import Link from "next/link";
import {
  Calendar,
  ChevronRight,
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
      return <Sparkles className="w-5 h-5" />;
    case "compass":
      return <Compass className="w-5 h-5" />;
    case "umbrella":
      return <Umbrella className="w-5 h-5" />;
    case "dices":
      return <Dices className="w-5 h-5" />;
    case "calendar":
      return <Calendar className="w-5 h-5" />;
    case "plus":
      return <PlusCircle className="w-5 h-5" />;
  }
}

const TONE_CLASSES: Record<SommeServiceTile["tone"], string> = {
  amber: "bg-amber-100 text-amber-800 border-amber-200",
  sea: "bg-somme-sea/10 text-somme-sea border-somme-sea/20",
  lagoon: "bg-sky-100 text-sky-900 border-sky-200",
  emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
  slate: "bg-slate-100 text-slate-800 border-slate-200",
};

export function ServiceTilesGrid({
  tiles = SOMME_SERVICE_TILES,
}: {
  tiles?: SommeServiceTile[];
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
      {tiles.map((tile) => (
        <Link
          key={tile.id}
          href={tile.href}
          className="group bg-white rounded-2xl border border-somme-pebble hover:border-somme-sea p-4 sm:p-5 flex items-center gap-3.5 shadow-2xs hover:shadow-md transition active:scale-[0.99]"
        >
          <div
            className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
              TONE_CLASSES[tile.tone]
            }`}
          >
            <TileIcon icon={tile.icon} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-extrabold text-sm sm:text-base text-slate-900 group-hover:text-somme-sea transition leading-snug">
                {tile.title}
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF8F3] border border-somme-pebble text-slate-600">
                {tile.badge}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
              {tile.description}
            </p>
          </div>

          <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-somme-sea group-hover:translate-x-0.5 transition shrink-0" />
        </Link>
      ))}
    </div>
  );
}
