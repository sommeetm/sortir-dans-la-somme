"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Dices,
  ExternalLink,
  MapPin,
  Share2,
  Tag,
  Wallet,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  SECTORS,
  classifySector,
  fetchDynamicCommuneSectorMap,
} from "@/lib/somme-sectors";
import { downloadEventsIcs } from "@/lib/somme-geo";

interface SurpriseEvent {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  commune_name: string;
  venue_name: string | null;
  is_free: boolean;
  price_info: string | null;
  image_url: string | null;
  official_url: string | null;
  source_url: string | null;
  event_categories?: Array<{
    categories: {
      id: string | number;
      slug: string;
      name: string;
    } | null;
  }>;
}

type BudgetCap = "free" | "under10" | "under20" | "any";
type WhenChoice = "weekend" | "7days" | "30days";

const STORAGE_BOOKMARKS_KEY = "somme80_carnet_ids_v1";

function getLocalIsoDate(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysIso(base: Date, days: number): string {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return getLocalIsoDate(copy);
}

function getDateBounds(choice: WhenChoice): { start: string; end: string } {
  const now = new Date();
  const today = getLocalIsoDate(now);
  if (choice === "weekend") {
    const day = now.getDay();
    const diffToFri = day === 0 ? -2 : 5 - day;
    const fri = new Date(now);
    fri.setDate(now.getDate() + diffToFri);
    const sun = new Date(fri);
    sun.setDate(fri.getDate() + 2);
    return { start: getLocalIsoDate(fri), end: getLocalIsoDate(sun) };
  }
  if (choice === "7days") {
    return { start: today, end: addDaysIso(now, 7) };
  }
  return { start: today, end: addDaysIso(now, 30) };
}

function extractMinEuroPrice(ev: SurpriseEvent): number | null {
  if (ev.is_free) return 0;
  if (!ev.price_info) return null;
  const lower = ev.price_info.toLowerCase();
  if (lower.includes("gratuit") || lower.includes("entrée libre")) return 0;

  const matches = Array.from(
    lower.matchAll(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur)/g)
  ).map((m) => parseFloat(m[1].replace(",", ".")));

  const valid = matches.filter((n) => Number.isFinite(n));
  if (valid.length === 0) return null;
  return Math.min(...valid);
}

function matchesBudget(ev: SurpriseEvent, cap: BudgetCap): boolean {
  if (cap === "any") return true;
  if (cap === "free") return ev.is_free || extractMinEuroPrice(ev) === 0;
  const price = extractMinEuroPrice(ev);
  if (price === null) return false;
  if (cap === "under10") return price <= 10;
  if (cap === "under20") return price <= 20;
  return true;
}

function formatTimeRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const s = start.slice(0, 5).replace(":", "h");
  if (!end) return `À partir de ${s}`;
  const e = end.slice(0, 5).replace(":", "h");
  return `${s} – ${e}`;
}

export default function SortieSurprisePage() {
  const [events, setEvents] = useState<SurpriseEvent[]>([]);
  const [sectorMap, setSectorMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const [selectedSector, setSelectedSector] = useState<string>("all");
  const [budgetCap, setBudgetCap] = useState<BudgetCap>("under10");
  const [whenChoice, setWhenChoice] = useState<WhenChoice>("weekend");

  const [pickedId, setPickedId] = useState<string | null>(null);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  useEffect(() => {
    fetchDynamicCommuneSectorMap().then(setSectorMap);
    try {
      const raw = localStorage.getItem(STORAGE_BOOKMARKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {
      // Ignorer
    }
  }, []);

  useEffect(() => {
    async function loadEvents() {
      setLoading(true);
      const today = getLocalIsoDate();
      const maxDate = addDaysIso(new Date(), 35);

      const { data, error } = await supabase
        .from("events")
        .select(`
          id,
          slug,
          title,
          description,
          start_date,
          end_date,
          start_time,
          end_time,
          commune_name,
          venue_name,
          is_free,
          price_info,
          image_url,
          official_url,
          source_url,
          event_categories (
            categories ( id, slug, name )
          )
        `)
        .eq("status", "published")
        .lte("start_date", maxDate)
        .or(`end_date.gte.${today},and(end_date.is.null,start_date.gte.${today})`)
        .order("start_date", { ascending: true });

      if (!error && data) {
        setEvents(data as unknown as SurpriseEvent[]);
      }
      setLoading(false);
    }

    loadEvents();
  }, []);

  const eligibleEvents = useMemo(() => {
    const bounds = getDateBounds(whenChoice);
    return events.filter((ev) => {
      const end = ev.end_date || ev.start_date;
      if (ev.start_date > bounds.end || end < bounds.start) return false;
      if (!matchesBudget(ev, budgetCap)) return false;
      if (selectedSector !== "all") {
        const sec = classifySector(ev.commune_name, null, sectorMap);
        if (sec !== selectedSector) return false;
      }
      return true;
    });
  }, [events, whenChoice, budgetCap, selectedSector, sectorMap]);

  useEffect(() => {
    if (eligibleEvents.length === 0) {
      setPickedId(null);
      return;
    }
    if (!pickedId || !eligibleEvents.some((e) => e.id === pickedId)) {
      const random =
        eligibleEvents[Math.floor(Math.random() * eligibleEvents.length)];
      setPickedId(random.id);
      setSeenIds([random.id]);
    }
  }, [eligibleEvents, pickedId]);

  const rollSurprise = () => {
    if (eligibleEvents.length === 0) return;
    const unseen = eligibleEvents.filter((e) => !seenIds.includes(e.id));
    const pool = unseen.length > 0 ? unseen : eligibleEvents;
    const candidates =
      pool.length > 1 ? pool.filter((e) => e.id !== pickedId) : pool;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];

    setPickedId(chosen.id);
    setSeenIds((prev) =>
      unseen.length > 0 ? [...prev, chosen.id] : [chosen.id]
    );
  };

  const currentPick = useMemo(
    () => eligibleEvents.find((e) => e.id === pickedId) ?? null,
    [eligibleEvents, pickedId]
  );

  const toggleBookmark = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        localStorage.setItem(STORAGE_BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // Ignorer
      }
      return next;
    });
  };

  const handleShareSurprise = async () => {
    if (!currentPick) return;
    const dateTxt = new Date(
      currentPick.start_date + "T12:00:00"
    ).toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    const budgetTxt = currentPick.is_free
      ? "Gratuit"
      : currentPick.price_info || "Petit budget";
    const msg = `🎲 Sortie surprise dans la Somme !\n\n👉 ${currentPick.title}\n📍 ${currentPick.commune_name}\n📅 ${dateTxt}\n💶 ${budgetTxt}\n\nTiré au sort sur Sortir en Somme : ${window.location.href}`;

    try {
      await navigator.clipboard.writeText(msg);
      setCopiedChallenge(true);
      setTimeout(() => setCopiedChallenge(false), 3000);
    } catch {
      alert(msg);
    }
  };

  const infoUrl = currentPick
    ? currentPick.official_url || currentPick.source_url
    : null;
  const isSaved = currentPick ? savedIds.includes(currentPick.id) : false;
  const cats =
    currentPick?.event_categories
      ?.map((ec) => ec.categories?.name)
      .filter(Boolean) || [];

  return (
    <div className="min-h-screen bg-sable">
      {/* En-tête */}
      <div className="bg-gradient-to-b from-[#FDE3BF] to-sable border-b border-line text-ink">
        <div className="max-w-5xl mx-auto px-4 py-7 sm:py-9 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <Link
              href="/"
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-control bg-surface hover:bg-primary-tint text-ink border border-line text-small font-display font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ArrowLeft className="w-4 h-4 text-primary" aria-hidden /> Retour à l&apos;accueil
            </Link>
          </div>

          <div>
            <h1 className="font-display text-h1 sm:text-4xl font-extrabold tracking-tight text-primary leading-tight">
              Sortie surprise à petit budget
            </h1>
            <p className="text-body text-ink-soft mt-1.5">
              Fixez votre budget et votre secteur : on tire au sort une idée de sortie dans le 80.
            </p>
          </div>
        </div>
      </div>

      {/* Panneau de réglages */}
      <div className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
        <div className="bg-surface rounded-card border border-line p-4 sm:p-5 space-y-4 shadow-card">
          {/* Ligne 1 : Budget & Période */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="flex items-center gap-1.5 text-small font-display font-bold text-ink mb-2">
                <Wallet className="w-4 h-4 text-agenda" aria-hidden /> Budget maximum
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: "free", label: "Gratuit" },
                    { id: "under10", label: "≤ 10 €" },
                    { id: "under20", label: "≤ 20 €" },
                    { id: "any", label: "Tous" },
                  ] as const
                ).map((b) => {
                  const active = budgetCap === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBudgetCap(b.id)}
                      aria-pressed={active}
                      className={`min-h-11 py-2.5 px-3 rounded-control font-display text-small font-extrabold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        active
                          ? "bg-ok text-white shadow-card"
                          : "bg-sable text-ink border border-line hover:bg-primary-tint"
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="flex items-center gap-1.5 text-small font-display font-bold text-ink mb-2">
                <Calendar className="w-4 h-4 text-primary" aria-hidden /> Quand sortir ?
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "weekend", label: "Ce week-end" },
                    { id: "7days", label: "Sous 7 jours" },
                    { id: "30days", label: "Sous 30 jours" },
                  ] as const
                ).map((w) => {
                  const active = whenChoice === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWhenChoice(w.id)}
                      aria-pressed={active}
                      className={`min-h-11 py-2.5 px-3 rounded-control font-display text-small font-extrabold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        active
                          ? "bg-primary text-white shadow-card"
                          : "bg-sable text-ink border border-line hover:bg-primary-tint"
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ligne 2 : Secteur + Bouton Relancer le dé */}
          <div className="pt-3 border-t border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedSector("all")}
                aria-pressed={selectedSector === "all"}
                className={`min-h-11 px-4 py-2 rounded-full font-display text-small font-bold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  selectedSector === "all"
                    ? "bg-primary text-white shadow-card"
                    : "bg-primary-tint text-primary hover:bg-primary/15"
                }`}
              >
                Tout le 80
              </button>
              {SECTORS.map((sec) => {
                const active = selectedSector === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedSector(sec.id)}
                    aria-pressed={active}
                    className={`min-h-11 px-4 py-2 rounded-full font-display text-small font-bold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      active
                        ? "bg-primary text-white shadow-card"
                        : "bg-primary-tint text-primary hover:bg-primary/15"
                    }`}
                  >
                    {sec.emoji} {sec.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={rollSurprise}
              disabled={eligibleEvents.length === 0}
              className="min-h-12 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-control bg-amber hover:bg-amber/90 disabled:opacity-50 text-ink font-display text-small font-extrabold shadow-card transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Dices className="w-4 h-4" aria-hidden />
              <span>
                Relancer le dé ({eligibleEvents.length}{" "}
                {eligibleEvents.length > 1 ? "idées" : "idée"})
              </span>
            </button>
          </div>
        </div>

        {/* Carte Surprise mise en avant */}
        <div className="pb-12">
          {loading ? (
            <div className="bg-surface rounded-card border border-line p-12 text-center text-body text-ink-soft shadow-card">
              Préparation du tirage au sort dans la Somme...
            </div>
          ) : !currentPick ? (
            <div className="bg-surface rounded-card border border-line p-10 text-center space-y-3 shadow-card">
              <p className="font-display text-body font-bold text-ink">
                Aucune sortie ne correspond exactement à ces critères.
              </p>
              <p className="text-small text-ink-soft">
                Essayez d&apos;élargir à « Tous budgets », « Tout le 80 » ou « Sous 30 jours ».
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBudgetCap("any");
                    setSelectedSector("all");
                    setWhenChoice("30days");
                  }}
                  className="min-h-11 px-5 py-2.5 rounded-control bg-primary text-white font-display text-small font-bold hover:bg-primary/90 transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Élargir les critères
                </button>
              </div>
            </div>
          ) : (
            <article className="bg-surface rounded-card border border-line overflow-hidden shadow-card grid grid-cols-1 lg:grid-cols-12">
              {currentPick.image_url && (
                <div className="lg:col-span-5 relative min-h-64 bg-amber-tint">
                  <img
                    src={currentPick.image_url}
                    alt={currentPick.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-[14px] bg-amber text-ink font-display text-small font-extrabold shadow-card">
                    🎲 Votre tirage surprise
                  </span>
                </div>
              )}

              <div
                className={`${
                  currentPick.image_url ? "lg:col-span-7" : "lg:col-span-12"
                } p-6 sm:p-8 flex flex-col justify-between space-y-5`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="inline-flex items-center gap-1.5 text-small font-display font-bold text-primary">
                      <MapPin className="w-4 h-4 shrink-0" aria-hidden />
                      <span>
                        {currentPick.commune_name}
                        {currentPick.venue_name
                          ? ` — ${currentPick.venue_name}`
                          : ""}
                      </span>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-[14px] font-display text-small font-extrabold ${
                        currentPick.is_free
                          ? "bg-ok text-white"
                          : "bg-amber-tint text-amber-ink"
                      }`}
                    >
                      {currentPick.is_free
                        ? "Entrée gratuite"
                        : currentPick.price_info || "Tarif sur fiche"}
                    </span>
                  </div>

                  <h2 className="font-display text-h2 sm:text-2xl font-extrabold text-ink leading-snug">
                    {currentPick.title}
                  </h2>

                  <div className="flex items-center gap-4 text-small text-ink-soft flex-wrap">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <Calendar className="w-4 h-4 text-primary" aria-hidden />
                      {new Date(
                        currentPick.start_date + "T12:00:00"
                      ).toLocaleDateString("fr-FR", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })}
                    </span>
                    {formatTimeRange(
                      currentPick.start_time,
                      currentPick.end_time
                    ) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-ink-soft" aria-hidden />
                        {formatTimeRange(
                          currentPick.start_time,
                          currentPick.end_time
                        )}
                      </span>
                    )}
                  </div>

                  {currentPick.description && (
                    <p className="text-body text-ink-soft leading-relaxed whitespace-pre-line pt-1">
                      {currentPick.description}
                    </p>
                  )}

                  {cats.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {cats.map((catName) => (
                        <span
                          key={catName}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sable border border-line text-small font-medium text-ink-soft"
                        >
                          <Tag className="w-3.5 h-3.5 text-primary" aria-hidden />
                          {catName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Barre d'actions */}
                <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(currentPick.id)}
                      aria-pressed={isSaved}
                      className={`min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-control font-display text-small font-bold border transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        isSaved
                          ? "bg-amber text-ink border-amber shadow-card"
                          : "bg-surface text-ink border-line hover:bg-sable"
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="w-4 h-4" aria-hidden /> Dans mon carnet
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-4 h-4" aria-hidden /> Garder dans mon carnet
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadEventsIcs(
                          [currentPick],
                          `${currentPick.slug || "sortie-surprise-somme"}.ics`
                        )
                      }
                      className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-control bg-primary-tint hover:bg-primary/15 text-primary font-display text-small font-bold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <CalendarPlus className="w-4 h-4" aria-hidden /> + Agenda (.ics)
                    </button>

                    <button
                      type="button"
                      onClick={handleShareSurprise}
                      className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-control bg-primary hover:bg-primary/90 text-white font-display text-small font-bold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {copiedChallenge ? (
                        <>
                          <Check className="w-4 h-4 text-white" aria-hidden /> Défi copié
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4" aria-hidden /> Proposer cette sortie
                        </>
                      )}
                    </button>
                  </div>

                  {infoUrl && (
                    <a
                      href={infoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-11 px-3 inline-flex items-center gap-1 rounded-control bg-primary-tint text-primary font-display text-small font-extrabold hover:bg-primary/15 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Plus d&apos;infos <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                    </a>
                  )}
                </div>
              </div>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
