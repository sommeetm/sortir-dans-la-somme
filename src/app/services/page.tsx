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
    <div className="min-h-screen bg-[#F5F5F7] text-slate-900">
      {/* En-tête Bento lumineux */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 py-7 sm:py-9 space-y-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Agenda complet
            </Link>

            {activeCount !== null && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 text-xs font-extrabold text-amber-900">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                {activeCount}{" "}
                {activeCount > 1 ? "sorties actives" : "sortie active"} dans le 80
              </span>
            )}
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-extrabold tracking-wide mb-3">
              <LayoutGrid className="w-3.5 h-3.5 text-amber-400" /> Boîte à outils •
              Somme (80)
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-950">
              Les services Sortir en Somme
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
              Choisissez l&apos;outil adapté à votre envie du moment : proximité,
              météo, petit budget ou sélection du week-end.
            </p>
          </div>
        </div>
      </header>

      {/* Grille Bento et bloc contribution */}
      <main className="max-w-6xl mx-auto px-4 py-7 sm:py-9 space-y-6">
        <ServiceTilesGrid />

        <section className="rounded-3xl bg-gradient-to-r from-white via-white to-amber-50/70 border border-slate-200/80 backdrop-blur-md p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <h2 className="font-black text-base sm:text-lg text-slate-950 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-amber-500 shrink-0" />
              <span>Organisateur ou association dans la Somme ?</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Ajoutez gratuitement une manifestation locale pour l&apos;intégrer
              aux sélections et outils du département.
            </p>
          </div>

          <Link
            href="/proposer/"
            className="px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold text-center transition shrink-0 shadow-sm"
          >
            Proposer un événement
          </Link>
        </section>
      </main>
    </div>
  );
}
