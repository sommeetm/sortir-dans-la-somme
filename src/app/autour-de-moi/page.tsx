"use client";
import { ServiceHubBar } from "@/components/ServiceHubBar";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  ExternalLink,
  LocateFixed,
  Navigation,
  Share2,
  Sparkles,
  Tag,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  CommunePoint,
  REFERENCE_COMMUNES_80,
  downloadEventsIcs,
  estimateDriveMinutes,
  haversineKm,
} from "@/lib/somme-geo";

interface RadarEvent {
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
  latitude: number | null;
  longitude: number | null;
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

type TimeWindow = "today" | "weekend" | "7days" | "30days";
type SortMode = "distance" | "date";

const STORAGE_ORIGIN_KEY = "somme80_radar_origin_v1";
const STORAGE_BOOKMARKS_KEY = "somme80_carnet_ids_v1";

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

function addDaysIso(base: Date, days: number): string {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return getLocalIsoDate(copy);
}

function getWindowBounds(windowType: TimeWindow): { start: string; end: string } {
  const now = new Date();
  const today = getLocalIsoDate(now);

  if (windowType === "today") {
    return { start: today, end: today };
  }
  if (windowType === "weekend") {
    const day = now.getDay();
    const diffToFri = day === 0 ? -2 : 5 - day;
    const fri = new Date(now);
    fri.setDate(now.getDate() + diffToFri);
    const sun = new Date(fri);
    sun.setDate(fri.getDate() + 2);
    return { start: getLocalIsoDate(fri), end: getLocalIsoDate(sun) };
  }
  if (windowType === "7days") {
    return { start: today, end: addDaysIso(now, 7) };
  }
  return { start: today, end: addDaysIso(now, 30) };
}

function formatDateShort(startIso: string, endIso: string | null): string {
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("fr-FR", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };
  if (endIso && endIso !== startIso) {
    return `Du ${fmt(startIso)} au ${fmt(endIso)}`;
  }
  return fmt(startIso);
}

function formatTimeRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const s = start.slice(0, 5).replace(":", "h");
  if (!end) return `À partir de ${s}`;
  const e = end.slice(0, 5).replace(":", "h");
  return `${s} – ${e}`;
}

export default function AutourDeMoiPage() {
  const [events, setEvents] = useState<RadarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [origin, setOrigin] = useState<CommunePoint>({
    name: "Amiens",
    lat: 49.8941,
    lng: 2.2958,
  });
  const [communeQuery, setCommuneQuery] = useState("Amiens");
  const [radiusKm, setRadiusKm] = useState<number>(20);
  const [timeWindow, setTimeWindow] = useState<TimeWindow>("weekend");
  const [sortMode, setSortMode] = useState<SortMode>("distance");
  const [onlyFree, setOnlyFree] = useState(false);

  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const [copiedCarnet, setCopiedCarnet] = useState(false);

  // Restauration des préférences locales
  useEffect(() => {
    try {
      const rawOrigin = localStorage.getItem(STORAGE_ORIGIN_KEY);
      if (rawOrigin) {
        const parsed = JSON.parse(rawOrigin) as CommunePoint;
        if (parsed?.name && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) {
          setOrigin(parsed);
          setCommuneQuery(parsed.name);
        }
      }
      const rawBookmarks = localStorage.getItem(STORAGE_BOOKMARKS_KEY);
      if (rawBookmarks) {
        const ids = JSON.parse(rawBookmarks);
        if (Array.isArray(ids)) setSavedIds(ids);
      }
    } catch {
      // Ignorer erreurs de stockage privé
    }
  }, []);

  useEffect(() => {
    async function fetchUpcomingEvents() {
      setLoading(true);
      const today = getLocalIsoDate();
      const maxDate = addDaysIso(new Date(), 45);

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
          latitude,
          longitude,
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
        setEvents(data as unknown as RadarEvent[]);
      }
      setLoading(false);
    }

    fetchUpcomingEvents();
  }, []);

  // Fusion des communes repères + communes présentes en base avec coordonnées GPS
  const allCommunes = useMemo(() => {
    const map = new Map<string, CommunePoint>();
    for (const c of REFERENCE_COMMUNES_80) {
      map.set(c.name.toLowerCase(), c);
    }
    for (const ev of events) {
      if (
        ev.commune_name &&
        ev.commune_name !== "Somme" &&
        typeof ev.latitude === "number" &&
        typeof ev.longitude === "number"
      ) {
        const key = ev.commune_name.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            name: ev.commune_name.trim(),
            lat: ev.latitude,
            lng: ev.longitude,
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name, "fr")
    );
  }, [events]);

  const matchingCommunes = useMemo(() => {
    const q = communeQuery.trim().toLowerCase();
    if (!q || q === origin.name.toLowerCase()) return [];
    return allCommunes
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 7);
  }, [communeQuery, origin.name, allCommunes]);

  const selectCommune = (pt: CommunePoint) => {
    setOrigin(pt);
    setCommuneQuery(pt.name);
    setGeoError(null);
    try {
      localStorage.setItem(STORAGE_ORIGIN_KEY, JSON.stringify(pt));
    } catch {
      // Ignorer
    }
  };

  const handleGeolocate = () => {
    if (!("geolocation" in navigator)) {
      setGeoError("La géolocalisation n'est pas disponible sur ce navigateur.");
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt: CommunePoint = {
          name: "Ma position actuelle",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        selectCommune(pt);
        setGeoLoading(false);
      },
      () => {
        setGeoLoading(false);
        setGeoError(
          "Accès à la position refusé. Choisissez simplement votre commune ci-dessous."
        );
      },
      { timeout: 7000 }
    );
  };

  const toggleSaveEvent = (id: string) => {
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

  // Fallback coordonnées si un événement n'a pas de lat/lng mais correspond à une commune connue
  const communeLookup = useMemo(() => {
    const m = new Map<string, CommunePoint>();
    for (const c of allCommunes) {
      m.set(c.name.toLowerCase(), c);
    }
    return m;
  }, [allCommunes]);

  const nearbyEvents = useMemo(() => {
    const bounds = getWindowBounds(timeWindow);

    return events
      .map((ev) => {
        const fallback = communeLookup.get(ev.commune_name.trim().toLowerCase());
        const lat = ev.latitude ?? fallback?.lat ?? null;
        const lng = ev.longitude ?? fallback?.lng ?? null;
        const distanceKm =
          lat !== null && lng !== null
            ? haversineKm(origin.lat, origin.lng, lat, lng)
            : null;
        return { ...ev, distanceKm };
      })
      .filter((ev) => {
        if (onlySaved) return savedIds.includes(ev.id);
        if (ev.distanceKm === null || ev.distanceKm > radiusKm) return false;
        const end = ev.end_date || ev.start_date;
        if (ev.start_date > bounds.end || end < bounds.start) return false;
        if (onlyFree && !ev.is_free) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortMode === "distance") {
          const da = a.distanceKm ?? 999;
          const db = b.distanceKm ?? 999;
          if (Math.abs(da - db) > 0.5) return da - db;
        }
        return a.start_date.localeCompare(b.start_date);
      });
  }, [
    events,
    communeLookup,
    origin,
    radiusKm,
    timeWindow,
    onlyFree,
    sortMode,
    onlySaved,
    savedIds,
  ]);

  const savedEventsList = useMemo(
    () => events.filter((ev) => savedIds.includes(ev.id)),
    [events, savedIds]
  );

  const handleShareCarnet = async () => {
    if (savedEventsList.length === 0) return;
    const lines = savedEventsList.map((ev) => {
      const dateTxt = formatDateShort(ev.start_date, ev.end_date);
      const timeTxt = ev.start_time ? ` (${ev.start_time.slice(0, 5).replace(":", "h")})` : "";
      return `• ${ev.title} — ${ev.commune_name} • ${dateTxt}${timeTxt}`;
    });
    const message = `Mes idées de sorties dans la Somme :\n\n${lines.join(
      "\n"
    )}\n\nRepéré sur Sortir en Somme : ${window.location.href}`;

    try {
      await navigator.clipboard.writeText(message);
      setCopiedCarnet(true);
      setTimeout(() => setCopiedCarnet(false), 3000);
    } catch {
      alert(message);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3]">
      {/* En-tête Radar */}
      <div className="bg-somme-sea text-white">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Retour à l&apos;accueil
            </Link>

            <Link
              href="/ce-week-end"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Sélection ce week-end
            </Link>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold mb-3">
              <Compass className="w-3.5 h-3.5" /> Radar local • Somme (80)
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Autour de chez moi
            </h1>
            <p className="text-sm sm:text-base text-white/85 mt-1.5">
              Trouvez en 10 secondes les sorties à moins de {radiusKm} km de{" "}
              <span className="font-bold text-amber-300">{origin.name}</span>.
            </p>
          </div>
        </div>
      </div>

      {/* Panneau de contrôle du Radar */}
      <div className="max-w-6xl mx-auto px-4 pt-6 space-y-4">
        <div className="bg-white rounded-2xl border border-somme-pebble p-4 sm:p-5 space-y-4 shadow-2xs">
          {/* Ligne 1 : Commune de départ + Géolocalisation + Rayon */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-6 relative">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Votre commune de départ (Somme)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={communeQuery}
                  onChange={(e) => setCommuneQuery(e.target.value)}
                  placeholder="Ex. Montdidier, Albert, Abbeville, Corbie..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-somme-pebble text-sm font-medium text-slate-900 focus:outline-none focus:border-somme-sea"
                />
                <button
                  type="button"
                  onClick={handleGeolocate}
                  disabled={geoLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-somme-sea text-white text-xs font-bold hover:opacity-95 transition shrink-0 cursor-pointer disabled:opacity-60"
                  title="Utiliser ma position GPS"
                >
                  <LocateFixed className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {geoLoading ? "Localisation..." : "Autour de moi"}
                  </span>
                </button>
              </div>

              {matchingCommunes.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-white rounded-xl border border-somme-pebble shadow-lg overflow-hidden">
                  {matchingCommunes.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => selectCommune(c)}
                      className="w-full text-left px-3.5 py-2 text-sm text-slate-800 hover:bg-[#FAF8F3] font-medium flex items-center justify-between cursor-pointer"
                    >
                      <span>{c.name}</span>
                      <span className="text-[11px] text-slate-400">Choisir</span>
                    </button>
                  ))}
                </div>
              )}

              {geoError && (
                <p className="text-xs text-amber-700 mt-1.5">{geoError}</p>
              )}
            </div>

            <div className="lg:col-span-6">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Rayon de recherche autour de {origin.name}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 20, 30].map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => {
                      setOnlySaved(false);
                      setRadiusKm(km);
                    }}
                    className={`py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      radiusKm === km && !onlySaved
                        ? "bg-amber-500 text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    ≤ {km} km
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ligne 2 : Période, Tri et Gratuit */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: "today", label: "Aujourd'hui" },
                  { id: "weekend", label: "Ce week-end" },
                  { id: "7days", label: "7 prochains jours" },
                  { id: "30days", label: "30 jours" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOnlySaved(false);
                    setTimeWindow(item.id);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    timeWindow === item.id && !onlySaved
                      ? "bg-somme-sea text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setOnlyFree((p) => !p)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  onlyFree
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-700 border-somme-pebble hover:border-slate-400"
                }`}
              >
                {onlyFree ? "✓ Gratuit" : "Gratuit uniquement"}
              </button>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Trier les résultats"
                className="px-3 py-1.5 rounded-full text-xs font-bold bg-white border border-somme-pebble text-slate-700 cursor-pointer"
              >
                <option value="distance">Tri : Plus proche</option>
                <option value="date">Tri : Plus tôt</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bandeau Mon Carnet de sorties */}
        {savedIds.length > 0 && (
          <div className="bg-white rounded-2xl border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-extrabold text-sm shrink-0">
                {savedIds.length}
              </span>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                  Mon Carnet de sorties ({savedIds.length}{" "}
                  {savedIds.length > 1 ? "idées retenues" : "idée retenue"})
                </p>
                <p className="text-[11px] text-slate-500">
                  Exportez votre sélection dans votre agenda ou partagez-la sur WhatsApp.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setOnlySaved((p) => !p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  onlySaved
                    ? "bg-somme-sea text-white border-somme-sea"
                    : "bg-[#FAF8F3] text-somme-sea border-somme-pebble"
                }`}
              >
                {onlySaved ? "Voir tout le radar" : "Voir mon carnet"}
              </button>

              <button
                type="button"
                onClick={() => downloadEventsIcs(savedEventsList)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-somme-sea text-white text-xs font-bold hover:opacity-95 transition cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" /> Agenda (.ics)
              </button>

              <button
                type="button"
                onClick={handleShareCarnet}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition cursor-pointer"
              >
                {copiedCarnet ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Liste copiée
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" /> Partager
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Résultats du Radar */}
      <div className="max-w-6xl mx-auto px-4 py-7 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold text-somme-sea">
            {onlySaved
              ? `Votre sélection enregistrée (${nearbyEvents.length})`
              : `${nearbyEvents.length} ${
                  nearbyEvents.length > 1 ? "sorties trouvées" : "sortie trouvée"
                } dans un rayon de ${radiusKm} km`}
          </h2>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-somme-pebble p-12 text-center text-sm text-slate-500">
            Calcul des distances autour de {origin.name}...
          </div>
        ) : nearbyEvents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-somme-pebble p-10 text-center space-y-3">
            <p className="text-base font-bold text-slate-800">
              Aucune sortie dans ce rayon sur cette période.
            </p>
            <p className="text-sm text-slate-500">
              Essayez d&apos;élargir le radar à 30 km ou d&apos;afficher les 30 prochains jours.
            </p>
            <div className="pt-2 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOnlySaved(false);
                  setRadiusKm(30);
                  setTimeWindow("30days");
                  setOnlyFree(false);
                }}
                className="px-4 py-2 rounded-xl bg-somme-sea text-white text-xs font-bold hover:opacity-95 transition cursor-pointer"
              >
                Élargir à 30 km / 30 jours
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
            {nearbyEvents.map((ev) => {
              const timeStr = formatTimeRange(ev.start_time, ev.end_time);
              const dateLabel = formatDateShort(ev.start_date, ev.end_date);
              const isSaved = savedIds.includes(ev.id);
              const infoUrl = ev.official_url || ev.source_url;
              const distRounded =
                ev.distanceKm !== null ? Math.round(ev.distanceKm) : null;
              const driveMin =
                ev.distanceKm !== null
                  ? estimateDriveMinutes(ev.distanceKm)
                  : null;
              const cats =
                ev.event_categories
                  ?.map((ec) => ec.categories?.name)
                  .filter(Boolean) || [];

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
                        {dateLabel}
                      </span>
                      {distRounded !== null && (
                        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 text-somme-sea text-[11px] font-extrabold shadow-xs">
                          <Navigation className="w-3 h-3 text-amber-500" />
                          {distRounded === 0
                            ? "Sur place"
                            : `${distRounded} km • ~${driveMin} min`}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSaveEvent(ev.id)}
                        aria-label="Enregistrer dans mon carnet"
                        className={`absolute top-3 right-3 p-2 rounded-xl shadow-xs transition cursor-pointer ${
                          isSaved
                            ? "bg-amber-500 text-white"
                            : "bg-white/90 text-slate-700 hover:bg-white"
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="px-4 pt-4 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2.5 py-1 rounded-lg bg-somme-sea/10 text-somme-sea text-[11px] font-bold">
                          {dateLabel}
                        </span>
                        {distRounded !== null && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold">
                            <Navigation className="w-3 h-3 text-amber-500" />
                            {distRounded === 0
                              ? "Sur place"
                              : `${distRounded} km • ~${driveMin} min`}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSaveEvent(ev.id)}
                        aria-label="Enregistrer dans mon carnet"
                        className={`p-1.5 rounded-lg border transition cursor-pointer ${
                          isSaved
                            ? "bg-amber-500 text-white border-amber-500"
                            : "bg-white text-slate-600 border-somme-pebble hover:border-slate-400"
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  )}

                  <div className="p-4 flex-1 flex flex-col space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-somme-lagoon">
                        {ev.commune_name}
                        {ev.venue_name ? ` — ${ev.venue_name}` : ""}
                      </span>
                      {ev.is_free && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold shrink-0">
                          Gratuit
                        </span>
                      )}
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

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            downloadEventsIcs(
                              [ev],
                              `${ev.slug || "sortie-somme"}.ics`
                            )
                          }
                          title="Ajouter cette sortie à mon agenda"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-somme-sea transition cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5" /> + Agenda
                        </button>

                        {infoUrl && (
                          <a
                            href={infoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-somme-sea hover:underline"
                          >
                            Plus d&apos;infos <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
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
