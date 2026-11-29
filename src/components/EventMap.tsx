"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { EventItem } from "@/lib/supabase";

interface EventMapProps {
  events: EventItem[];
  basePath?: string;
  singleEventMode?: boolean;
}

export default function EventMap({
  events,
  basePath = "",
  singleEventMode = false,
}: EventMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const firstValid = events.find(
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

    // Nettoyage des anciens marqueurs
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    const validEvents = events.filter(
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
  }, [events, basePath, singleEventMode]);

  const geolocatedCount = events.filter(
    (e) => typeof e.latitude === "number" && typeof e.longitude === "number"
  ).length;

  const singleEvent = singleEventMode ? events[0] : null;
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
