"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Calendar,
  MapPin,
  Search,
  Sparkles,
  Tag,
  Users,
  Filter,
  ArrowRight,
  Clock,
} from "lucide-react";
import { supabase, EventItem } from "@/lib/supabase";

// Chargement dynamique de la carte (Leaflet nécessite le navigateur)
const EventMap = dynamic(() => import("@/components/EventMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] rounded-2xl bg-white border border-somme-pebble flex items-center justify-center text-slate-400 text-sm">
      Chargement de la carte de la Somme...
    </div>
  ),
});

interface Category {
  id: number;
  slug: string;
  name: string;
}

const LONG_EVENT_THRESHOLD_DAYS = 30;

function parseLocalDate(dateStr: string): Date {
  const clean = String(dateStr).slice(0, 10);
  const [y, m, d] = clean.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function getDurationDays(startStr: string, endStr: string): number {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

function formatEventDateDisplay(startStr: string, endStr: string): {
  label: string;
  isLongTerm: boolean;
} {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  const diffDays = getDurationDays(startStr, endStr);

  const fmtFull = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const fmtWeekdayFull = new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const fmtDayMonth = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
  });

  if (diffDays === 0) {
    return { label: fmtWeekdayFull.format(start), isLongTerm: false };
  }

  if (diffDays > LONG_EVENT_THRESHOLD_DAYS) {
    return { label: `Jusqu'au ${fmtFull.format(end)}`, isLongTerm: true };
  }

  const sameMonthAndYear =
    start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth();

  if (sameMonthAndYear) {
    return {
      label: `Du ${start.getDate()} au ${fmtFull.format(end)}`,
      isLongTerm: false,
    };
  }

  const startPart =
    start.getFullYear() === end.getFullYear() ? fmtDayMonth.format(start) : fmtFull.format(start);

  return {
    label: `Du ${startPart} au ${fmtFull.format(end)}`,
    isLongTerm: false,
  };
}

export default function HomePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtres
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCommune, setSelectedCommune] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | "all">("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "tomorrow" | "weekend" | "week" | "month">("all");
  const [freeFilter, setFreeFilter] = useState<"all" | "free" | "paid">("all");
  const [familyOnly, setFamilyOnly] = useState(false);
  const [envFilter, setEnvFilter] = useState<"all" | "indoor" | "outdoor">("all");

  const basePath = process.env.NODE_ENV === "production" ? "/sortir-dans-la-somme" : "";

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const todayStr = new Date().toISOString().split("T")[0];

      const [catRes, evRes] = await Promise.all([
        supabase.from("categories").select("id, slug, name").order("display_order"),
        supabase
          .from("events")
          .select(`
            *,
            event_categories (
              categories ( id, slug, name )
            )
          `)
          .eq("status", "published")
          .gte("end_date", todayStr)
          .order("start_date", { ascending: true }),
      ]);

      if (catRes.data) setCategories(catRes.data);
      if (evRes.data) setEvents(evRes.data as EventItem[]);
      setLoading(false);
    }
    loadData();
  }, []);

  // Liste unique des communes présentes dans les événements publiés
  const availableCommunes = useMemo(() => {
    const set = new Set(events.map((e) => e.commune_name).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"));
  }, [events]);

  // Calcul des bornes temporelles
  const getWeekendBounds = () => {
    const now = new Date();
    const day = now.getDay(); // 0 = dim, 6 = sam
    const diffToSat = day === 0 ? -1 : 6 - day;
    const sat = new Date(now);
    sat.setDate(now.getDate() + diffToSat);
    const sun = new Date(sat);
    sun.setDate(sat.getDate() + 1);
    return {
      satStr: sat.toISOString().split("T")[0],
      sunStr: sun.toISOString().split("T")[0],
    };
  };

  // Filtrage + tri (événements courts/ponctuels d'abord, puis longue durée)
  const filteredEvents = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split("T")[0];
    const nextWeek = new Date(now);
    nextWeek.setDate(now.getDate() + 7);
    const nextWeekStr = nextWeek.toISOString().split("T")[0];
    const { satStr, sunStr } = getWeekendBounds();

    const matches = events.filter((ev) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchText =
          ev.title.toLowerCase().includes(q) ||
          ev.commune_name.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q);
        if (!matchText) return false;
      }

      if (selectedCommune && ev.commune_name !== selectedCommune) return false;

      if (selectedCategory !== "all") {
        const hasCat = ev.event_categories?.some(
          (ec) => ec.categories?.id === selectedCategory
        );
        if (!hasCat) return false;
      }

      if (dateFilter === "today" && !(ev.start_date <= todayStr && ev.end_date >= todayStr)) return false;
      if (dateFilter === "tomorrow" && !(ev.start_date <= tomorrowStr && ev.end_date >= tomorrowStr)) return false;
      if (dateFilter === "weekend" && !(ev.start_date <= sunStr && ev.end_date >= satStr)) return false;
      if (dateFilter === "week" && !(ev.start_date <= nextWeekStr && ev.end_date >= todayStr)) return false;
      if (dateFilter === "month") {
        const currentMonth = todayStr.slice(0, 7);
        if (!ev.start_date.startsWith(currentMonth) && !ev.end_date.startsWith(currentMonth)) return false;
      }

      if (freeFilter === "free" && ev.is_free !== true) return false;
      if (freeFilter === "paid" && ev.is_free !== false) return false;

      if (familyOnly && !ev.is_family_friendly) return false;

      if (envFilter === "indoor" && ev.location_environment !== "indoor" && ev.location_environment !== "both") return false;
      if (envFilter === "outdoor" && ev.location_environment !== "outdoor" && ev.location_environment !== "both") return false;

      return true;
    });

    return [...matches].sort((a, b) => {
      const aLong = getDurationDays(a.start_date, a.end_date) > LONG_EVENT_THRESHOLD_DAYS;
      const bLong = getDurationDays(b.start_date, b.end_date) > LONG_EVENT_THRESHOLD_DAYS;

      if (aLong !== bLong) return aLong ? 1 : -1;
      if (!aLong && !bLong) return a.start_date.localeCompare(b.start_date);
      return a.end_date.localeCompare(b.end_date);
    });
  }, [events, searchQuery, selectedCommune, selectedCategory, dateFilter, freeFilter, familyOnly, envFilter]);

  const featuredEvents = useMemo(
    () => events.filter((e) => e.is_featured).slice(0, 3),
    [events]
  );

  return (
    <div>
      {/* Bandeau principal */}
      <section className="bg-gradient-to-br from-somme-sea via-somme-lagoon to-somme-marsh text-white py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl">
            <span className="inline-block bg-white/15 backdrop-blur-sm text-sky-100 text-xs font-semibold px-3 py-1 rounded-full mb-3">
              Département de la Somme (80) • Hauts-de-France
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Que faire dans la Somme aujourd’hui et ce week-end ?
            </h1>
            <p className="text-sky-100 mt-3 text-base sm:text-lg">
              De la Baie de Somme au Santerre, d’Amiens au Vimeu : retrouvez les fêtes locales, réderies, marchés, concerts et sorties nature vérifiés.
            </p>
          </div>

          {/* Barre de recherche principale */}
          <div className="mt-7 bg-white rounded-2xl p-3 shadow-lg text-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Mot-clé (ex: réderie, concert, baie...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent w-full text-sm focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
              <MapPin className="w-4 h-4 text-somme-lagoon shrink-0" />
              <select
                value={selectedCommune}
                onChange={(e) => setSelectedCommune(e.target.value)}
                className="bg-transparent w-full text-sm focus:outline-none"
              >
                <option value="">Toutes les communes (80)</option>
                {availableCommunes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
              <Calendar className="w-4 h-4 text-somme-marsh shrink-0" />
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as any)}
                className="bg-transparent w-full text-sm focus:outline-none"
              >
                <option value="all">Toutes les dates</option>
                <option value="today">Aujourd’hui</option>
                <option value="tomorrow">Demain</option>
                <option value="weekend">Ce week-end</option>
                <option value="week">Cette semaine</option>
                <option value="month">Ce mois-ci</option>
              </select>
            </div>
          </div>

          {/* Raccourcis rapides */}
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            {[
              { id: "all", label: "Tout l'agenda" },
              { id: "today", label: "Aujourd'hui" },
              { id: "tomorrow", label: "Demain" },
              { id: "weekend", label: "Ce week-end" },
              { id: "week", label: "Cette semaine" },
              { id: "month", label: "Ce mois-ci" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setDateFilter(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-full font-medium transition ${
                  dateFilter === tab.id
                    ? "bg-white text-somme-sea shadow-sm"
                    : "bg-white/15 text-white hover:bg-white/25"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 mt-8 space-y-12">
        {/* Section À ne pas manquer (si des événements sont mis en avant) */}
        {featuredEvents.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-somme-amber" />
              <h2 className="text-xl font-bold text-slate-900">À ne pas manquer dans la Somme</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {featuredEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} featured />
              ))}
            </div>
          </section>
        )}

        {/* Barre de filtres avancés */}
        <section className="bg-white p-4 rounded-2xl border border-somme-pebble shadow-sm space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-somme-sea" /> Affiner votre recherche
            </span>
            {(selectedCategory !== "all" || freeFilter !== "all" || familyOnly || envFilter !== "all" || selectedCommune || searchQuery || dateFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCommune("");
                  setSelectedCategory("all");
                  setDateFilter("all");
                  setFreeFilter("all");
                  setFamilyOnly(false);
                  setEnvFilter("all");
                }}
                className="text-xs text-somme-lagoon hover:underline font-medium"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <select
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value === "all" ? "all" : Number(e.target.value))
              }
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              <option value="all">Toutes les catégories (13)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={freeFilter}
              onChange={(e) => setFreeFilter(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              <option value="all">Tarif : Tous</option>
              <option value="free">Gratuit uniquement</option>
              <option value="paid">Payant uniquement</option>
            </select>

            <select
              value={envFilter}
              onChange={(e) => setEnvFilter(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              <option value="all">Lieu : Intérieur & Extérieur</option>
              <option value="outdoor">En extérieur / Plein air</option>
              <option value="indoor">En intérieur / À l’abri</option>
            </select>

            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={familyOnly}
                onChange={(e) => setFamilyOnly(e.target.checked)}
                className="rounded text-somme-sea focus:ring-somme-sea"
              />
              <Users className="w-4 h-4 text-somme-marsh" />
              <span>Sorties en famille</span>
            </label>
          </div>
        </section>

        {/* Liste des résultats */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Prochains événements ({filteredEvents.length})
            </h2>
          </div>

          {loading ? (
            <div className="text-center py-16 text-slate-500">
              Chargement des événements de la Somme...
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="bg-white rounded-2xl border border-somme-pebble p-10 text-center">
              <p className="text-slate-700 font-medium">
                Aucun événement publié ne correspond à ces critères pour le moment.
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Essayez d’élargir vos filtres ou publiez vos premiers événements depuis l’espace administrateur.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>
          )}
        </section>

        {/* Carte interactive */}
        <section id="carte" className="scroll-mt-24">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text
