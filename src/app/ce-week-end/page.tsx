"use client";
import { ServiceHubBar } from "@/components/ServiceHubBar";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  MapPin,
  Clock,
  Tag,
  ExternalLink,
  ArrowLeft,
  Sparkles,
  Share2,
  Check,
  Filter,
  ChevronDown,
  ChevronUp,
  Compass,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  SECTORS,
  classifySector,
  createEmptySectorGroups,
  fetchDynamicCommuneSectorMap,
} from "@/lib/somme-sectors";

interface WeekendEvent {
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

type TargetRange = "this-weekend" | "next-weekend";

function ExpandableDescription({
  text,
  threshold = 135,
}: {
  text: string;
  threshold?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const cleanText = text.trim();
  if (!cleanText) return null;

  const isLong = cleanText.length > threshold;

  return (
    <div>
      <p
        className={`text-xs text-slate-600 leading-relaxed whitespace-pre-line ${
          expanded ? "" : "line-clamp-3"
        }`}
      >
        {cleanText}
      </p>

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-somme-sea hover:underline cursor-pointer"
        >
          <span>{expanded ? "Réduire" : "Lire la suite"}</span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      )}
    </div>
  );
}

function getLocalIsoDate(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getWeekendDates(offsetWeeks = 0): {
  friStr: string;
  satStr: string;
  sunStr: string;
  labelRange: string;
} {
  const now = new Date();
  const day = now.getDay(); // 0 = dim, 5 = ven, 6 = sam
  const diffToFri = day === 0 ? -2 : 5 - day;

  const fri = new Date(now);
  fri.setDate(now.getDate() + diffToFri + offsetWeeks * 7);

  const sat = new Date(fri);
  sat.setDate(fri.getDate() + 1);

  const sun = new Date(fri);
  sun.setDate(fri.getDate() + 2);

  const fmtDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric" });
  const fmtMonthYear = new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric",
  });

  const labelRange =
    fri.getMonth() === sun.getMonth()
      ? `du ${fmtDay.format(fri)} au ${fmtDay.format(sun)} ${fmtMonthYear.format(sun)}`
      : `du ${fri.toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "short",
        })} au ${sun.toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}`;

  return {
    friStr: getLocalIsoDate(fri),
    satStr: getLocalIsoDate(sat),
    sunStr: getLocalIsoDate(sun),
    labelRange,
  };
}

function formatEventDateBadge(
  ev: WeekendEvent,
  friStr: string,
  satStr: string,
  sunStr: string
): string {
  const end = ev.end_date || ev.start_date;
  if (ev.start_date === friStr && end === friStr) return "Vendredi";
  if (ev.start_date === satStr && end === satStr) return "Samedi";
  if (ev.start_date === sunStr && end === sunStr) return "Dimanche";
  if (ev.start_date <= satStr && end >= sunStr && ev.start_date >= friStr) {
    return "Samedi & Dimanche";
  }

  const fmt = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("fr-FR", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  if (end && end !== ev.start_date) {
    return `Du ${fmt(ev.start_date)} au ${fmt(end)}`;
  }
  return fmt(ev.start_date);
}

function formatTimeRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const s = start.slice(0, 5).replace(":", "h");
  if (!end) return `À partir de ${s}`;
  const e = end.slice(0, 5).replace(":", "h");
  return `${s} – ${e}`;
}

export default function CeWeekEndPage() {
  const [events, setEvents] = useState<WeekendEvent[]>([]);
  const [sectorMap, setSectorMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [targetRange, setTargetRange] = useState<TargetRange>("this-weekend");
  const [selectedSector, setSelectedSector] = useState<string>("all");
  const [onlyFree, setOnlyFree] = useState<boolean>(false);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  const weekend = useMemo(
    () => getWeekendDates(targetRange === "next-weekend" ? 1 : 0),
    [targetRange]
  );

  useEffect(() => {
    fetchDynamicCommuneSectorMap().then(setSectorMap);
  }, []);

  useEffect(() => {
    async function fetchWeekendEvents() {
      setLoading(true);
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
        .lte("start_date", weekend.sunStr)
        .or(
          `end_date.gte.${weekend.friStr},and(end_date.is.null,start_date.gte.${weekend.friStr})`
        )
        .order("start_date", { ascending: true });

      if (!error && data) {
        setEvents(data as unknown as WeekendEvent[]);
      }
      setLoading(false);
    }

    fetchWeekendEvents();
  }, [weekend.friStr, weekend.sunStr]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (onlyFree && !ev.is_free) return false;
      if (selectedSector !== "all") {
        const sec = classifySector(ev.commune_name, null, sectorMap);
        if (sec !== selectedSector) return false;
      }
      return true;
    });
  }, [events, onlyFree, selectedSector, sectorMap]);

  const groupedBySector = useMemo(() => {
    const groups = createEmptySectorGroups<WeekendEvent>();
    for (const ev of filteredEvents) {
      const sec = classifySector(ev.commune_name, null, sectorMap);
      const bucket = groups[sec] ?? groups.autres;
      bucket.push(ev);
    }
    return groups;
  }, [filteredEvents, sectorMap]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      alert("Copiez l'adresse dans la barre de votre navigateur.");
    }
  };

  const sectionsToRender = [
    ...SECTORS.map((s) => ({
      id: s.id,
      label: s.label,
      emoji: s.emoji,
    })),
    { id: "autres", label: "Autres communes de la Somme", emoji: "📌" },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F3]">
      {/* En-tête éditorial */}
      <div className="bg-somme-sea text-white">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Tous les événements
            </Link>

            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href="/autour-de-moi"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 hover:bg-amber-500/30 text-xs font-semibold text-amber-200 transition"
              >
                <Compass className="w-3.5 h-3.5" /> Autour de chez moi
              </Link>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition cursor-pointer"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" /> Lien copié
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" /> Partager cette sélection
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold mb-3">
                <Sparkles className="w-3.5 h-3.5" /> Sélection locale • Somme (80)
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Que faire dans la Somme ce week-end ?
              </h1>
              <p className="text-sm sm:text-base text-white/85 mt-1.5 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Sorties {weekend.labelRange}</span>
              </p>
            </div>

            {/* Bascule Ce week-end / Week-end prochain */}
            <div className="flex items-center gap-1.5 bg-white/10 p-1.5 rounded-xl self-start">
              <button
                type="button"
                onClick={() => setTargetRange("this-weekend")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  targetRange === "this-weekend"
                    ? "bg-amber-500 text-white shadow-xs"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                Ce week-end
              </button>
              <button
                type="button"
                onClick={() => setTargetRange("next-weekend")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  targetRange === "next-weekend"
                    ? "bg-amber-500 text-white shadow-xs"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                Week-end prochain
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Barre de filtres */}
      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div className="bg-white rounded-2xl border border-somme-pebble p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-500 inline-flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" /> Secteur :
            </span>
            <button
              type="button"
              onClick={() => setSelectedSector("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                selectedSector === "all"
                  ? "bg-somme-sea text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Tout le 80 ({events.length})
            </button>
            {SECTORS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSector(sec.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  selectedSector === sec.id
                    ? "bg-somme-sea text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {sec.emoji} {sec.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyFree((prev) => !prev)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition self-start md:self-auto cursor-pointer ${
              onlyFree
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-white text-slate-700 border-somme-pebble hover:border-slate-400"
            }`}
          >
            {onlyFree ? "✓ Gratuit uniquement" : "Sorties gratuites"}
          </button>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-10">
        {loading ? (
          <div className="bg-white rounded-2xl border border-somme-pebble p-12 text-center text-sm text-slate-500">
            Chargement des sorties du week-end dans la Somme...
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-somme-pebble p-10 text-center space-y-3">
            <p className="text-base font-bold text-slate-800">
              Aucune sortie ne correspond à ces filtres sur ce week-end.
            </p>
            <p className="text-sm text-slate-500">
              Essayez d&apos;afficher tous les secteurs ou consultez le week-end prochain.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedSector("all");
                  setOnlyFree(false);
                }}
                className="px-4 py-2 rounded-xl bg-somme-sea text-white text-xs font-bold hover:opacity-95 transition cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          </div>
        ) : (
          sectionsToRender.map((section) => {
            const list = groupedBySector[section.id];
            if (!list || list.length === 0) return null;

            return (
              <section key={section.id} className="space-y-4">
                <div className="flex items-center justify-between border-b border-somme-pebble pb-2.5">
                  <h2 className="text-lg sm:text-xl font-extrabold text-somme-sea flex items-center gap-2">
                    <span>{section.emoji}</span>
                    <span>{section.label}</span>
                  </h2>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-somme-pebble text-slate-600">
                    {list.length} {list.length > 1 ? "sorties" : "sortie"}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
                  {list.map((ev) => {
                    const timeStr = formatTimeRange(ev.start_time, ev.end_time);
                    const dateBadge = formatEventDateBadge(
                      ev,
                      weekend.friStr,
                      weekend.satStr,
                      weekend.sunStr
                    );
                    const cats =
                      ev.event_categories
                        ?.map((ec) => ec.categories?.name)
                        .filter(Boolean) || [];
                    const infoUrl = ev.official_url || ev.source_url;

                    return (
                      <article
                        key={ev.id}
                        className="bg-white rounded-2xl border border-somme-pebble overflow-hidden flex flex-col shadow-2xs hover:shadow-md transition"
                      >
                        {ev.image_url ? (
                          <div className="relative h-48 bg-slate-100 overflow-hidden">
                            <img
                              src={ev.image_url}
                              alt={ev.title}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-somme-sea/90 text-white text-[11px] font-bold">
                              {dateBadge}
                            </span>
                            {ev.is_free && (
                              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                                Gratuit
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="px-4 pt-4 flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-somme-sea/10 text-somme-sea text-[11px] font-bold">
                              {dateBadge}
                            </span>
                            {ev.is_free && (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                                Gratuit
                              </span>
                            )}
                          </div>
                        )}

                        <div className="p-4 flex-1 flex flex-col space-y-2.5">
                          <div className="flex items-start gap-1.5 text-xs font-bold text-somme-lagoon">
                            <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              {ev.commune_name}
                              {ev.venue_name ? ` — ${ev.venue_name}` : ""}
                            </span>
                          </div>

                          <h3 className="font-extrabold text-base text-slate-900 leading-snug">
                            {ev.title}
                          </h3>

                          {timeStr && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-600">
                              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{timeStr}</span>
                            </div>
                          )}

                          {ev.description && (
                            <ExpandableDescription text={ev.description} />
                          )}

                          {cats.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {cats.map((catName) => (
                                <span
                                  key={catName}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F3] border border-somme-pebble text-[11px] font-medium text-slate-700"
                                >
                                  <Tag className="w-2.5 h-2.5 text-slate-400" />
                                  {catName}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="pt-3 mt-auto border-t border-slate-100 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-slate-500 line-clamp-1">
                              {ev.is_free
                                ? "Entrée libre"
                                : ev.price_info || "Voir infos"}
                            </span>

                            {infoUrl && (
                              <a
                                href={infoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold text-somme-sea hover:underline shrink-0"
                              >
                                Plus d&apos;infos <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })
        )}

        {/* Encart appel à contribution locale */}
        <div className="bg-white rounded-2xl border border-somme-pebble p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-extrabold text-base text-somme-sea">
              Vous organisez un événement dans la Somme ?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Associations, mairies, comités des fêtes : signalez gratuitement vos manifestations locales pour les faire connaître dans le 80.
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold text-center transition shrink-0"
          >
            Proposer un événement
          </Link>
        </div>
      </div>
    </div>
  );
}
