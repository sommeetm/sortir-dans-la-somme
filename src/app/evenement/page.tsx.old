"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  Info,
  MapPin,
  Navigation,
  Share2,
  Tag,
  User,
  AlertCircle,
} from "lucide-react";
import { supabase, EventItem } from "@/lib/supabase";

type EventWithTariff = EventItem & {
  price_info?: string | null;
  price_min?: number | null;
};

type TariffDetailKind = "price" | "info" | "none";

interface TariffDetailDisplay {
  kind: TariffDetailKind;
  text: string;
}

function cleanTariffText(raw: string): string {
  return raw
    .replace(/^\s*fr\b[:\s-]*/i, "")
    .replace(/\s+/g, " ")
    .replace(/\s*\|\s*/g, " • ")
    .trim();
}

function cleanScheduleDetails(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .replace(/\s*\(JSON-LD\)/gi, "")
    .replace(/\s*\(page officielle\)/gi, "")
    .replace(/^Source page officielle\s*-?\s*/i, "")
    .replace(/\s+/g, " ")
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
  if (!text || text.length > 42) return false;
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

function resolveTariffDetail(event: EventWithTariff): TariffDetailDisplay {
  const raw =
    (typeof event.price_info === "string" && event.price_info.trim()) ||
    (typeof event.price_details === "string" && event.price_details.trim()) ||
    "";

  const cleaned = cleanTariffText(raw);

  if (cleaned && isShortCleanPrice(cleaned)) {
    return { kind: "price", text: cleaned };
  }

  if (event.is_free === true) {
    return { kind: "price", text: "Gratuit / Entrée libre" };
  }

  if (
    typeof event.price_min === "number" &&
    Number.isFinite(event.price_min) &&
    event.price_min > 0
  ) {
    return { kind: "price", text: `À partir de ${event.price_min} €` };
  }

  if (cleaned) {
    const isWebMenuNoise =
      /billetterie agendas|plans des salles|visitez le|production exclusive|en savoir plus|venir a/i.test(
        cleaned
      );

    if (isWebMenuNoise) {
      return {
        kind: "info",
        text: event.official_url
          ? "Tarifs et billetterie à consulter sur le site officiel"
          : "Conditions tarifaires à vérifier auprès de l’organisateur",
      };
    }

    const minAmount = extractMinEuroAmount(cleaned);
    if (minAmount && cleaned.length > 90) {
      return {
        kind: "info",
        text: `Tarifs à partir de ${minAmount} € — ${cleaned.slice(0, 140).trimEnd()}…`,
      };
    }

    const bounded = cleaned.length > 220 ? `${cleaned.slice(0, 217).trimEnd()}…` : cleaned;
    return { kind: "info", text: bounded };
  }

  return { kind: "none", text: "Tarif non communiqué" };
}

function EventDetailContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");
  const [event, setEvent] = useState<EventWithTariff | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }

    async function fetchEvent() {
      const { data } = await supabase
        .from("events")
        .select(`
          *,
          event_categories (
            categories ( id, slug, name )
          )
        `)
        .eq("slug", slug)
        .eq("status", "published")
        .single();

      if (data) setEvent(data as EventWithTariff);
      setLoading(false);
    }

    fetchEvent();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">
        Chargement de la fiche événement...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-800">
          Événement introuvable ou non publié.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-somme-sea font-medium mt-4 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Retour à l’agenda de la Somme
        </Link>
      </div>
    );
  }

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const facebookShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}`;

  const mapsDestination =
    event.latitude && event.longitude
      ? `${event.latitude},${event.longitude}`
      : encodeURIComponent(`${event.address || ""} ${event.commune_name} Somme`);
  const itineraryUrl = `https://www.google.com/maps/dir/?api=1&destination=${mapsDestination}`;

  const tariff = resolveTariffDetail(event);
  const cleanedSchedule = cleanScheduleDetails(event.schedule_details);
  const hasDescription =
    typeof event.description === "string" && event.description.trim().length > 0;

  const offerPrice =
    event.is_free === true
      ? 0
      : typeof event.price_min === "number" &&
          Number.isFinite(event.price_min) &&
          event.price_min > 0
        ? event.price_min
        : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    startDate: event.start_time ? `${event.start_date}T${event.start_time}` : event.start_date,
    endDate: event.end_time ? `${event.end_date}T${event.end_time}` : event.end_date,
    eventStatus: "https://schema.org/EventScheduled",
    isAccessibleForFree: event.is_free === true ? true : undefined,
    offers:
      offerPrice !== undefined || event.official_url
        ? {
            "@type": "Offer",
            price: offerPrice,
            priceCurrency: offerPrice !== undefined ? "EUR" : undefined,
            url: event.official_url || undefined,
            availability: "https://schema.org/InStock",
          }
        : undefined,
    location: {
      "@type": "Place",
      name: event.venue_name || event.commune_name,
      address: {
        "@type": "PostalAddress",
        streetAddress: event.address || undefined,
        addressLocality: event.commune_name,
        addressRegion: "Hauts-de-France",
        addressCountry: "FR",
      },
    },
    description: hasDescription ? event.description : undefined,
    image: event.image_url ? [event.image_url] : undefined,
    organizer: event.organizer_name
      ? { "@type": "Organization", name: event.organizer_name }
      : undefined,
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-somme-sea hover:underline mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Retour à tous les événements
      </Link>

      <article className="bg-white rounded-3xl border border-somme-pebble shadow-sm overflow-hidden">
        {event.image_url && (
          <div className="relative max-h-[420px] bg-slate-100 overflow-hidden">
            <img
              src={event.image_url}
              alt={event.title}
              className="w-full h-full object-cover"
            />
            {event.image_copyright && (
              <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[11px] px-2 py-0.5 rounded">
                © {event.image_copyright}
              </span>
            )}
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap gap-2 mb-3">
            {event.event_categories?.map((ec) => (
              <span
                key={ec.categories.id}
                className="bg-somme-sand text-somme-sea text-xs font-semibold px-3 py-1 rounded-full border border-somme-pebble"
              >
                {ec.categories.name}
              </span>
            ))}
            {event.is_free === true && (
              <span className="bg-somme-marsh text-white text-xs font-semibold px-3 py-1 rounded-full">
                Gratuit
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {event.title}
          </h1>

          {/* Informations pratiques */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 p-5 bg-somme-sand/60 rounded-2xl border border-somme-pebble text-sm">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-somme-sea shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-900 block">Date</span>
                <span className="text-slate-700 capitalize">
                  {new Date(event.start_date).toLocaleDateString("fr-FR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                  {event.end_date !== event.start_date &&
                    ` au ${new Date(event.end_date).toLocaleDateString("fr-FR", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}`}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-somme-sea shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-900 block">Horaires</span>
                <span className="text-slate-700">
                  {cleanedSchedule ||
                    (event.start_time
                      ? `${event.start_time.slice(0, 5)}${
                          event.end_time ? ` - ${event.end_time.slice(0, 5)}` : ""
                        }`
                      : "Horaires non précisés par l’organisateur")}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-somme-sea shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-900 block">Lieu</span>
                <span className="text-slate-700 block font-medium">
                  {event.commune_name} (80)
                </span>
                {event.venue_name && (
                  <span className="text-slate-600 block">{event.venue_name}</span>
                )}
                {event.address ? (
                  <span className="text-slate-600 block">{event.address}</span>
                ) : (
                  <span className="text-xs text-slate-500 italic">
                    Adresse exacte non précisée
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              {tariff.kind === "price" ? (
                <Tag className="w-5 h-5 text-somme-sea shrink-0 mt-0.5" />
              ) : (
                <Info className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-semibold text-slate-900 block">
                  {tariff.kind === "price" ? "Tarif" : "Tarifs & infos"}
                </span>
                <span
                  className={
                    tariff.kind === "none" ? "text-slate-500 italic" : "text-slate-700"
                  }
                >
                  {tariff.text}
                </span>
              </div>
            </div>
          </div>

          {/* Description */}
          {hasDescription && (
            <div className="mt-6">
              <h2 className="text-lg font-bold text-slate-900 mb-2">Présentation</h2>
              <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>
          )}

          {event.organizer_name && (
            <div className="mt-6 flex items-center gap-2 text-sm text-slate-600">
              <User className="w-4 h-4 text-somme-lagoon" />
              <span>
                Organisé par :{" "}
                <strong className="text-slate-800">{event.organizer_name}</strong>
              </span>
            </div>
          )}

          {/* Boutons d'action : Itinéraire, Site officiel, Partage Facebook */}
          <div className="mt-8 pt-6 border-t border-somme-pebble flex flex-wrap gap-3">
            <a
              href={itineraryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-somme-sea hover:bg-somme-lagoon text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition"
            >
              <Navigation className="w-4 h-4" /> Voir l’itinéraire
            </a>

            {event.official_url && (
              <a
                href={event.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold px-5 py-2.5 rounded-xl text-sm transition"
              >
                <ExternalLink className="w-4 h-4" /> Site officiel / Source
              </a>
            )}

            <a
              href={facebookShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition ml-auto"
            >
              <Share2 className="w-4 h-4" /> Partager sur Facebook
            </a>
          </div>

          <div className="mt-6 flex items-start gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>
              Information vérifiée auprès de la source d’origine. Avant de vous déplacer, nous vous recommandons de vérifier les éventuels changements de dernière minute auprès de l’organisateur.
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}

export default function EventPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Chargement...</div>}>
      <EventDetailContent />
    </Suspense>
  );
}
