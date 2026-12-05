"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { EventItem } from "@/lib/supabase";

interface EventMapProps {
  events: EventItem[];
  basePath?: string;
  singleEventMode?: boolean;
}

const communeCoordsCache = new Map<string, [number, number] | null>();

function normalizeCommuneName(raw?: string): string {
  if (!raw) return "";
  return raw
    .replace(/\([^)]*\)/g, "")
    .replace(/\b(cedex|somme|80)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function resolveCommuneCoords(communeName?: string): Promise<[number, number] | null> {
  const cleaned = normalizeCommuneName(communeName);
  if (!cleaned) return null;

  const key = cleaned.toLowerCase();
  if (communeCoordsCache.has(key)) {
    return communeCoordsCache.get(key) ?? null;
  }

  try {
    const url = `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(
      cleaned
    )}&codeDepartement=80&fields=nom,centre&boost=population&limit=3`;
    const res = await fetch(url);
    if (!res.ok) {
      communeCoordsCache.set(key, null);
      return null;
    }
    const list: Array<{ nom?: string; centre?: { coordinates?: [number, number] } }> =
      await res.json();
    const coords = list[0]?.centre?.coordinates;
    if (Array.isArray(coords) && coords.length === 2) {
      // geo.api.gouv.fr renvoie [lon, lat] -> Leaflet attend [lat, lon]
      const latLon: [number, number] = [coords[1], coords[0]];
      communeCoordsCache.set(key, latLon);
      return latLon;
    }
  } catch {
    // ignore
  }

  communeCoordsCache.set(key, null);
  return null;
}

export default function EventMap({
  events,
  basePath = "",
  singleEventMode = false,
}: EventMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const [resolvedEvents, setResolvedEvents] = useState<EventItem[]>(events);

  useEffect(() => {
    let cancelled = false;

    async function hydrateMissingCoords() {
      const enriched = await Promise.all(
        events.map(async (ev) => {
          const hasLat = typeof ev.latitude === "number" && !Number.isNaN(ev.latitude);
          const hasLon = typeof ev.longitude === "number" && !Number.isNaN(ev.longitude);
          if (hasLat && hasLon) return ev;

          const coords = await resolveCommuneCoords(ev.commune_name);
          if (!coords) return ev;

          return {
            ...ev,
            latitude: coords[0],
            longitude: coords[1],
            is_exact_location: false,
          };
        })
      );

      if (!cancelled) {
        setResolvedEvents(enriched);
      }
    }

    hydrateMissingCoords();
    return () => {
      cancelled = true;
    };
  }, [events]);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const firstValid = resolvedEvents.find(
      (e) => typeof e.latitude === "number" && typeof e.longitude === "number"
    );

    const initialCenter: [number, number] =
      singleEventMode && firstValid
        ? [firstValid.latitude!, firstValid.longitude!]
        : [49.98, 2.15];

    const initialZoom =
      singleEventMode && firstValid
        ? firstValid.is_exact_location
          ? 14
          : 12
        : 9;

    const map = L.map(mapRef.current, {
      scrollWheelZoom: !singleEventMode,
    }).setView(initialCenter, initialZoom);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, [singleEventMode]);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;

    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    const validEvents = resolvedEvents.filter(
      (e) => typeof e.latitude === "number" && typeof e.longitude === "number"
    );

    if (singleEventMode && validEvents.length === 1) {
      const ev = validEvents[0];
      map.setView(
        [ev.latitude!, ev.longitude!],
        ev.is_exact_location ? 14 : 12
      );
    }

    validEvents.forEach((ev) => {
      const marker = L.circleMarker([ev.latitude!, ev.longitude!], {
        radius: singleEventMode ? 10 : 9,
        fillColor: ev.is_featured ? "#D97706" : "#1B4965",
        color: "#ffffff",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      }).addTo(map);

      const dateFormatted = new Date(ev.start_date).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
      });

      const precisionNote = ev.is_exact_location
        ? ""
        : `<div style="font-size:11px;color:#64748b;margin-top:2px;">Localisation centrée sur la commune</div>`;

      const venueLine = [ev.venue_name, ev.address]
        .filter(Boolean)
        .join(" • ");

      const detailLink = singleEventMode
        ? ""
        : `<a href="${basePath}/evenement?slug=${encodeURIComponent(ev.slug)}"
             style="display:inline-block;margin-top:8px;padding:5px 10px;background:#1B4965;color:#fff;border-radius:6px;text-decoration:none;font-size:12px;font-weight:600;">
            Voir la fiche →
          </a>`;

      marker.bindPopup(`
        <div style="min-width:200px;font-family:sans-serif;">
          <div style="font-size:11px;font-weight:600;color:#3D7A8A;text-transform:uppercase;">${ev.commune_name}</div>
          <div style="font-weight:700;font-size:14px;margin:3px 0;color:#0f172a;">${ev.title}</div>
          ${
            singleEventMode && venueLine
              ? `<div style="font-size:12px;color:#334155;margin-bottom:2px;">📍 ${venueLine}</div>`
              : `<div style="font-size:12px;color:#475569;">📅 ${dateFormatted}</div>`
          }
          ${precisionNote}
          ${detailLink}
        </div>
      `);
    });
  }, [resolvedEvents, basePath, singleEventMode]);

  const geolocatedCount = resolvedEvents.filter(
    (e) => typeof e.latitude === "number" && typeof e.longitude === "number"
  ).length;

  const singleEvent = singleEventMode ? resolvedEvents[0] : null;
  const singleLocationText = singleEvent
    ? [singleEvent.venue_name, singleEvent.address, singleEvent.commune_name]
        .filter(Boolean)
        .join(" • ")
    : "";

  return (
    <div className="relative rounded-2xl overflow-hidden border border-somme-pebble shadow-sm bg-white">
      <div
        ref={mapRef}
        className={
          singleEventMode ? "w-full h-[250px] sm:h-[290px] z-10" : "w-full h-[420px] z-10"
        }
      />
      <div className="px-4 py-2.5 bg-white border-t border-somme-pebble text-xs text-slate-500 flex flex-wrap justify-between gap-2">
        {singleEventMode ? (
          <span>
            <strong>{singleLocationText}</strong>
            {singleEvent && !singleEvent.is_exact_location
              ? " (centre de la commune)"
              : ""}
          </span>
        ) : (
          <span>
            <strong>{geolocatedCount}</strong> événement(s) géolocalisé(s) dans la Somme
          </span>
        )}
        <span>Données cartographiques © OpenStreetMap</span>
      </div>
    </div>
  );
}
