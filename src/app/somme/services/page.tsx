"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, PlusCircle } from "lucide-react";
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
    <div className="min-h-screen bg-sable text-ink">
      {/* En-tête lumineux */}
      <header className="bg-gradient-to-b from-[#FDE3BF] to-sable border-b border-line">
        <div className="max-w-6xl mx-auto px-4 py-7 sm:py-9 space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Link
              href="/"
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-control bg-surface hover:bg-primary-tint text-ink border border-line text-small font-display font-bold whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ArrowLeft className="w-4 h-4 text-primary shrink-0" aria-hidden /> Agenda complet
            </Link>

            {activeCount !== null && (
              <span className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-tint border border-line text-small font-display font-extrabold text-amber-ink">
                <Calendar className="w-4 h-4 text-agenda shrink-0" aria-hidden />
                {activeCount}{" "}
                {activeCount > 1 ? "sorties actives" : "sortie active"} dans le 80
              </span>
            )}
          </div>

          <div>
            <h1 className="font-display text-h1 sm:text-4xl font-extrabold tracking-tight text-primary leading-tight">
              Les services Sortir en Somme
            </h1>
            <p className="text-body text-ink-soft mt-1.5 max-w-2xl leading-relaxed">
              Choisissez l&apos;outil adapté à votre envie du moment : proximité,
              météo, petit budget ou sélection du week-end.
            </p>
          </div>
        </div>
      </header>

      {/* Grille des services et bloc contribution */}
      <main className="max-w-6xl mx-auto px-4 py-7 sm:py-9 space-y-6">
        <ServiceTilesGrid />

        <section className="rounded-card bg-surface border border-line p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
          <div className="space-y-1">
            <h2 className="font-display font-extrabold text-card text-primary flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-agenda shrink-0" aria-hidden />
              <span>Organisateur ou association dans la Somme ?</span>
            </h2>
            <p className="text-small sm:text-body text-ink-soft leading-relaxed">
              Ajoutez gratuitement une manifestation locale pour l&apos;intégrer
              aux sélections et outils du département.
            </p>
          </div>

          <Link
            href="/proposer/"
            className="min-h-12 px-5 py-2.5 rounded-control bg-amber hover:bg-amber/90 text-ink font-display text-small font-extrabold text-center inline-flex items-center justify-center transition shadow-card shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Proposer un événement
          </Link>
        </section>
      </main>
    </div>
  );
}
