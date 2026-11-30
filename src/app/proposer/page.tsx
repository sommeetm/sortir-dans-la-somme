"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Send,
  ArrowLeft,
  AlertTriangle,
  Sparkles,
  Calendar,
  MapPin,
  Tag,
  ShieldCheck,
  ImagePlus,
  X,
  Megaphone,
  MessageCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface SimilarEvent {
  id: string;
  title: string;
  commune_name: string;
  start_date: string;
  end_date: string | null;
  status: string;
}

const STORAGE_BUCKET = "events-images";
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mo
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function formatDateCompact(dateStr: string): string {
  const digits = String(dateStr || "").replace(/\D/g, "").slice(0, 8);
  return digits.length === 8 ? digits : "00000000";
}

function sanitizePart(raw: string, maxLen = 60): string {
  return String(raw || "")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen)
    .trim();
}

function buildPosterFileName(
  startDate: string,
  commune: string,
  title: string,
  mimeType: string
): string {
  const ext = ALLOWED_IMAGE_TYPES[mimeType] || "jpg";
  const yyyymmdd = formatDateCompact(startDate);
  const cleanCommune = sanitizePart(commune, 40) || "Somme";
  const cleanTitle = sanitizePart(title, 65) || "Evenement";
  return `${yyyymmdd}-${cleanCommune}-${cleanTitle}.${ext}`;
}

export default function ProposerEvenementPage() {
  const mountedAtRef = useRef<number>(Date.now());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [categoryId, setCategoryId] = useState<string>("");

  const [title, setTitle] = useState("");
  const [commune, setCommune] = useState("");
  const [venueName, setVenueName] = useState("");
  const [address, setAddress] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isFree, setIsFree] = useState<string>("true");
  const [priceInfo, setPriceInfo] = useState("");
  const [description, setDescription] = useState("");
  const [organizerContact, setOrganizerContact] = useState("");

  // Visuel / affiche déposé par l'utilisateur
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string | null>(null);

  // Anti-bot : champ piège (honeypot)
  const [honeypotWebsite, setHoneypotWebsite] = useState("");

  // Doublons potentiels détectés
  const [similarEvents, setSimilarEvents] = useState<SimilarEvent[]>([]);
  const [confirmDistinct, setConfirmDistinct] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    mountedAtRef.current = Date.now();

    supabase
      .from("categories")
      .select("id, name")
      .order("display_order")
      .then(({ data }) => {
        if (data && data.length > 0) {
          setCategories(data);
          setCategoryId(String(data[0].id));
        }
      });
  }, []);

  useEffect(() => {
    return () => {
      if (posterPreviewUrl) {
        URL.revokeObjectURL(posterPreviewUrl);
      }
    };
  }, [posterPreviewUrl]);

  // Réinitialise l'alerte doublon si l'utilisateur modifie les champs clés
  useEffect(() => {
    setSimilarEvents([]);
    setConfirmDistinct(false);
  }, [title, commune, startDate, endDate]);

  function handlePosterChange(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMsg("");
    const file = e.target.files?.[0] || null;

    if (!file) {
      clearPoster();
      return;
    }

    if (!ALLOWED_IMAGE_TYPES[file.type]) {
      setErrorMsg("Format d'image non autorisé. Utilisez uniquement un fichier JPG, PNG ou WEBP.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setErrorMsg("L'affiche dépasse la taille maximale autorisée de 5 Mo.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (posterPreviewUrl) {
      URL.revokeObjectURL(posterPreviewUrl);
    }

    setPosterFile(file);
    setPosterPreviewUrl(URL.createObjectURL(file));
  }

  function clearPoster() {
    if (posterPreviewUrl) {
      URL.revokeObjectURL(posterPreviewUrl);
    }
    setPosterFile(null);
    setPosterPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function uploadPosterIfNeeded(resolvedCommune: string): Promise<string | null> {
    if (!posterFile) return null;

    const baseFileName = buildPosterFileName(
      startDate,
      resolvedCommune,
      title,
      posterFile.type
    );

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(baseFileName, posterFile, {
        contentType: posterFile.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(
        `Impossible d'envoyer l'affiche (${uploadError.message}). Vérifiez que le fichier n'existe pas déjà ou réessayez.`
      );
    }

    const { data: publicData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(baseFileName);

    return publicData?.publicUrl || null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    // 1. Honeypot rempli = robot
    if (honeypotWebsite.trim() !== "") {
      setSubmittedSuccess(true);
      return;
    }

    // 2. Temps minimal de remplissage (< 3s = script automatisé)
    if (Date.now() - mountedAtRef.current < 3000) {
      setErrorMsg("Merci de prendre quelques instants pour vérifier les informations.");
      return;
    }

    // 3. Anti-rafale navigateur (60s)
    const lastSubmit = Number(sessionStorage.getItem("last_event_submit_at") || "0");
    if (Date.now() - lastSubmit < 60000) {
      setErrorMsg(
        "Vous venez déjà d'envoyer une proposition. Patientez une minute avant d'en ajouter une autre."
      );
      return;
    }

    if (!title.trim() || !commune.trim() || !startDate || !description.trim()) {
      setErrorMsg("Veuillez renseigner le titre, la commune, la date de début et la description.");
      return;
    }

    if (posterFile) {
      if (!ALLOWED_IMAGE_TYPES[posterFile.type]) {
        setErrorMsg("Format d'affiche invalide (JPG, PNG ou WEBP uniquement).");
        return;
      }
      if (posterFile.size > MAX_IMAGE_SIZE_BYTES) {
        setErrorMsg("L'affiche dépasse la limite de 5 Mo.");
        return;
      }
    }

    setSubmitting(true);

    try {
      // 4. Vérification des événements similaires en base avant insertion
      if (!confirmDistinct) {
        const { data: matches, error: simError } = await supabase.rpc("find_similar_events", {
          p_title: title.trim(),
          p_commune: commune.trim(),
          p_start_date: startDate,
          p_end_date: endDate || startDate,
        });

        if (!simError && matches && matches.length > 0) {
          setSimilarEvents(matches);
          setSubmitting(false);
          return;
        }
      }

      const { data: communeMatch } = await supabase
        .from("communes")
        .select("code_insee, name, latitude, longitude")
        .ilike("name", commune.trim())
        .limit(1)
        .maybeSingle();

      const resolvedCommuneName = communeMatch?.name || commune.trim();
      const uploadedImageUrl = await uploadPosterIfNeeded(resolvedCommuneName);

      const slug = `${title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${startDate}-${Date.now().toString().slice(-4)}`;

      const finalDescription = organizerContact.trim()
        ? `${description.trim()}\n\nContact organisateur : ${organizerContact.trim()}`
        : description.trim();

      const { data: created, error: insertError } = await supabase
        .from("events")
        .insert({
          slug,
          title: title.trim(),
          description: finalDescription,
          start_date: startDate,
          end_date: endDate || startDate,
          start_time: startTime ? `${startTime}:00` : null,
          end_time: endTime ? `${endTime}:00` : null,
          commune_insee: communeMatch?.code_insee || null,
          commune_name: resolvedCommuneName,
          venue_name: venueName.trim() || null,
          address: address.trim() || null,
          latitude: communeMatch?.latitude || null,
          longitude: communeMatch?.longitude || null,
          is_exact_location: false,
          is_free: isFree === "true" ? true : isFree === "false" ? false : null,
          price_info: priceInfo.trim() || null,
          image_url: uploadedImageUrl,
          status: "to_verify",
          manual_override: false,
        })
        .select("id")
        .single();

      if (insertError || !created) {
        throw new Error(insertError?.message || "Impossible d'enregistrer l'événement.");
      }

      if (categoryId) {
        await supabase.from("event_categories").insert({
          event_id: created.id,
          category_id: Number(categoryId),
        });
      }

      sessionStorage.setItem("last_event_submit_at", String(Date.now()));
      setSubmittedSuccess(true);
    } catch (err: any) {
      setErrorMsg("Une erreur est survenue : " + (err?.message || "réessayez plus tard."));
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setTitle("");
    setCommune("");
    setVenueName("");
    setAddress("");
    setStartDate("");
    setEndDate("");
    setStartTime("");
    setEndTime("");
    setIsFree("true");
    setPriceInfo("");
    setDescription("");
    setOrganizerContact("");
    clearPoster();
    setHoneypotWebsite("");
    setSimilarEvents([]);
    setConfirmDistinct(false);
    setErrorMsg("");
    setSubmittedSuccess(false);
    mountedAtRef.current = Date.now();
  }

  const inputClass =
    "w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-somme-pebble text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-somme-lagoon transition";

  const previewFileName = posterFile
    ? buildPosterFileName(startDate || "2026-01-01", commune || "Somme", title || "Evenement", posterFile.type)
    : null;

  if (submittedSuccess) {
    return (
      <div className="bg-gradient-to-b from-sky-100/60 via-[#FBF7EE] to-[#F6F3EC] min-h-full">
        <div className="max-w-xl mx-auto px-4 py-14">
          <div className="bg-white p-8 rounded-3xl border border-somme-pebble shadow-xs text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">Proposition envoyée !</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Merci pour votre contribution locale. Votre événement a bien été transmis pour
              vérification et sera publié prochainement sur{" "}
              <strong className="text-somme-sea">Sortir dans la Somme</strong>.
            </p>
            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold transition shadow-2xs cursor-pointer"
              >
                Proposer un autre événement
              </button>
              <Link
                href="/"
                className="px-5 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-amber-50 border border-somme-pebble text-slate-700 text-sm font-semibold transition"
              >
                Retour à l&apos;agenda
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-b from-sky-100/70 via-[#FBF7EE] to-[#F6F3EC] min-h-full pb-12">
      {/* Bandeau d'accueil chaleureux */}
      <section className="border-b border-somme-pebble/80 pt-7 pb-7 px-4">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-somme-sea hover:text-somme-lagoon bg-white/90 hover:bg-white border border-somme-pebble px-3 py-1.5 rounded-xl shadow-2xs transition mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Retour à l&apos;agenda
          </Link>

          <div className="inline-flex items-center gap-1.5 bg-white/90 border border-somme-pebble text-somme-sea text-xs font-semibold px-3 py-1 rounded-full shadow-2xs mb-2.5 ml-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>100 % gratuit • Sans inscription</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-somme-sea tracking-tight">
            Proposer un événement dans la Somme
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 leading-relaxed">
            Vous organisez une réderie, un concert, un marché, une expo ou une animation locale ?
            Partagez votre date en quelques clics : elle sera relue et publiée gratuitement.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-700">
            <span className="inline-flex items-center gap-1.5 bg-white/85 border border-somme-pebble/80 px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-somme-marsh" /> Relecture humaine avant mise en ligne
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/85 border border-somme-pebble/80 px-3 py-1.5 rounded-full">
              <MapPin className="w-3.5 h-3.5 text-somme-lagoon" /> Toutes communes du 80
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-2xl mx-auto px-4 mt-7 space-y-6">
        {/* Encart de réassurance et pacte de visibilité */}
        <div className="bg-gradient-to-br from-sky-50 via-white to-amber-50/60 border border-somme-pebble rounded-3xl p-5 sm:p-6 shadow-xs space-y-4 text-sm">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-somme-sea text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-somme-sea leading-snug">
                Une visibilité concrète auprès des habitants de la Somme
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Cet agenda est directement propulsé par la communauté{" "}
                <span className="font-semibold text-slate-800">
                  Somme, entre Terre &amp; Mer
                </span>{" "}
                afin de donner un vrai écho aux initiatives locales.
              </p>
            </div>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-slate-700">
            <li className="flex items-start gap-2 bg-white/90 border border-somme-pebble/80 rounded-xl p-3">
              <CheckCircle2 className="w-4 h-4 text-somme-marsh shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-900">100 % gratuit</strong> pour les associations, communes et organisateurs locaux
              </span>
            </li>
            <li className="flex items-start gap-2 bg-white/90 border border-somme-pebble/80 rounded-xl p-3">
              <CheckCircle2 className="w-4 h-4 text-somme-marsh shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-900">Fiche complète + carte</strong> de la Somme après relecture rapide
              </span>
            </li>
            <li className="flex items-start gap-2 bg-white/90 border border-somme-pebble/80 rounded-xl p-3">
              <CheckCircle2 className="w-4 h-4 text-somme-marsh shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-900">Relais Facebook</strong> sur la page <em>Somme, entre Terre &amp; Mer</em>
              </span>
            </li>
          </ul>

          <div className="pt-3 border-t border-somme-pebble/70 flex items-start sm:items-center gap-2 text-xs text-slate-600">
            <MessageCircle className="w-4 h-4 text-somme-lagoon shrink-0 mt-0.5 sm:mt-0" />
            <span>
              Pas le temps de remplir le formulaire ? Envoyez-nous simplement votre affiche en message privé sur Facebook, on s&apos;occupe de la mise en ligne !
            </span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 sm:p-7 rounded-3xl border border-somme-pebble shadow-xs space-y-6 text-sm"
        >
          {/* Champ honeypot caché aux humains */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "-9999px",
              width: "1px",
              height: "1px",
              overflow: "hidden",
            }}
          >
            <label htmlFor="website_fax_check">Site web de secours</label>
            <input
              id="website_fax_check"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypotWebsite}
              onChange={(e) => setHoneypotWebsite(e.target.value)}
            />
          </div>

          {/* Bloc 1 : L'essentiel */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-somme-sea flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" /> L&apos;essentiel
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nom de l&apos;événement *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  placeholder="ex: Marché de Noël, Réderie du Printemps, Concert d'hiver..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Commune (80) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="ex: Abbeville, Albert, Rue, Saint-Valery..."
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catégorie *
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={inputClass}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Bloc 2 : Dates et horaires */}
          <div className="pt-5 border-t border-somme-pebble/70 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-somme-sea flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-500" /> Dates et horaires
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Date de début *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Date de fin (si plusieurs jours)
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Heure de début
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Heure de fin
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Bloc 3 : Lieu */}
          <div className="pt-5 border-t border-somme-pebble/70 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-somme-sea flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-somme-lagoon" /> Lieu du rendez-vous
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Lieu / Salle / Place
                </label>
                <input
                  type="text"
                  maxLength={140}
                  placeholder="ex: Salle des fêtes, Place du Marché..."
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Adresse (optionnel)
                </label>
                <input
                  type="text"
                  maxLength={180}
                  placeholder="ex: Rue des Halles"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Bloc 4 : Tarif, affiche et présentation */}
          <div className="pt-5 border-t border-somme-pebble/70 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-somme-sea flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-somme-marsh" /> Tarif, visuel et présentation
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tarif
                </label>
                <select
                  value={isFree}
                  onChange={(e) => setIsFree(e.target.value)}
                  className={inputClass}
                >
                  <option value="true">Gratuit / Entrée libre</option>
                  <option value="false">Payant</option>
                  <option value="unknown">Non précisé</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Précision tarifaire (optionnel)
                </label>
                <input
                  type="text"
                  maxLength={100}
                  placeholder="ex: 5 €, participation libre..."
                  value={priceInfo}
                  onChange={(e) => setPriceInfo(e.target.value)}
                  className={inputClass}
                />
              </div>

              {/* Champ d'upload d'affiche sécurisé */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Affiche ou visuel de l&apos;événement (optionnel • JPG, PNG, WEBP • 5 Mo max)
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePosterChange}
                  className="hidden"
                  id="poster-upload-input"
                />

                {!posterFile ? (
                  <label
                    htmlFor="poster-upload-input"
                    className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF8F3] hover:bg-amber-50/70 border border-dashed border-somme-pebble hover:border-amber-400 cursor-pointer transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-somme-pebble flex items-center justify-center text-somme-sea shrink-0">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-semibold text-slate-800">
                          Choisir une affiche ou une photo
                        </div>
                        <div className="text-xs text-slate-500">
                          Formats acceptés : JPG, PNG, WEBP — 5 Mo maximum
                        </div>
                      </div>
                    </div>
                    <span className="px-3.5 py-2 rounded-xl bg-white border border-somme-pebble text-xs font-bold text-somme-sea shrink-0">
                      Parcourir
                    </span>
                  </label>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F3] border border-somme-pebble flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {posterPreviewUrl && (
                        <img
                          src={posterPreviewUrl}
                          alt="Aperçu de l'affiche"
                          className="w-14 h-14 rounded-xl object-cover border border-somme-pebble shrink-0 bg-white"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          {previewFileName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {(posterFile.size / (1024 * 1024)).toFixed(2)} Mo • Prêt pour l&apos;envoi
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={clearPoster}
                      className="p-2 rounded-xl bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 border border-somme-pebble transition cursor-pointer shrink-0"
                      title="Retirer le visuel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description de l&apos;événement *
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={1500}
                  placeholder="Animations, programme, buvette, restauration, infos pratiques..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Contact organisateur ou lien de l&apos;affiche (optionnel)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="Téléphone, e-mail ou lien Facebook / site de l'organisateur"
                  value={organizerContact}
                  onChange={(e) => setOrganizerContact(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Alerte en cas d'événement similaire déjà présent */}
          {similarEvents.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-900 font-semibold text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Un ou plusieurs événements similaires existent déjà :</span>
              </div>
              <ul className="space-y-1 text-xs text-amber-950 list-disc pl-5">
                {similarEvents.map((sim) => (
                  <li key={sim.id}>
                    <strong>{sim.title}</strong> — {sim.commune_name} ({sim.start_date}
                    {sim.end_date && sim.end_date !== sim.start_date ? ` au ${sim.end_date}` : ""})
                  </li>
                ))}
              </ul>
              <label className="flex items-center gap-2 text-xs text-amber-950 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmDistinct}
                  onChange={(e) => setConfirmDistinct(e.target.checked)}
                  className="rounded border-amber-400"
                />
                <span>
                  Je confirme qu&apos;il s&apos;agit bien d&apos;un événement distinct à soumettre pour
                  vérification.
                </span>
              </label>
            </div>
          )}

          {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

          <div className="pt-3 border-t border-somme-pebble/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Votre proposition est enregistrée en attente de relecture avant publication.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold px-6 py-3 rounded-xl text-sm transition shadow-2xs disabled:opacity-60 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              {submitting
                ? "Envoi en cours..."
                : similarEvents.length > 0 && !confirmDistinct
                ? "Vérifier et envoyer"
                : "Envoyer ma proposition"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
