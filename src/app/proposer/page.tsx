"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Send, ArrowLeft, AlertTriangle } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface SimilarEvent {
  id: string;
  title: string;
  commune_name: string;
  start_date: string;
  end_date: string | null;
  status: string;
}

export default function ProposerEvenementPage() {
  const mountedAtRef = useRef<number>(Date.now());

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

  // Réinitialise l'alerte doublon si l'utilisateur modifie les champs clés
  useEffect(() => {
    setSimilarEvents([]);
    setConfirmDistinct(false);
  }, [title, commune, startDate, endDate]);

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
          commune_name: communeMatch?.name || commune.trim(),
          venue_name: venueName.trim() || null,
          address: address.trim() || null,
          latitude: communeMatch?.latitude || null,
          longitude: communeMatch?.longitude || null,
          is_exact_location: false,
          is_free: isFree === "true" ? true : isFree === "false" ? false : null,
          price_info: priceInfo.trim() || null,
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
    setHoneypotWebsite("");
    setSimilarEvents([]);
    setConfirmDistinct(false);
    setErrorMsg("");
    setSubmittedSuccess(false);
    mountedAtRef.current = Date.now();
  }

  if (submittedSuccess) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white p-8 rounded-3xl border border-somme-pebble shadow-sm text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h1 className="text-2xl font-extrabold text-slate-900">Proposition envoyée !</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Merci pour votre contribution. Votre événement a bien été transmis pour vérification et
            sera publié prochainement sur <strong>Sortir dans la Somme</strong>.
          </p>
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2.5 rounded-xl bg-somme-sea text-white text-sm font-semibold"
            >
              Proposer un autre événement
            </button>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
            >
              Retour à l&apos;agenda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Retour à l&apos;agenda
        </Link>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Proposer un événement dans la Somme
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Vous organisez une manifestation, un concert, une brocante ou un marché ? Remplissez ce
          formulaire rapide : votre fiche sera relue avant publication.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-3xl border border-somme-pebble shadow-sm space-y-4 text-sm"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nom de l&apos;événement *
            </label>
            <input
              type="text"
              required
              maxLength={140}
              placeholder="ex: Marché de Noël, Concert d'hiver..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Commune (80) *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="ex: Abbeville, Albert, Rue..."
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catégorie *
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Date de début *
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Date de fin (si plusieurs jours)
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Heure de début
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Heure de fin
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lieu / Salle / Place
            </label>
            <input
              type="text"
              maxLength={140}
              placeholder="ex: Salle des fêtes, Place du Marché..."
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Adresse (optionnel)
            </label>
            <input
              type="text"
              maxLength={180}
              placeholder="ex: Rue des Halles"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tarif
            </label>
            <select
              value={isFree}
              onChange={(e) => setIsFree(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
            >
              <option value="true">Gratuit / Entrée libre</option>
              <option value="false">Payant</option>
              <option value="unknown">Non précisé</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Précision tarifaire (optionnel)
            </label>
            <input
              type="text"
              maxLength={100}
              placeholder="ex: 5 €, participation libre..."
              value={priceInfo}
              onChange={(e) => setPriceInfo(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description de l&apos;événement *
            </label>
            <textarea
              required
              rows={4}
              maxLength={1500}
              placeholder="Animations, programme, buvette, restauration, infos pratiques..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact organisateur ou lien de l&apos;affiche (optionnel)
            </label>
            <input
              type="text"
              maxLength={200}
              placeholder="Téléphone, e-mail ou lien Facebook / site de l'organisateur"
              value={organizerContact}
              onChange={(e) => setOrganizerContact(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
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

        {errorMsg && <p className="text-xs font-medium text-red-600">{errorMsg}</p>}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 bg-somme-sea hover:bg-somme-lagoon text-white font-semibold px-6 py-3 rounded-xl text-sm transition disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting
              ? "Vérification en cours..."
              : similarEvents.length > 0 && !confirmDistinct
              ? "Vérifier et envoyer"
              : "Envoyer ma proposition"}
          </button>
        </div>
      </form>
    </div>
  );
}
