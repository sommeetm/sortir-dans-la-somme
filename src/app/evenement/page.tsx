"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  Tag,
  ExternalLink,
  Share2,
  Navigation,
  Info,
} from "lucide-react";
import { supabase, EventItem } from "@/lib/supabase";

const EventMap = dynamic(() => import("@/components/EventMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[250px] sm:h-[290px] rounded-2xl bg-[#FAF6EE] border border-somme-pebble animate-pulse flex items-center justify-center text-xs text-slate-500">
      Chargement de la carte...
    </div>
  ),
});

const SHARE_WORKER_URL = "https://og-somme.somme-etm.workers.dev";

function formatFullDateRange(startStr: string, endStr: string): string {
  const start = new Date(`${String(startStr || "").slice(0, 10)}T12:00:00`);
  const end = new Date(`${String(endStr || "").slice(0, 10)}T12:00:00`);
  const fmt = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (!startStr || !endStr || startStr === endStr) {
    return fmt.format(start);
  }
  return `Du ${fmt.format(start)} au ${fmt.format(end)}`;
}

function EventDetailContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || "";

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function fetchEvent() {
      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from("events")
        .select(`
          *,
          event_categories (
            categories ( id, slug, name )
          )
        `)
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

      if (error || !data) {
        setNotFound(true);
      } else {
        setEvent(data as EventItem);
      }
      setLoading(false);
    }

    fetchEvent();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">
        Chargement de l’événement...
      </div>
    );
  }

  if (notFound || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-somme-pebble p-10 shadow-2xs">
          <h1 className="text-xl font-bold text-slate-900">Événement introuvable</h1>
          <p className="text-slate-600 text-sm mt-2">
            Cet événement n’est plus disponible ou le lien est invalide.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 mt-6 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" /> Retour à l’agenda
          </Link>
        </div>
      </div>
    );
  }

  const extEvent = event as EventItem & {
    price_info?: string | null;
    price_min?: number | null;
    schedule_details?: string | null;
  };

  const categoryNames =
    event.event_categories
      ?.map((ec) => {
        const rel = ec.categories as { name?: string } | Array<{ name?: string }> | undefined;
        return Array.isArray(rel) ? rel[0]?.name : rel?.name;
      })
      .filter(Boolean) || [];

  const hasCoords =
    typeof event.latitude === "number" &&
    typeof event.longitude === "number" &&
    !Number.isNaN(event.latitude) &&
    !Number.isNaN(event.longitude);

  const canShowMap = hasCoords || Boolean(event.commune_name?.trim());

  const itineraryTarget = hasCoords
    ? `${event.latitude},${event.longitude}`
    : encodeURIComponent(
        `${event.venue_name || ""} ${event.address || ""} ${event.commune_name} Somme France`.trim()
      );

  const itineraryUrl = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${itineraryTarget}`
    : `https://www.google.com/maps/search/?api=1&query=${itineraryTarget}`;

  const ogShareUrl = `${SHARE_WORKER_URL}?slug=${encodeURIComponent(event.slug)}`;

  const facebookShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    ogShareUrl
  )}`;

  const tariffText =
    (typeof extEvent.price_info === "string" && extEvent.price_info.trim()) ||
    (typeof event.price_details === "string" && event.price_details.trim()) ||
    (event.is_free === true
      ? "Gratuit"
      : typeof extEvent.price_min === "number" && extEvent.price_min > 0
        ? `À partir de ${extEvent.price_min} €`
        : "Tarif non précisé");

  return (
    <div className="bg-gradient-to-b from-sky-100/60 via-[#FBF7EE] to-[#F6F3EC] min-h-full">
      <div className="max-w-4xl mx-auto px-4 py-7 sm:py-9">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-somme-sea hover:text-somme-lagoon bg-white/90 hover:bg-white border border-somme-pebble px-3.5 py-2 rounded-xl shadow-2xs transition mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Retour à l’agenda de la Somme
        </Link>

        <article className="bg-white rounded-2xl border border-somme-pebble overflow-hidden shadow-xs">
          {event.image_url && (
            <div className="h-64 sm:h-80 w-full bg-[#FAF6EE] border-b border-somme-pebble/70 overflow-hidden">
              <img
                src={event.image_url}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-somme-lagoon bg-sky-50 border border-sky-200/70 px-3 py-1 rounded-full">
                <MapPin className="w-3.5 h-3.5" /> {event.commune_name}
              </span>

              {categoryNames.map((name, idx) => (
                <span
                  key={`${name}-${idx}`}
                  className="text-xs font-semibold text-somme-sea bg-[#FAF6EE] border border-somme-pebble px-3 py-1 rounded-full"
                >
                  {name}
                </span>
              ))}

              {event.is_free === true && (
                <span className="text-xs font-semibold text-white bg-somme-marsh px-3 py-1 rounded-full shadow-2xs">
                  Gratuit
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {event.title}
            </h1>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF6EE] p-4 sm:p-5 rounded-2xl border border-somme-pebble text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-900">Dates</div>
                  <div className="text-slate-600 mt-0.5">
                    {formatFullDateRange(event.start_date, event.end_date)}
                  </div>
                </div>
              </div>

              {(event.start_time || event.end_time || extEvent.schedule_details) && (
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-somme-lagoon mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-slate-900">Horaires</div>
                    <div className="text-slate-600 mt-0.5">
                      {event.start_time && event.end_time
                        ? `${event.start_time.slice(0, 5)} – ${event.end_time.slice(0, 5)}`
                        : event.start_time
                          ? `À partir de ${event.start_time.slice(0, 5)}`
                          : extEvent.schedule_details}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-somme-marsh mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-900">Lieu</div>
                  <div className="text-slate-600 mt-0.5">
                    {[event.venue_name, event.address, event.commune_name]
                      .filter(Boolean)
                      .join(" • ")}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Tag className="w-4 h-4 text-somme-sea mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-900">Tarifs</div>
                  <div className="text-slate-600 mt-0.5">{tariffText}</div>
                </div>
              </div>
            </div>

            {event.description && (
              <div className="mt-6 prose prose-slate max-w-none text-slate-700 whitespace-pre-line leading-relaxed">
                {event.description}
              </div>
            )}

            {canShowMap && (
              <div className="mt-7">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-2.5">
                  <MapPin className="w-4 h-4 text-somme-sea" /> Localisation sur la carte
                </h2>
                <EventMap events={[event]} singleEventMode />
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-somme-pebble flex flex-wrap gap-3">
              <a
                href={itineraryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-somme-sea hover:bg-somme-lagoon text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition shadow-2xs"
              >
                <Navigation className="w-4 h-4" /> Voir l’itinéraire
              </a>

              {event.official_url && (
                <a
                  href={event.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#FAF6EE] hover:bg-amber-50 text-slate-800 border border-somme-pebble hover:border-amber-300 font-semibold px-5 py-2.5 rounded-xl text-sm transition"
                >
                  <ExternalLink className="w-4 h-4 text-somme-sea" /> Site officiel / Source
                </a>
              )}

              <a
                href={facebookShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition sm:ml-auto shadow-2xs"
              >
                <Share2 className="w-4 h-4" /> Partager sur Facebook
              </a>
            </div>

            <div className="mt-6 bg-[#FAF6EE] border border-somme-pebble/80 rounded-xl p-3.5 text-xs text-slate-600 flex items-start gap-2">
              <Info className="w-4 h-4 text-somme-lagoon shrink-0 mt-0.5" />
              <span>
                Information vérifiée auprès de la source d’origine. Avant de vous déplacer, nous vous
                recommandons de vérifier les éventuels changements de dernière minute auprès de
                l’organisateur.
              </span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

export default function EventDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">
          Chargement...
        </div>
      }
    >
      <EventDetailContent />
    </Suspense>
  );
}
