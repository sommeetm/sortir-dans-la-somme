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
  Info,
  ArrowRight,
  Clock,
} from "lucide-react";
import { supabase, EventItem } from "@/lib/supabase";

const EventMap = dynamic(() => import("@/components/EventMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] rounded-2xl bg-white border border-somme-pebble flex items-center justify-center text-slate-400 text-sm">
      Chargement de la carte de la Somme...
    </div>
  ),
});

interface Category {
  id: number | string;
  slug: string;
  name: string;
}

type DateFilterType = "all" | "today" | "tomorrow" | "weekend" | "week" | "month";
type TariffDisplayKind = "price" | "info" | "none";

interface TariffBadgeData {
  kind: TariffDisplayKind;
  text: string;
}

const LONG_EVENT_THRESHOLD_DAYS = 30;
const INITIAL_VISIBLE_COUNT = 24;
const LOAD_MORE_STEP = 24;

function parseLocalDate(dateStr: string): Date {
  const clean = String(dateStr || "").slice(0, 10);
  const [y, m, d] = clean.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function getDurationDays(startStr: string, endStr: string): number {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

function formatEventDateDisplay(
  startStr: string,
  endStr: string
): {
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

function cleanTariffText(raw: string): string {
  return raw
    .replace(/^\s*fr\b[:\s-]*/i, "")
    .replace(/\s+/g, " ")
    .replace(/\s*\|\s*/g, " • ")
    .trim();
}

function extractMinEuroAmount(text: string): string | null {
  const regex = /(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur|euros?)\b/gi;
  let minVal: number | null = null;
  let minRaw: string | null = null;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const num = Number.parseFloat(match[1].replace(",", "."));
    if (Number.isFinite(num) && num >= 0 && num < 10000) {
      if (minVal === null || num < minVal) {
        minVal = num;
        minRaw = match[1].replace(".", ",");
      }
    }
  }

  return minRaw;
}

function isShortCleanPrice(text: string): boolean {
  if (!text || text.length > 36) return false;
  if (
    /,|enfants|etudiants|eleves|beneficiaires|demandeurs|personnes|groupes|conventionnee|reduit|special|billetterie|en savoir plus|plans des salles|visitez le|production exclusive|venir a/i.test(
      text
    )
  ) {
    return false;
  }

  return /(\d+(?:[.,]\d{1,2})?\s*(?:€|eur)|\bgratuit\b|\bentree libre\b|\bentrée libre\b)/i.test(
    text
  );
}

function resolveTariffDisplay(event: EventItem): TariffBadgeData {
  const extEvent = event as EventItem & {
    price_info?: string | null;
    price_min?: number | null;
  };

  const raw =
    (typeof extEvent.price_info === "string" && extEvent.price_info.trim()) ||
    (typeof event.price_details === "string" && event.price_details.trim()) ||
    "";

  const cleaned = cleanTariffText(raw);

  if (cleaned && isShortCleanPrice(cleaned)) {
    return { kind: "price", text: cleaned };
  }

  if (event.is_free === true) {
    return { kind: "price", text: "Entrée libre" };
  }

  if (
    typeof extEvent.price_min === "number" &&
    Number.isFinite(extEvent.price_min) &&
    extEvent.price_min > 0
  ) {
    return { kind: "price", text: `À partir de ${extEvent.price_min} €` };
  }

  if (cleaned) {
    const isWebMenuNoise =
      /billetterie agendas|plans des salles|visitez le|production exclusive|en savoir plus|venir a/i.test(
        cleaned
      );

    if (isWebMenuNoise) {
      return { kind: "info", text: "Voir billetterie / infos" };
    }

    const minAmount = extractMinEuroAmount(cleaned);
    if (minAmount) {
      return { kind: "info", text: `Tarifs dès ${minAmount} € (conditions)` };
    }

    const shortInfo =
      cleaned.length > 44 ? `${cleaned.slice(0, 41).trimEnd()}…` : cleaned;
    return { kind: "info", text: shortInfo };
  }

  return { kind: "none", text: "Tarif non précisé" };
}

function normalizeText(value: string): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getLinkedCategory(
  ec: unknown
): { id?: number | string; slug?: string; name?: string } | undefined {
  if (!ec || typeof ec !== "object") return undefined;
  const rel = (
    ec as {
      categories?:
        | { id?: number | string; slug?: string; name?: string }
        | Array<{ id?: number | string; slug?: string; name?: string }>;
    }
  ).categories;
  if (Array.isArray(rel)) return rel[0];
  return rel;
}

const CATEGORY_KEYWORDS: Array<{ matchKey: string; label: string; keywords: string[] }> = [
  {
    matchKey: "marche",
    label: "Marchés & Noël",
    keywords: ["marche", "noel"],
  },
  {
    matchKey: "brocante",
    label: "Brocantes & Réderies",
    keywords: ["brocante", "rederie", "vide-grenier", "vide grenier", "bourse", "puces"],
  },
  {
    matchKey: "festival",
    label: "Festivals & Fêtes",
    keywords: ["festival", "fete", "carnaval", "kermesse", "patronale", "corso"],
  },
  {
    matchKey: "concert",
    label: "Concerts & Spectacles",
    keywords: [
      "concert",
      "spectacle",
      "theatre",
      "musique",
      "danse",
      "cirque",
      "humour",
      "one man",
      "chorale",
      "opera",
      "dj",
      "recital",
    ],
  },
  {
    matchKey: "exposition",
    label: "Expositions & Culture",
    keywords: [
      "exposition",
      "expo",
      "culturel",
      "culturelle",
      "galerie",
      "art",
      "vernissage",
      "cinema",
      "projection",
      "conference",
      "atelier culturel",
      "salon du livre",
    ],
  },
  {
    matchKey: "patrimoine",
    label: "Patrimoine & Visites",
    keywords: [
      "patrimoine",
      "visite",
      "monument",
      "musee",
      "chateau",
      "abbaye",
      "cathedrale",
      "histoire",
      "archive",
      "eglise",
      "beffroi",
    ],
  },
  {
    matchKey: "nature",
    label: "Nature & Balades",
    keywords: [
      "nature",
      "randonnee",
      "plein air",
      "balade",
      "baie",
      "marais",
      "foret",
      "littoral",
      "oiseau",
      "faune",
      "flore",
      "jardin",
      "botanique",
    ],
  },
  {
    matchKey: "familial",
    label: "Jeune public & Famille",
    keywords: [
      "familial",
      "famille",
      "enfant",
      "jeunesse",
      "ludique",
      "conte",
      "atelier enfant",
      "pere noel",
      "chasse aux oeufs",
    ],
  },
  {
    matchKey: "sport",
    label: "Sport & Courses",
    keywords: [
      "sport",
      "sportif",
      "course",
      "trail",
      "marathon",
      "tournoi",
      "match",
      "velo",
      "vtt",
      "natation",
      "football",
      "rugby",
      "basket",
      "judo",
      "randonnee pedestre",
    ],
  },
  {
    matchKey: "gastronomie",
    label: "Gastronomie & Terroir",
    keywords: [
      "gastronomie",
      "terroir",
      "degustation",
      "culinaire",
      "chef",
      "saveur",
      "producteur",
      "biere",
      "cidre",
      "vin",
      "repas",
      "gourmand",
    ],
  },
  {
    matchKey: "salon",
    label: "Salons & Rencontres",
    keywords: [
      "salon",
      "professionnel",
      "forum",
      "colloque",
      "seminaire",
      "emploi",
      "entrepreneuriat",
      "congres",
      "formation",
    ],
  },
  {
    matchKey: "associatif",
    label: "Vie associative",
    keywords: [
      "associatif",
      "associative",
      "association",
      "loto",
      "bingo",
      "telethon",
      "benevol",
      "assemblee",
      "solidaire",
    ],
  },
];

function detectCategoryKeyFromText(text: string): string | null {
  const norm = normalizeText(text);
  for (const group of CATEGORY_KEYWORDS) {
    if (group.keywords.some((kw) => norm.includes(normalizeText(kw)))) {
      return group.matchKey;
    }
  }
  return null;
}

function matchesCategoryFallback(ev: EventItem, category?: Category): boolean {
  if (!category) return false;

  const catNorm = normalizeText(`${category.slug || ""} ${category.name || ""}`);
  const eventText = `${ev.title || ""} ${ev.description || ""}`;
  const eventDetectedKey = detectCategoryKeyFromText(eventText);

  const isAutres =
    catNorm.includes("autre") || catNorm.includes("other") || catNorm.includes("divers");

  if (isAutres) {
    if (ev.event_categories && ev.event_categories.length > 0) {
      return false;
    }
    return eventDetectedKey === null;
  }

  for (const group of CATEGORY_KEYWORDS) {
    if (
      catNorm.includes(normalizeText(group.matchKey)) ||
      catNorm.includes(normalizeText(group.label))
    ) {
      return group.keywords.some((kw) => normalizeText(eventText).includes(normalizeText(kw)));
    }
  }

  const words = catNorm
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !["et", "les", "des", "pour", "avec", "dans"].includes(w));

  if (words.length > 0) {
    const normHay = normalizeText(eventText);
    return words.some((w) => normHay.includes(w));
  }

  return false;
}

export default function HomePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCommune, setSelectedCommune] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<DateFilterType>("all");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);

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

      if (catRes.data) setDbCategories(catRes.data);
      if (evRes.data) setEvents(evRes.data as EventItem[]);
      setLoading(false);
    }

    loadData();
  }, []);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [searchQuery, selectedCommune, selectedCategory, dateFilter]);

  const availableCategories = useMemo<Category[]>(() => {
    const byKey = new Map<string, Category>();

    for (const c of dbCategories) {
      if (!c?.name) continue;
      const key = String(c.id ?? c.slug ?? normalizeText(c.name));
      byKey.set(key, {
        id: key,
        slug: c.slug || normalizeText(c.name).replace(/[^a-z0-9]+/g, "-"),
        name: c.name.trim(),
      });
    }

    for (const ev of events) {
      for (const ec of ev.event_categories || []) {
        const linked = getLinkedCategory(ec);
        if (linked?.name) {
          const key = String(linked.id ?? linked.slug ?? normalizeText(linked.name));
          if (!byKey.has(key)) {
            byKey.set(key, {
              id: key,
              slug: linked.slug || normalizeText(linked.name).replace(/[^a-z0-9]+/g, "-"),
              name: linked.name.trim(),
            });
          }
        }
      }

      const detectedKey = detectCategoryKeyFromText(`${ev.title || ""} ${ev.description || ""}`);
      if (detectedKey) {
        const preset = CATEGORY_KEYWORDS.find((g) => g.matchKey === detectedKey);
        if (preset) {
          const alreadyExists = Array.from(byKey.values()).some((existing) =>
            normalizeText(`${existing.slug} ${existing.name}`).includes(preset.matchKey)
          );
          if (!alreadyExists) {
            byKey.set(preset.matchKey, {
              id: preset.matchKey,
              slug: preset.matchKey,
              name: preset.label,
            });
          }
        }
      }
    }

    return Array.from(byKey.values()).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }, [dbCategories, events]);

  const availableCommunes = useMemo(() => {
    const communeSet = new Set(events.map((e) => e.commune_name).filter(Boolean));
    return Array.from(communeSet).sort((a, b) => a.localeCompare(b, "fr"));
  }, [events]);

  const getWeekendBounds = () => {
    const now = new Date();
    const day = now.getDay();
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

    const activeCategoryObj =
      selectedCategory !== "all"
        ? availableCategories.find((c) => String(c.id) === selectedCategory)
        : undefined;

    const matches = events.filter((ev) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchText =
          ev.title.toLowerCase().includes(q) ||
          ev.commune_name.toLowerCase().includes(q) ||
          (ev.description || "").toLowerCase().includes(q);
        if (!matchText) return false;
      }

      if (selectedCommune && ev.commune_name !== selectedCommune) return false;

      if (selectedCategory !== "all") {
        const hasCat = ev.event_categories?.some((ec) => {
          const linked = getLinkedCategory(ec);
          if (!linked) return false;
          const linkedKey = String(linked.id ?? linked.slug ?? normalizeText(linked.name || ""));
          return (
            linkedKey === selectedCategory ||
            (activeCategoryObj &&
              normalizeText(linked.name || "") === normalizeText(activeCategoryObj.name))
          );
        });
        if (!hasCat && !matchesCategoryFallback(ev, activeCategoryObj)) {
          return false;
        }
      }

      if (dateFilter === "today" && !(ev.start_date <= todayStr && ev.end_date >= todayStr)) {
        return false;
      }
      if (dateFilter === "tomorrow" && !(ev.start_date <= tomorrowStr && ev.end_date >= tomorrowStr)) {
        return false;
      }
      if (dateFilter === "weekend" && !(ev.start_date <= sunStr && ev.end_date >= satStr)) {
        return false;
      }
      if (dateFilter === "week" && !(ev.start_date <= nextWeekStr && ev.end_date >= todayStr)) {
        return false;
      }
      if (dateFilter === "month") {
        const currentMonth = todayStr.slice(0, 7);
        if (!ev.start_date.startsWith(currentMonth) && !ev.end_date.startsWith(currentMonth)) {
          return false;
        }
      }

      return true;
    });

    return [...matches].sort((a, b) => {
      const aLong = getDurationDays(a.start_date, a.end_date) > LONG_EVENT_THRESHOLD_DAYS;
      const bLong = getDurationDays(b.start_date, b.end_date) > LONG_EVENT_THRESHOLD_DAYS;

      if (aLong !== bLong) return aLong ? 1 : -1;
      if (!aLong && !bLong) return a.start_date.localeCompare(b.start_date);
      return a.end_date.localeCompare(b.end_date);
    });
  }, [
    events,
    searchQuery,
    selectedCommune,
    selectedCategory,
    availableCategories,
    dateFilter,
  ]);

  const visibleEvents = useMemo(
    () => filteredEvents.slice(0, visibleCount),
    [filteredEvents, visibleCount]
  );

  const featuredEvents = useMemo(
    () => events.filter((e) => e.is_featured).slice(0, 3),
    [events]
  );

  const hasActiveFilters =
    selectedCategory !== "all" ||
    Boolean(selectedCommune) ||
    Boolean(searchQuery) ||
    dateFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCommune("");
    setSelectedCategory("all");
    setDateFilter("all");
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  };

  return (
    <div>
      <section className="bg-gradient-to-br from-somme-sea via-somme-lagoon to-somme-marsh text-white py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl">
            <span className="inline-block bg-white/15 backdrop-blur-sm text-sky-100 text-xs font-semibold px-3 py-1 rounded-full mb-3">
              Département de la Somme (80) • Hauts-de-France
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              L’agenda des sorties et événements dans la Somme
            </h1>
            <p className="text-sky-100 mt-3 text-base sm:text-lg">
              Parcourez l’agenda complet des réderies, marchés, festivals, concerts, expositions et sorties nature du département.
            </p>
          </div>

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
                onChange={(e) => setDateFilter(e.target.value as DateFilterType)}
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
                type="button"
                onClick={() => setDateFilter(tab.id as DateFilterType)}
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

        <section
          aria-label="Filtrer par type d'événement"
          className="bg-white p-5 sm:p-6 rounded-2xl border border-somme-pebble shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Type d&apos;événement
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-somme-lagoon hover:underline font-medium"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              aria-pressed={selectedCategory === "all"}
              className={`w-full px-4 py-3 rounded-xl text-sm font-bold text-center transition cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-somme-sea text-white shadow-sm"
                  : "bg-[#D8DEE9]/75 text-slate-900 hover:bg-[#D8DEE9]"
              }`}
            >
              Tous
            </button>

            {availableCategories.map((cat) => {
              const catKey = String(cat.id);
              const isSelected = selectedCategory === catKey;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => setSelectedCategory(isSelected ? "all" : catKey)}
                  aria-pressed={isSelected}
                  className={`w-full px-4 py-3 rounded-xl text-sm font-bold text-center transition cursor-pointer ${
                    isSelected
                      ? "bg-somme-sea text-white shadow-sm"
                      : "bg-[#D8DEE9]/75 text-slate-900 hover:bg-[#D8DEE9]"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Prochains événements ({filteredEvents.length})
            </h2>
            {filteredEvents.length > 0 && (
              <span className="text-xs text-slate-500">
                {visibleEvents.length} affichés sur {filteredEvents.length}
              </span>
            )}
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
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleEvents.map((ev) => (
                  <EventCard key={ev.id} event={ev} />
                ))}
              </div>

              {filteredEvents.length > visibleCount && (
                <div className="mt-8 flex flex-col items-center gap-3">
                  <p className="text-xs text-slate-500">
                    Affichage de {visibleEvents.length} sur {filteredEvents.length} événements
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                      className="px-5 py-2.5 rounded-xl bg-somme-sea text-white text-sm font-semibold hover:bg-somme-lagoon transition shadow-sm"
                    >
                      Afficher plus d’événements ({filteredEvents.length - visibleCount} restants)
                    </button>

                    <button
                      type="button"
                      onClick={() => setVisibleCount(filteredEvents.length)}
                      className="px-4 py-2.5 rounded-xl bg-white border border-somme-pebble text-slate-700 text-xs font-medium hover:bg-slate-50 transition"
                    >
                      Tout afficher
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <section id="carte" className="scroll-mt-24">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-somme-sea" /> Carte interactive des sorties dans la Somme
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Cliquez sur un marqueur pour découvrir l’événement et accéder à sa fiche complète.
            </p>
          </div>
          <EventMap events={filteredEvents} basePath={basePath} />
        </section>
      </div>
    </div>
  );
}

function EventCard({ event, featured = false }: { event: EventItem; featured?: boolean }) {
  const dateDisplay = formatEventDateDisplay(event.start_date, event.end_date);
  const mainCategory = event.event_categories?.[0]?.categories?.name;
  const tariff = resolveTariffDisplay(event);

  return (
    <article
      className={`bg-white rounded-2xl overflow-hidden border transition hover:shadow-md flex flex-col ${
        featured ? "border-amber-300 ring-1 ring-amber-200" : "border-somme-pebble"
      }`}
    >
      <div className="relative h-44 bg-gradient-to-br from-somme-sea/15 to-somme-marsh/15 flex items-center justify-center overflow-hidden">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center p-4">
            <Calendar className="w-8 h-8 text-somme-lagoon mx-auto opacity-60" />
            <span className="text-xs text-somme-sea font-medium mt-1 block">
              {event.commune_name}
            </span>
          </div>
        )}

        {mainCategory && (
          <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-somme-sea text-xs font-semibold px-2.5 py-1 rounded-lg shadow-sm">
            {mainCategory}
          </span>
        )}

        {event.is_free === true && (
          <span className="absolute top-3 right-3 bg-somme-marsh text-white text-xs font-semibold px-2.5 py-1 rounded-lg shadow-sm">
            Gratuit
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-somme-lagoon uppercase tracking-wide">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{event.commune_name}</span>
          </div>
          {dateDisplay.isLongTerm && (
            <span className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
              Longue durée
            </span>
          )}
        </div>

        <h3 className="font-bold text-lg text-slate-900 mt-1.5 line-clamp-2">
          {event.title}
        </h3>

        <div className="mt-2.5 space-y-1 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-medium text-slate-800">
            <Calendar className="w-3.5 h-3.5 text-somme-sea shrink-0" />
            <span>{dateDisplay.label}</span>
          </div>
          {event.start_time && (
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>À partir de {event.start_time.slice(0, 5)}</span>
            </div>
          )}
        </div>

        <p className="text-sm text-slate-600 mt-3 line-clamp-2 flex-1">
          {event.description || ""}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <span
            className={`text-xs flex items-center gap-1.5 min-w-0 flex-1 ${
              tariff.kind === "price"
                ? "text-slate-700 font-medium"
                : tariff.kind === "info"
                  ? "text-slate-500"
                  : "text-slate-400"
            }`}
            title={tariff.text}
          >
            {tariff.kind === "price" ? (
              <Tag className="w-3.5 h-3.5 text-somme-sea shrink-0" />
            ) : (
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
            <span className="truncate">{tariff.text}</span>
          </span>

          <Link
            href={`/evenement?slug=${encodeURIComponent(event.slug)}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-somme-sea hover:text-somme-lagoon transition shrink-0"
          >
            Détails <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
