"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, LayoutGrid, PlusCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ServiceTilesGrid } from "@/components/ServiceTilesGrid";

function getLocalIsoDate(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function ServicesHubPage() {
  const [activeCount, setActiveCount] = useState<number | null>(null);

  useEffect(() => {
    async function loadActiveEventsCount() {
      const today = getLocalIsoDate();
      const { count, error } = await supabase
        .from("events")
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .or(`end_date.gte.${today},and(end_date.is.null,start_date.gte.${today})`);

      if (!error && typeof count === "number") {
        setActiveCount(count);
      }
    }

    loadActiveEventsCount();
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF8F3]">
      {/* En-tête du Hub */}
      <div className="bg-somme-sea text-white">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Agenda complet
            </Link>

            {activeCount !== null && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold text-white/90">
                <Calendar className="w-3.5 h-3.5 text-amber-300" />
                {activeCount} {activeCount > 1 ? "sorties actives" : "sortie active"} dans le 80
              </span>
            )}
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold mb-3">
              <LayoutGrid className="w-3.5 h-3.5" /> Boîte à outils locale • Somme (80)
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Les services Sortir en Somme
            </h1>
            <p className="text-sm sm:text-base text-white/85 mt-1.5 max-w-2xl">
              Choisissez l&apos;outil adapté à votre envie du moment : proximité, météo, petit budget ou sélection du week-end.
            </p>
          </div>
        </div>
      </div>

      {/* Grille de tuiles mobile-first */}
      <main className="max-w-6xl mx-auto px-4 py-7 sm:py-9 space-y-8">
        <ServiceTilesGrid />

        {/* Bloc contribution locale */}
        <section className="bg-white rounded-2xl border border-somme-pebble p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-extrabold text-base text-somme-sea flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Organisateur ou association dans la Somme ?</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Ajoutez gratuitement une manifestation locale pour l&apos;intégrer aux sélections et outils du département.
            </p>
          </div>

          <Link
            href="/"
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold text-center transition shrink-0"
          >
            Proposer un événement
          </Link>
        </section>
      </main>
    </div>
  );
}
