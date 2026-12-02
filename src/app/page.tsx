"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Plus,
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

function getLocalIsoDate(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getEffectiveEndDate(ev: Pick<EventItem, "start_date" | "end_date">): string {
  return ev.end_date || ev.start_date;
}

function parseLocalDate(dateStr: string): Date {
  const clean = String(dateStr || "").slice(0, 10);
  const [y, m, d] = clean.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function getDurationDays(startStr: string, endStr?: string | null): number {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr || startStr);
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

function formatEventDateDisplay(
  startStr: string,
  endStr?: string | null
): {
  label: string;
  isLongTerm: boolean;
  isRange: boolean;
  badgeTop?: string;
  badgeMain: string;
  badgeBottom?: string;
  weekdayShort?: string;
} {
  const effectiveEnd = endStr || startStr;
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(effectiveEnd);
  const diffDays = getDurationDays(startStr, effectiveEnd);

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

  const getShortMonth = (d: Date) =>
    d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "").toUpperCase();

  const getShortWeekday = (d: Date) =>
    d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "").toUpperCase();

  const startDay = String(start.getDate());
  const startMonth = getShortMonth(start);
  const startWeekday = getShortWeekday(start);

  const endDay = String(end.getDate());
  const endMonth = getShortMonth(end);

  if (diffDays === 0) {
    return {
      label: fmtWeekdayFull.format(start),
      isLongTerm: false,
      isRange: false,
      badgeMain: startDay,
      badgeBottom: startMonth,
      weekdayShort: startWeekday,
    };
  }

  if (diffDays > LONG_EVENT_THRESHOLD_DAYS) {
    return {
      label: `Jusqu'au ${fmtFull.format(end)}`,
      isLongTerm: true,
      isRange: true,
      badgeTop: "JUSQU'",
      badgeMain: `AU ${endDay}`,
      badgeBottom: endMonth,
    };
  }

  const sameMonthAndYear =
    start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth();

  if (sameMonthAndYear) {
    return {
      label: `Du ${start.getDate()} au ${fmtFull.format(end)}`,
      isLongTerm: false,
      isRange: true,
      badgeTop: `DU ${startDay}`,
      badgeMain: `AU ${endDay}`,
      badgeBottom: endMonth,
    };
  }

  const startPart =
    start.getFullYear() === end.getFullYear() ? fmtDayMonth.format(start) : fmtFull.format(start);

  return {
    label: `Du ${startPart} au ${fmtFull.format(end)}`,
    isLongTerm: false,
    isRange: true,
    badgeTop: `${startDay} ${startMonth}`,
    badgeMain: "AU",
    badgeBottom: `${endDay} ${endMonth}`,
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
    .toLowerCase()
    .trim();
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

// Règles ciblées (uniquement sur le titre + début de description) quand event_categories est vide
const STRICT_CATEGORY_RULES: Array<{
  matchAny: string[];
  titleOrLeadRegex: RegExp;
  excludeRegex?: RegExp;
}> = [
  {
    matchAny: ["sport", "sportif"],
    titleOrLeadRegex:
      /\b(trail|marathon|semi-marathon|course a pied|tournoi|match|championnat|competition sportive|judo|karate|tennis|football|rugby|basket|cyclisme|vtt|natation|athlé|athletisme|randonnee pedestre|marche nordique)\b/i,
    excludeRegex: /\b(noel|feeries|theatre|concert|exposition|musee|chateau)\b/i,
  },
  {
    matchAny: ["concert", "spectacle"],
    titleOrLeadRegex:
      /\b(concert|spectacle|theatre|one man|humour|danse|cirque|chorale|opera|recital|musique)\b/i,
  },
  {
    matchAny: ["exposition", "culturel"],
    titleOrLeadRegex:
      /\b(exposition|expo|galerie|vernissage|conference|projection|cinema|salon du livre)\b/i,
  },
  {
    matchAny: ["festival", "fete"],
    titleOrLeadRegex:
      /\b(festival|fete patronale|fete locale|carnaval|kermesse|corso)\b/i,
  },
  {
    matchAny: ["marche", "noel"],
    titleOrLeadRegex:
      /\b(marche de noel|marche artisanal|marche aux fleurs|marche du terroir|feeries de noel)\b/i,
  },
  {
    matchAny: ["nature", "plein air", "randonnee"],
    titleOrLeadRegex:
      /\b(randonnee|balade nature|sortie nature|baie de somme|marais|reserve naturelle|observation des oiseaux)\b/i,
  },
  {
    matchAny: ["patrimoine", "monument", "visite"],
    titleOrLeadRegex:
      /\b(visite guidee|patrimoine|monument|chateau|abbaye|cathedrale|beffroi|musee)\b/i,
  },
  {
    matchAny: ["gastronomie", "terroir"],
    titleOrLeadRegex:
      /\b(gastronomie|terroir|degustation|producteurs|saveurs|biere|cidre)\b/i,
  },
  {
    matchAny: ["associatif", "association"],
    titleOrLeadRegex:
      /\b(telethon|loto|bingo|assemblee generale|benevoles|associatif)\b/i,
  },
  {
    matchAny: ["salon", "professionnel"],
    titleOrLeadRegex:
      /\b(salon|forum|colloque|seminaire|emploi|congres)\b/i,
  },
];

function matchesStrictCategoryFallback(ev: EventItem, category?: Category): boolean {
  if (!category) return false;

  if (ev.event_categories && ev.event_categories.length > 0) {
    return false;
  }

  const catNorm = normalizeText(`${category.slug || ""} ${category.name || ""}`);
  const titleNorm = normalizeText(ev.title || "");
  const leadNorm = normalizeText((ev.description || "").slice(0, 220));
  const combined = `${titleNorm} — ${leadNorm}`;

  for (const rule of STRICT_CATEGORY_RULES) {
    if (rule.matchAny.some((token) => catNorm.includes(token))) {
      if (rule.excludeRegex && rule.excludeRegex.test(titleNorm)) {
        return false;
      }
      return rule.titleOrLeadRegex.test(combined);
    }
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

  const eventsSectionRef = useRef<HTMLElement | null>(null);

  const basePath = process.env.NODE_ENV === "production" ? "/sortir-dans-la-somme" : "";

  const handleSelectCategory = (nextCategory: string) => {
    setSelectedCategory(nextCategory);
    requestAnimationFrame(() => {
      eventsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const todayStr = getLocalIsoDate();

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
          .or(`end_date.gte.${todayStr},and(end_date.is.null,start_date.gte.${todayStr})`)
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
    const seen = new Set<string>();
    const list: Category[] = [];

    for (const c of dbCategories) {
      if (!c?.name) continue;
      const key = String(c.id ?? c.slug ?? normalizeText(c.name));
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        id: key,
        slug: c.slug || normalizeText(c.name).replace(/[^a-z0-9]+/g, "-"),
        name: c.name.trim(),
      });
    }

    return list;
  }, [dbCategories]);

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
      satStr: getLocalIsoDate(sat),
      sunStr: getLocalIsoDate(sun),
    };
  };

  const filteredEvents = useMemo(() => {
    const now = new Date();
    const todayStr = getLocalIsoDate(now);
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowStr = getLocalIsoDate(tomorrow);
    const nextWeek = new Date(now);
    nextWeek.setDate(now.getDate() + 7);
    const nextWeekStr = getLocalIsoDate(nextWeek);
    const { satStr, sunStr } = getWeekendBounds();

    const activeCategoryObj =
      selectedCategory !== "all"
        ? availableCategories.find((c) => String(c.id) === selectedCategory)
        : undefined;

    const matches = events.filter((ev) => {
      const effectiveEnd = getEffectiveEndDate(ev);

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
        const hasExplicitCat = ev.event_categories?.some((ec) => {
          const linked = getLinkedCategory(ec);
          if (!linked) return false;
          const linkedKey = String(linked.id ?? linked.slug ?? normalizeText(linked.name || ""));
          return (
            linkedKey === selectedCategory ||
            (activeCategoryObj &&
              normalizeText(linked.name || "") === normalizeText(activeCategoryObj.name))
          );
        });

        const hasCategoryLinks = Boolean(ev.event_categories && ev.event_categories.length > 0);
        if (hasCategoryLinks) {
          if (!hasExplicitCat) return false;
        } else if (!matchesStrictCategoryFallback(ev, activeCategoryObj)) {
          return false;
        }
      }

      if (dateFilter === "today" && !(ev.start_date <= todayStr && effectiveEnd >= todayStr)) {
        return false;
      }
      if (
        dateFilter === "tomorrow" &&
        !(ev.start_date <= tomorrowStr && effectiveEnd >= tomorrowStr)
      ) {
        return false;
      }
      if (dateFilter === "weekend" && !(ev.start_date <= sunStr && effectiveEnd >= satStr)) {
        return false;
      }
      if (dateFilter === "week" && !(ev.start_date <= nextWeekStr && effectiveEnd >= todayStr)) {
        return false;
      }
      if (dateFilter === "month") {
        const currentMonth = todayStr.slice(0, 7);
        if (!ev.start_date.startsWith(currentMonth) && !effectiveEnd.startsWith(currentMonth)) {
          return false;
        }
      }

      return true;
    });

    return [...matches].sort((a, b) => {
      const aEnd = getEffectiveEndDate(a);
      const bEnd = getEffectiveEndDate(b);
      const aLong = getDurationDays(a.start_date, aEnd) > LONG_EVENT_THRESHOLD_DAYS;
      const bLong = getDurationDays(b.start_date, bEnd) > LONG_EVENT_THRESHOLD_DAYS;

      if (aLong !== bLong) return aLong ? 1 : -1;
      if (!aLong && !bLong) return a.start_date.localeCompare(b.start_date);
      return aEnd.localeCompare(bEnd);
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

  const activeCategoryName = useMemo(() => {
    if (selectedCategory === "all") return null;
    return availableCategories.find((c) => String(c.id) === selectedCategory)?.name || null;
  }, [selectedCategory, availableCategories]);

  const dateFilterLabels: Record<Exclude<DateFilterType, "all">, string> = {
    today: "aujourd'hui",
    tomorrow: "demain",
    weekend: "ce week-end",
    week: "cette semaine",
    month: "ce mois-ci",
  };

  const resultsContextText = useMemo(() => {
    const parts: string[] = [];
    if (activeCategoryName) parts.push(`pour le thème « ${activeCategoryName} »`);
    if (selectedCommune) parts.push(`à ${selectedCommune}`);
    if (dateFilter !== "all") parts.push(dateFilterLabels[dateFilter]);
    if (searchQuery.trim()) parts.push(`contenant « ${searchQuery.trim()} »`);
    return parts.join(" • ");
  }, [activeCategoryName, selectedCommune, dateFilter, searchQuery]);

  return (
    <div>
      {/* Hero lumineux Baie de Somme */}
      <section className="bg-gradient-to-b from-sky-100/80 via-[#FBF7EE] to-[#F6F3EC] border-b border-somme-pebble/80 text-slate-900 pt-8 pb-8 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 bg-white/90 border border-somme-pebble text-somme-sea text-xs font-semibold px-3 py-1 rounded-full shadow-2xs mb-3">
                <span>Somme (80) • Agenda local et collaboratif</span>
                {!loading && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                    {events.length} à venir
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-somme-sea leading-tight">
                L’agenda des sorties et événements dans la Somme
              </h1>
              <p className="text-slate-600 mt-2 text-sm sm:text-base">
                Réderies, marchés, festivals, concerts, expositions et balades nature d’Amiens à la Baie de Somme, initié par <span className="font-semibold text-slate-800">Somme, entre Terre &amp; Mer</span>.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap shrink-0 self-start md:self-auto">
              <Link
                href="/ce-week-end"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-somme-sea hover:bg-somme-lagoon active:scale-[0.99] text-white font-bold text-sm shadow-sm transition"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                Ce week-end
              </Link>

              <Link
                href="/proposer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-sm shadow-sm transition"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Proposer un événement
              </Link>
            </div>
          </div>

          {/* Barre de recherche et filtres */}
          <div className="mt-6 bg-white rounded-2xl p-3 shadow-sm border border-somme-pebble text-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5 flex items-center gap-2 px-3 py-2.5 bg-[#FAF8F3] rounded-xl border border-somme-pebble/70 focus-within:border-somme-lagoon focus-within:bg-white transition">
              <Search className="w-4 h-4 text-somme-lagoon shrink-0" />
              <input
                type="text"
                placeholder="Mot-clé (ex: réderie, concert, baie...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent w-full text-sm focus:outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="sm:col-span-4 flex items-center gap-2 px-3 py-2.5 bg-[#FAF8F3] rounded-xl border border-somme-pebble/70 focus-within:border-somme-lagoon focus-within:bg-white transition">
              <MapPin className="w-4 h-4 text-somme-lagoon shrink-0" />
              <select
                value={selectedCommune}
                onChange={(e) => setSelectedCommune(e.target.value)}
                className="bg-transparent w-full text-sm focus:outline-none text-slate-700"
              >
                <option value="">Toutes les communes (80)</option>
                {availableCommunes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 flex items-center gap-2 px-3 py-2.5 bg-[#FAF8F3] rounded-xl border border-somme-pebble/70 focus-within:border-somme-lagoon focus-within:bg-white transition">
              <Calendar className="w-4 h-4 text-somme-marsh shrink-0" />
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as DateFilterType)}
                className="bg-transparent w-full text-sm focus:outline-none text-slate-700"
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

          {/* Puces de filtres rapides (défilantes sur mobile) */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
            {[
              { id: "all", label: "Tout l'agenda" },
              { id: "today", label: "Aujourd'hui" },
              { id: "tomorrow", label: "Demain" },
              { id: "week", label: "Cette semaine" },
              { id: "month", label: "Ce mois-ci" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDateFilter(tab.id as DateFilterType)}
                className={`px-4 py-2 rounded-full font-semibold whitespace-nowrap transition cursor-pointer ${
                  dateFilter === tab.id
                    ? "bg-amber-500 text-white shadow-xs"
                    : "bg-white/90 text-slate-700 border border-somme-pebble hover:bg-amber-50 hover:border-amber-300"
                }`}
              >
                {tab.label}
              </button>
            ))}

            <Link
              href="/ce-week-end"
              className="px-4 py-2 rounded-full font-bold whitespace-nowrap bg-amber-100/90 text-amber-950 border border-amber-300 hover:bg-amber-200/80 transition inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Sélection du week-end
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 mt-8 space-y-11">
        {featuredEvents.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-amber-500" />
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
          className="bg-white p-5 sm:p-6 rounded-2xl border border-somme-pebble shadow-2xs space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Type d&apos;événement
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-somme-lagoon hover:underline font-semibold cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => handleSelectCategory("all")}
              aria-pressed={selectedCategory === "all"}
              className={`w-full min-w-0 px-3.5 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold text-center leading-snug break-words flex items-center justify-center transition cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-somme-sea text-white shadow-xs"
                  : "bg-[#FAF6EE] text-slate-800 border border-somme-pebble hover:bg-amber-50 hover:border-amber-300"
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
                  onClick={() => handleSelectCategory(isSelected ? "all" : catKey)}
                  aria-pressed={isSelected}
                  className={`w-full min-w-0 px-3.5 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold text-center leading-snug break-words flex items-center justify-center transition cursor-pointer ${
                    isSelected
                      ? "bg-somme-sea text-white shadow-xs"
                      : "bg-[#FAF6EE] text-slate-800 border border-somme-pebble hover:bg-amber-50 hover:border-amber-300"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </section>

        <section ref={eventsSectionRef} className="scroll-mt-24">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                Prochains événements ({filteredEvents.length})
                {resultsContextText && (
                  <span className="font-semibold text-somme-sea"> {resultsContextText}</span>
                )}
              </h2>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-somme-lagoon hover:text-somme-sea bg-white border border-somme-pebble px-2.5 py-1 rounded-full transition cursor-pointer"
                >
                  Effacer les filtres
                </button>
              )}
            </div>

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
                      className="px-5 py-2.5 rounded-xl bg-somme-sea text-white text-sm font-semibold hover:bg-somme-lagoon transition shadow-xs cursor-pointer"
                    >
                      Afficher plus d’événements ({filteredEvents.length - visibleCount} restants)
                    </button>

                    <button
                      type="button"
                      onClick={() => setVisibleCount(filteredEvents.length)}
                      className="px-4 py-2.5 rounded-xl bg-white border border-somme-pebble text-slate-700 text-xs font-medium hover:bg-slate-50 transition cursor-pointer"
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
      className={`bg-white rounded-2xl overflow-hidden border transition hover:shadow-md hover:-translate-y-0.5 flex flex-col ${
        featured ? "border-amber-300 ring-1 ring-amber-200/80" : "border-somme-pebble"
      }`}
    >
      <div className="relative h-44 bg-gradient-to-br from-sky-100/70 via-[#FAF6EE] to-somme-marsh/10 flex items-center justify-center overflow-hidden">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center p-4">
            <Calendar className="w-8 h-8 text-somme-lagoon mx-auto opacity-65" />
            <span className="text-xs text-somme-sea font-semibold mt-1 block">
              {event.commune_name}
            </span>
          </div>
        )}

        {mainCategory && (
          <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-somme-sea border border-somme-pebble/60 text-xs font-semibold px-2.5 py-1 rounded-lg shadow-2xs">
            {mainCategory}
          </span>
        )}

        {event.is_free === true && (
          <span className="absolute top-3 right-3 bg-somme-marsh text-white text-xs font-semibold px-2.5 py-1 rounded-lg shadow-2xs">
            Gratuit
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start gap-3">
          <div className="w-16 shrink-0 overflow-hidden rounded-xl bg-amber-500 text-white text-center py-1.5 px-1 shadow-2xs leading-tight flex flex-col justify-center min-h-[58px]">
            {dateDisplay.isRange ? (
              <>
                {dateDisplay.badgeTop && (
                  <div className="text-[10px] font-extrabold uppercase tracking-tight text-amber-50 leading-tight whitespace-nowrap">
                    {dateDisplay.badgeTop}
                  </div>
                )}
                <div className="text-[11px] font-extrabold uppercase tracking-tight text-white leading-tight mt-0.5 whitespace-nowrap">
                  {dateDisplay.badgeMain}
                </div>
                {dateDisplay.badgeBottom && (
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-100 mt-0.5 leading-none whitespace-nowrap">
                    {dateDisplay.badgeBottom}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="text-base font-extrabold leading-none whitespace-nowrap">
                  {dateDisplay.badgeMain}
                </div>
                {dateDisplay.badgeBottom && (
                  <div className="text-[10px] font-bold uppercase tracking-wider mt-0.5 text-amber-50 leading-none whitespace-nowrap">
                    {dateDisplay.badgeBottom}
                  </div>
                )}
                {dateDisplay.weekdayShort && (
                  <div className="text-[9px] font-semibold uppercase tracking-wide text-amber-100/90 mt-0.5 leading-none whitespace-nowrap">
                    {dateDisplay.weekdayShort}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-xs font-semibold text-somme-lagoon uppercase tracking-wide truncate">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{event.commune_name}</span>
              </div>
              {dateDisplay.isLongTerm && (
                <span className="text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                  Longue durée
                </span>
              )}
            </div>

            <h3 className="font-bold text-base sm:text-lg text-slate-900 mt-1 line-clamp-2 leading-snug">
              {event.title}
            </h3>
          </div>
        </div>

        <div className="mt-3 space-y-1 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-medium text-slate-700">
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
                ? "text-slate-700 font-semibold"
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
