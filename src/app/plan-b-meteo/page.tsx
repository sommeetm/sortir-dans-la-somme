"use client";
import { ServiceHubBar } from "@/components/ServiceHubBar";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudRain,
  Compass,
  ExternalLink,
  MapPin,
  Sparkles,
  Sun,
  Tag,
  Umbrella,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  CityForecast,
  SettingType,
  WEATHER_CITIES_80,
  classifyEventSetting,
  describeWmoCode,
  fetchSommeCitiesForecast,
} from "@/lib/somme-weather";
import { classifySector, fetchDynamicCommuneSectorMap } from "@/lib/somme-sectors";

interface WeatherEvent {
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

type DayChoice = "today" | "tomorrow" | "weekend";
type ModeChoice = "auto" | "indoor" | "outdoor" | "all";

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

function getTargetRange(choice: DayChoice): {
  start: string;
  end: string;
  label: string;
} {
  const now = new Date();
  if (choice === "today") {
    const iso = getLocalIsoDate(now);
    return { start: iso, end: iso, label: "Aujourd'hui" };
  }
  if (choice === "tomorrow") {
    const t = new Date(now);
    t.setDate(now.getDate() + 1);
    const iso = getLocalIsoDate(t);
    return { start: iso, end: iso, label: "Demain" };
  }
  const day = now.getDay();
  const diffToFri = day === 0 ? -2 : 5 - day;
  const fri = new Date(now);
  fri.setDate(now.getDate() + diffToFri);
  const sun = new Date(fri);
  sun.setDate(fri.getDate() + 2);
  return {
    start: getLocalIsoDate(fri),
    end: getLocalIsoDate(sun),
    label: "Ce week-end",
  };
}

function formatTimeRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const s = start.slice(0, 5).replace(":", "h");
  if (!end) return `À partir de ${s}`;
  const e = end.slice(0, 5).replace(":", "h");
  return `${s} – ${e}`;
}

export default function PlanBMeteoPage() {
  const [forecasts, setForecasts] = useState<CityForecast[]>([]);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const [events, setEvents] = useState<WeatherEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [sectorMap, setSectorMap] = useState<Record<string, string>>({});

  const [selectedCityId, setSelectedCityId] = useState<string>("amiens");
  const [dayChoice, setDayChoice] = useState<DayChoice>("weekend");
  const [modeChoice, setModeChoice] = useState<ModeChoice>("auto");

  const range = useMemo(() => getTargetRange(dayChoice), [dayChoice]);

  useEffect(() => {
    fetchDynamicCommuneSectorMap().then(setSectorMap);
    fetchSommeCitiesForecast()
      .then(setForecasts)
      .catch(() => setForecasts([]))
      .finally(() => setWeatherLoading(false));
  }, []);

  useEffect(() => {
    async function loadEvents() {
      setEventsLoading(true);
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
        .lte("start_date", range.end)
        .or(
          `end_date.gte.${range.start},and(end_date.is.null,start_date.gte.${range.start})`
        )
        .order("start_date", { ascending: true });

      if (!error && data) {
        setEvents(data as unknown as WeatherEvent[]);
      }
      setEventsLoading(false);
    }

    loadEvents();
  }, [range.start, range.end]);

  const activeCityForecast = useMemo(() => {
    return (
      forecasts.find((f) => f.city.id === selectedCityId) ?? forecasts[0] ?? null
    );
  }, [forecasts, selectedCityId]);

  const targetDaily = useMemo(() => {
    if (!activeCityForecast) return null;
    const match = activeCityForecast.daily.find(
      (d) => d.date >= range.start && d.date <= range.end
    );
    return match ?? activeCityForecast.daily[0] ?? null;
  }, [activeCityForecast, range.start, range.end]);

  const weatherSummary = useMemo(() => {
    if (!targetDaily) {
      return {
        label: "Météo locale",
        emoji: "⛅",
        isWetOrCold: true,
        recommended: "indoor" as const,
      };
    }
    const info = describeWmoCode(targetDaily.weatherCode);
    const rainy = info.isWetOrCold || targetDaily.precipProbMax >= 50;
    return {
      ...info,
      isWetOrCold: rainy,
      recommended: rainy ? ("indoor" as const) : ("outdoor" as const),
    };
  }, [targetDaily]);

  const effectiveSetting: "indoor" | "outdoor" | "all" =
    modeChoice === "auto" ? weatherSummary.recommended : modeChoice;

  const selectedCityObj =
    WEATHER_CITIES_80.find((c) => c.id === selectedCityId) ??
    WEATHER_CITIES_80.find((c) => c.id === "amiens") ??
    WEATHER_CITIES_80[0];

  const filteredEvents = useMemo(() => {
    return events
      .map((ev) => {
        const categoryNames =
          ev.event_categories
            ?.map((ec) => ec.categories?.name)
            .filter((n): n is string => Boolean(n)) || [];
        const setting: SettingType = classifyEventSetting({
          title: ev.title,
          description: ev.description,
          venue_name: ev.venue_name,
          categoryNames,
        });
        const sectorId = classifySector(ev.commune_name, null, sectorMap);
        return { ...ev, categoryNames, setting, sectorId };
      })
      .filter((ev) => {
        if (effectiveSetting === "indoor" && ev.setting === "outdoor") return false;
        if (effectiveSetting === "outdoor" && ev.setting === "indoor") return false;
        return true;
      })
      .sort((a, b) => {
        const aLocal = a.sectorId === selectedCityObj.sectorId ? 0 : 1;
        const bLocal = b.sectorId === selectedCityObj.sectorId ? 0 : 1;
        if (aLocal !== bLocal) return aLocal - bLocal;
        return a.start_date.localeCompare(b.start_date);
      });
  }, [events, effectiveSetting, sectorMap, selectedCityObj.sectorId]);

  return (
    <div className="min-h-screen bg-[#FAF8F3]">
      {/* En-tête Plan B Météo */}
      <div className="bg-somme-sea text-white">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Retour à l&apos;accueil
            </Link>

            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href="/autour-de-moi"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
              >
                <Compass className="w-3.5 h-3.5" /> Autour de chez moi
              </Link>
              <Link
                href="/ce-week-end"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Ce week-end
              </Link>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold mb-3">
                <Umbrella className="w-3.5 h-3.5" /> Plan B Météo • 15 villes repères du 80
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Sortir au sec ou au grand air ?
              </h1>
              <p className="text-sm sm:text-base text-white/85 mt-1.5">
                On adapte automatiquement les idées de sorties à la météo réelle dans la Somme.
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-white/10 p-1.5 rounded-xl self-start">
              {(
                [
                  { id: "today", label: "Aujourd'hui" },
                  { id: "tomorrow", label: "Demain" },
                  { id: "weekend", label: "Ce week-end" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDayChoice(item.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    dayChoice === item.id
                      ? "bg-amber-500 text-white shadow-xs"
                      : "text-white/85 hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bandeau des 15 villes repères + Conseil Météo */}
      <div className="max-w-6xl mx-auto px-4 pt-6 space-y-4">
        <div className="bg-white rounded-2xl border border-somme-pebble p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
              1. Choisissez votre ville repère dans la Somme
            </span>
            {targetDaily && (
              <span className="text-xs font-bold text-somme-sea">
                {selectedCityObj.name} ({range.label}) : {weatherSummary.emoji}{" "}
                {weatherSummary.label} • {targetDaily.tempMin}° / {targetDaily.tempMax}°C
                • Pluie {targetDaily.precipProbMax}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {WEATHER_CITIES_80.map((city) => {
              const cityFc = forecasts.find((f) => f.city.id === city.id);
              const dayFc =
                cityFc?.daily.find(
                  (d) => d.date >= range.start && d.date <= range.end
                ) ?? cityFc?.daily[0];
              const wInfo = dayFc ? describeWmoCode(dayFc.weatherCode) : null;
              const isSelected = city.id === selectedCityId;

              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => setSelectedCityId(city.id)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    isSelected
                      ? "bg-somme-sea text-white border-somme-sea shadow-xs"
                      : "bg-[#FAF8F3] text-slate-800 border-somme-pebble hover:border-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold truncate">
                      {city.name}
                    </span>
                    <span className="text-base shrink-0">
                      {weatherLoading ? "…" : wInfo?.emoji ?? "⛅"}
                    </span>
                  </div>
                  <div
                    className={`mt-1 text-[11px] font-semibold ${
                      isSelected ? "text-white/85" : "text-slate-500"
                    }`}
                  >
                    {dayFc
                      ? `${dayFc.tempMin}° / ${dayFc.tempMax}°C`
                      : "Prévisions"}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Conseil automatique + Bascule Au sec / Plein air */}
          <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                {weatherSummary.recommended === "indoor" ? (
                  <CloudRain className="w-5 h-5" />
                ) : (
                  <Sun className="w-5 h-5" />
                )}
              </span>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                  {weatherSummary.recommended === "indoor"
                    ? `Conseil météo à ${selectedCityObj.name} : privilégiez les sorties à l'abri`
                    : `Conseil météo à ${selectedCityObj.name} : temps favorable au plein air`}
                </p>
                <p className="text-[11px] text-slate-500">
                  Les sorties du secteur de {selectedCityObj.name} remontent en tête de liste.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: "auto", label: "Recommandé" },
                  { id: "indoor", label: "🏛️ Au sec" },
                  { id: "outdoor", label: "🌿 Plein air" },
                  { id: "all", label: "Tout voir" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModeChoice(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    modeChoice === tab.id
                      ? "bg-amber-500 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Liste des sorties filtrées selon la météo */}
      <div className="max-w-6xl mx-auto px-4 py-7 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold text-somme-sea">
            {filteredEvents.length}{" "}
            {filteredEvents.length > 1 ? "idées adaptées" : "idée adaptée"} •{" "}
            {effectiveSetting === "indoor"
              ? "À l'abri / En intérieur"
              : effectiveSetting === "outdoor"
              ? "Au grand air"
              : "Toutes configurations"}
          </h2>
        </div>

        {eventsLoading ? (
          <div className="bg-white rounded-2xl border border-somme-pebble p-12 text-center text-sm text-slate-500">
            Sélection des sorties selon la météo dans la Somme...
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-somme-pebble p-10 text-center space-y-3">
            <p className="text-base font-bold text-slate-800">
              Aucune sortie classée dans ce mode sur ce créneau.
            </p>
            <button
              type="button"
              onClick={() => setModeChoice("all")}
              className="px-4 py-2 rounded-xl bg-somme-sea text-white text-xs font-bold hover:opacity-95 transition cursor-pointer"
            >
              Afficher toutes les sorties du créneau
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
            {filteredEvents.map((ev) => {
              const timeStr = formatTimeRange(ev.start_time, ev.end_time);
              const infoUrl = ev.official_url || ev.source_url;
              const settingBadge =
                ev.setting === "indoor"
                  ? "🏛️ À l'abri"
                  : ev.setting === "outdoor"
                  ? "🌿 Plein air"
                  : "⛅ Mixte";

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
                        {settingBadge}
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
                        {settingBadge}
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

                    <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(ev.start_date + "T12:00:00").toLocaleDateString(
                          "fr-FR",
                          { weekday: "short", day: "numeric", month: "short" }
                        )}
                      </span>
                      {timeStr && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {timeStr}
                        </span>
                      )}
                    </div>

                    {ev.description && (
                      <ExpandableDescription text={ev.description} />
                    )}

                    {ev.categoryNames.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {ev.categoryNames.map((catName) => (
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
        )}
      </div>
    </div>
  );
}
