"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { EventItem } from "@/lib/supabase";

interface EventMapProps {
  events: EventItem[];
  basePath?: string;
}

export default function EventMap({ events, basePath = "" }: EventMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    // Centrage sur le département de la Somme (entre Amiens et la Baie de Somme)
    const map = L.map(mapRef.current).setView([49.98, 2.15], 9);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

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

    validEvents.forEach((ev) => {
      const marker = L.circleMarker([ev.latitude!, ev.longitude!], {
        radius: 9,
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

      marker.bindPopup(`
        <div style="min-width:200px;font-family:sans-serif;">
          <div style="font-size:11px;font-weight:600;color:#3D7A8A;text-transform:uppercase;">${ev.commune_name}</div>
          <div style="font-weight:700;font-size:14px;margin:3px 0;color:#0f172a;">${ev.title}</div>
          <div style="font-size:12px;color:#475569;">📅 ${dateFormatted}</div>
          ${precisionNote}
          <a href="${basePath}/evenement?slug=${encodeURIComponent(ev.slug)}"
             style="display:inline-block;margin-top:8px;padding:5px 10px;background:#1B4965;color:#fff;border-radius:6px;text-decoration:none;font-size:12px;font-weight:600;">
            Voir la fiche →
          </a>
        </div>
      `);
    });
  }, [events, basePath]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-somme-pebble shadow-sm bg-white">
      <div ref={mapRef} className="w-full h-[420px] z-10" />
      <div className="px-4 py-2.5 bg-white border-t border-somme-pebble text-xs text-slate-500 flex flex-wrap justify-between gap-2">
        <span>
          <strong>{events.filter((e) => e.latitude && e.longitude).length}</strong> événement(s) géolocalisé(s) dans la Somme
        </span>
        <span>Données cartographiques © OpenStreetMap</span>
      </div>
    </div>
  );
}
