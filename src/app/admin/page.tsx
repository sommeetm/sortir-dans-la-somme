"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Plus,
  LogOut,
  AlertTriangle,
  Eye,
  Trash2,
  Star,
  Pencil,
  Lock,
  Search,
  Network,
} from "lucide-react";
import { supabase, EventStatus } from "@/lib/supabase";

export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [events, setEvents] = useState<any[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  // État pour l'édition d'un événement existant
  const [editingEvent, setEditingEvent] = useState<any | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Champs création rapide d'événement vérifié
  const [newTitle, setNewTitle] = useState("");
  const [newCommune, setNewCommune] = useState("");
  const [newVenueName, setNewVenueName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newStartDate, setNewStartDate] = useState("");
  const [newEndDate, setNewEndDate] = useState("");
  const [newStartTime, setNewStartTime] = useState("");
  const [newEndTime, setNewEndTime] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newOfficialUrl, setNewOfficialUrl] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newIsFree, setNewIsFree] = useState<string>("true");
  const [newPriceInfo, setNewPriceInfo] = useState("");
  const [newCategoryId, setNewCategoryId] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) loadAdminData();
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      if (sess) loadAdminData();
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadAdminData() {
    const [evRes, catRes] = await Promise.all([
      supabase
        .from("events")
        .select(`*, event_categories(categories(id, slug, name))`)
        .order("start_date", { ascending: true }),
      supabase.from("categories").select("id, name").order("display_order"),
    ]);

    if (evRes.data) setEvents(evRes.data);
    if (catRes.data) {
      setCategories(catRes.data);
      if (catRes.data[0]) setNewCategoryId(catRes.data[0].id);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError("Identifiants incorrects.");
  }

  async function updateStatus(id: string, status: EventStatus) {
    await supabase
      .from("events")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);
    loadAdminData();
  }

  async function toggleFeatured(id: string, current: boolean) {
    await supabase.from("events").update({ is_featured: !current }).eq("id", id);
    loadAdminData();
  }

  async function deleteEvent(id: string) {
    if (!confirm("Supprimer définitivement cet événement ?")) return;
    await supabase.from("events").delete().eq("id", id);
    loadAdminData();
  }

  // Enregistrer les modifications d'une fiche, synchroniser la catégorie et la verrouiller contre le cron
  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEvent) return;
    setSavingEdit(true);

    const { error } = await supabase
      .from("events")
      .update({
        title: editingEvent.title.trim(),
        commune_name: editingEvent.commune_name.trim(),
        venue_name: editingEvent.venue_name?.trim() || null,
        address: editingEvent.address?.trim() || null,
        start_date: editingEvent.start_date,
        end_date: editingEvent.end_date || editingEvent.start_date,
        start_time: editingEvent.start_time || null,
        end_time: editingEvent.end_time || null,
        schedule_details: editingEvent.schedule_details?.trim() || null,
        is_free: editingEvent.is_free,
        price_info: editingEvent.price_info?.trim() || null,
        official_url: editingEvent.official_url?.trim() || null,
        image_url: editingEvent.image_url?.trim() || null,
        description: editingEvent.description?.trim() || "",
        manual_override: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", editingEvent.id);

    if (error) {
      setSavingEdit(false);
      alert("Erreur lors de la mise à jour : " + error.message);
      return;
    }

    const nextCategoryId = editingEvent.category_id ?? null;
    const prevCategoryId = editingEvent.initial_category_id ?? null;

    if (nextCategoryId !== prevCategoryId) {
      const { error: delCatError } = await supabase
        .from("event_categories")
        .delete()
        .eq("event_id", editingEvent.id);

      if (delCatError) {
        setSavingEdit(false);
        alert(
          "Événement enregistré, mais impossible de réinitialiser la catégorie : " +
            delCatError.message
        );
        return;
      }

      if (nextCategoryId !== null) {
        const { error: insCatError } = await supabase
          .from("event_categories")
          .insert({
            event_id: editingEvent.id,
            category_id: nextCategoryId,
          });

        if (insCatError) {
          setSavingEdit(false);
          alert(
            "Événement enregistré, mais erreur lors de l'ajout de la catégorie : " +
              insCatError.message
          );
          return;
        }
      }
    }

    setSavingEdit(false);
    setEditingEvent(null);
    loadAdminData();
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const { data: communeMatch } = await supabase
      .from("communes")
      .select("code_insee, name, latitude, longitude")
      .ilike("name", newCommune.trim())
      .limit(1)
      .single();

    const slug = `${newTitle
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")}-${newStartDate}-${Date.now().toString().slice(-4)}`;

    const { data: created, error } = await supabase
      .from("events")
      .insert({
        slug,
        title: newTitle.trim(),
        description: newDescription.trim(),
        start_date: newStartDate,
        end_date: newEndDate || newStartDate,
        start_time: newStartTime || null,
        end_time: newEndTime || null,
        commune_insee: communeMatch?.code_insee || null,
        commune_name: communeMatch?.name || newCommune.trim(),
        venue_name: newVenueName.trim() || null,
        address: newAddress.trim() || null,
        latitude: communeMatch?.latitude || null,
        longitude: communeMatch?.longitude || null,
        is_exact_location: false,
        is_free: newIsFree === "true" ? true : newIsFree === "false" ? false : null,
        price_info: newPriceInfo.trim() || null,
        image_url: newImageUrl.trim() || null,
        official_url: newOfficialUrl.trim() || null,
        status: "published",
        manual_override: true,
      })
      .select("id")
      .single();

    if (!error && created) {
      await supabase
        .from("event_categories")
        .insert({ event_id: created.id, category_id: newCategoryId });

      setNewTitle("");
      setNewCommune("");
      setNewVenueName("");
      setNewAddress("");
      setNewStartDate("");
      setNewEndDate("");
      setNewStartTime("");
      setNewEndTime("");
      setNewDescription("");
      setNewOfficialUrl("");
      setNewImageUrl("");
      setNewPriceInfo("");
      setShowCreateForm(false);
      loadAdminData();
    } else if (error) {
      alert("Erreur lors de la création : " + error.message);
    }

    setSaving(false);
  }

  // Écran de connexion si non authentifié
  if (!session) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white p-8 rounded-3xl border border-somme-pebble shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Espace Administrateur</h1>
          <p className="text-sm text-slate-500 mt-1">
            Connectez-vous pour gérer et valider les événements de la Somme.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mot de passe</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            {authError && <p className="text-xs text-red-600 font-medium">{authError}</p>}
            <button
              type="submit"
              className="w-full bg-somme-sea hover:bg-somme-lagoon text-white font-semibold py-2.5 rounded-xl text-sm transition"
            >
              Se connecter
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Indicateurs clés
  const stats = {
    published: events.filter((e) => e.status === "published").length,
    to_verify: events.filter((e) => e.status === "to_verify").length,
    cancelled: events.filter((e) => e.status === "cancelled").length,
    expired: events.filter((e) => e.status === "expired").length,
  };

  const displayedEvents = events.filter((e) => {
    const matchesStatus = statusFilter === "all" || e.status === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    const categoryName = e.event_categories?.[0]?.categories?.name || "";
    const matchesQuery =
      !q ||
      e.title?.toLowerCase().includes(q) ||
      e.commune_name?.toLowerCase().includes(q) ||
      categoryName.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Tableau de bord Administrateur</h1>
          <p className="text-sm text-slate-500">Gestion des sorties, contrôles de fiabilité et publication</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/kit-reseaux/"
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-slate-700 font-semibold px-3.5 py-2 rounded-xl text-sm hover:bg-slate-50 transition"
          >
            <Network className="w-4 h-4" /> Kit réseau
          </a>
          <button
            onClick={() => {
              setEditingEvent(null);
              setShowCreateForm(!showCreateForm);
            }}
            className="inline-flex items-center gap-1.5 bg-somme-marsh hover:opacity-95 text-white font-semibold px-4 py-2 rounded-xl text-sm transition"
          >
            <Plus className="w-4 h-4" /> Ajouter un événement
          </button>
          <button
            onClick={() => supabase.auth.signOut()}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-slate-700 px-3.5 py-2 rounded-xl text-sm hover:bg-slate-50"
          >
            <LogOut className="w-4 h-4" /> Déconnexion
          </button>
        </div>
      </div>

      {/* Indicateurs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-somme-pebble">
          <span className="text-xs text-slate-500">Événements publiés</span>
          <p className="text-2xl font-extrabold text-somme-marsh mt-1">{stats.published}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-somme-pebble">
          <span className="text-xs text-slate-500">À vérifier</span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.to_verify}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-somme-pebble">
          <span className="text-xs text-slate-500">Annulés</span>
          <p className="text-2xl font-extrabold text-red-600 mt-1">{stats.cancelled}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-somme-pebble">
          <span className="text-xs text-slate-500">Expirés / Archivés</span>
          <p className="text-2xl font-extrabold text-slate-600 mt-1">{stats.expired}</p>
        </div>
      </div>

      {/* Formulaire d'édition d'une fiche existante */}
      {editingEvent && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-amber-50/40 p-6 rounded-2xl border-2 border-amber-300 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-lg text-slate-900">
              Modifier : {editingEvent.title}
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
              <Lock className="w-3 h-3" /> Sera verrouillé contre l&apos;écrasement automatique
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Titre *</label>
              <input
                type="text"
                required
                value={editingEvent.title || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Commune *</label>
              <input
                type="text"
                required
                value={editingEvent.commune_name || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, commune_name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Catégorie</label>
              <select
                value={editingEvent.category_id ?? ""}
                onChange={(e) =>
                  setEditingEvent({
                    ...editingEvent,
                    category_id: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              >
                <option value="">-- Aucune catégorie --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Nom du lieu / Salle</label>
              <input
                type="text"
                placeholder="ex: Place du Général Leclerc"
                value={editingEvent.venue_name || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, venue_name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Adresse complète</label>
              <input
                type="text"
                value={editingEvent.address || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, address: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Date de début *</label>
              <input
                type="date"
                required
                value={editingEvent.start_date || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, start_date: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Date de fin</label>
              <input
                type="date"
                value={editingEvent.end_date || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, end_date: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Heure de début</label>
              <input
                type="time"
                value={editingEvent.start_time ? editingEvent.start_time.slice(0, 5) : ""}
                onChange={(e) =>
                  setEditingEvent({
                    ...editingEvent,
                    start_time: e.target.value ? `${e.target.value}:00` : null,
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Heure de fin</label>
              <input
                type="time"
                value={editingEvent.end_time ? editingEvent.end_time.slice(0, 5) : ""}
                onChange={(e) =>
                  setEditingEvent({
                    ...editingEvent,
                    end_time: e.target.value ? `${e.target.value}:00` : null,
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Gratuité</label>
              <select
                value={
                  editingEvent.is_free === true
                    ? "true"
                    : editingEvent.is_free === false
                    ? "false"
                    : "unknown"
                }
                onChange={(e) =>
                  setEditingEvent({
                    ...editingEvent,
                    is_free:
                      e.target.value === "true"
                        ? true
                        : e.target.value === "false"
                        ? false
                        : null,
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              >
                <option value="true">Gratuit</option>
                <option value="false">Payant</option>
                <option value="unknown">Non précisé</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Libellé tarif</label>
              <input
                type="text"
                placeholder="ex: Gratuit ou À partir de 12 €"
                value={editingEvent.price_info || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, price_info: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Lien officiel</label>
              <input
                type="url"
                value={editingEvent.official_url || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, official_url: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">URL de l&apos;image</label>
              <input
                type="url"
                value={editingEvent.image_url || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, image_url: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Précisions horaires affichées sur la fiche
              </label>
              <input
                type="text"
                placeholder="ex: Dimanche 13 décembre 2026 de 10h00 à 18h00"
                value={editingEvent.schedule_details || ""}
                onChange={(e) =>
                  setEditingEvent({ ...editingEvent, schedule_details: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600 block mb-1">Description</label>
              <textarea
                rows={3}
                value={editingEvent.description || ""}
                onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingEvent(null)}
              className="px-4 py-2 text-sm text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="bg-somme-sea text-white font-semibold px-5 py-2 rounded-xl text-sm"
            >
              {savingEdit ? "Enregistrement..." : "Enregistrer et verrouiller"}
            </button>
          </div>
        </form>
      )}

      {/* Formulaire d'ajout manuel vérifié */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateEvent}
          className="bg-white p-6 rounded-2xl border border-somme-pebble shadow-sm space-y-4"
        >
          <h2 className="font-bold text-lg text-slate-900">Publier un événement vérifié</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <input
              type="text"
              required
              placeholder="Nom de l'événement *"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300"
            />
            <select
              value={newCategoryId}
              onChange={(e) => setNewCategoryId(Number(e.target.value))}
              className="px-3.5 py-2 rounded-xl border border-slate-300"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Commune de la Somme (ex: Amiens, Nesle) *"
              value={newCommune}
              onChange={(e) => setNewCommune(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300"
            />
            <input
              type="text"
              placeholder="Nom du lieu (ex: Place du Général Leclerc)"
              value={newVenueName}
              onChange={(e) => setNewVenueName(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300"
            />
            <input
              type="text"
              placeholder="Adresse postale complète"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-300"
            />
            <div>
              <label className="text-xs text-slate-500 block mb-1">Date de début *</label>
              <input
                type="date"
                required
                value={newStartDate}
                onChange={(e) => setNewStartDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Date de fin (si plusieurs jours)</label>
              <input
                type="date"
                value={newEndDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Horaire de début</label>
              <input
                type="time"
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Horaire de fin</label>
              <input
                type="time"
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Gratuité</label>
              <select
                value={newIsFree}
                onChange={(e) => setNewIsFree(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
              >
                <option value="true">Gratuit</option>
                <option value="false">Payant</option>
                <option value="unknown">Non précisé</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Détails tarif</label>
              <input
                type="text"
                placeholder="ex: Gratuit ou 5 €"
                value={newPriceInfo}
                onChange={(e) => setNewPriceInfo(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <input
              type="url"
              placeholder="Lien officiel (site web ou page Facebook)"
              value={newOfficialUrl}
              onChange={(e) => setNewOfficialUrl(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300"
            />
            <input
              type="url"
              placeholder="URL d'une photo ou affiche"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300"
            />
            <textarea
              required
              rows={3}
              placeholder="Description factuelle de l'événement *"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-300"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-sm text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-somme-sea text-white font-semibold px-5 py-2 rounded-xl text-sm"
            >
              {saving ? "Enregistrement..." : "Publier immédiatement"}
            </button>
          </div>
        </form>
      )}

      {/* Filtres et Recherche */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { id: "all", label: `Tous (${events.length})` },
            { id: "to_verify", label: `À vérifier (${stats.to_verify})` },
            { id: "published", label: `Publiés (${stats.published})` },
            { id: "cancelled", label: `Annulés (${stats.cancelled})` },
            { id: "refused", label: "Refusés" },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3.5 py-1.5 rounded-full font-medium ${
                statusFilter === st.id
                  ? "bg-somme-sea text-white"
                  : "bg-white border border-somme-pebble text-slate-700"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Rechercher titre, ville, catégorie..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-slate-300 bg-white"
          />
        </div>
      </div>

      {/* Tableau de modération */}
      <div className="bg-white rounded-2xl border border-somme-pebble overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-somme-pebble text-xs text-slate-500 uppercase">
            <tr>
              <th className="p-4">Événement</th>
              <th className="p-4">Catégorie</th>
              <th className="p-4">Commune & Date</th>
              <th className="p-4">Statut</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {displayedEvents.map((ev) => {
              const currentCategory = ev.event_categories?.[0]?.categories ?? null;
              const currentCategoryId = currentCategory?.id ?? null;
              const currentCategoryName = currentCategory?.name ?? null;

              return (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="p-4">
                    <div className="flex items-center gap-2 font-semibold text-slate-900">
                      <span>{ev.title}</span>
                      {ev.manual_override && (
                        <span
                          title="Fiche verrouillée manuellement (protégée du cron)"
                          className="inline-flex items-center text-amber-600"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    {ev.quality_alerts?.length > 0 && (
                      <div className="flex items-center gap-1 text-xs text-amber-600 mt-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Alertes : {ev.quality_alerts.join(", ")}</span>
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    {currentCategoryName ? (
                      <span className="inline-block text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                        {currentCategoryName}
                      </span>
                    ) : (
                      <span className="text-xs italic text-slate-400">Non classé</span>
                    )}
                  </td>
                  <td className="p-4 text-slate-600">
                    <div className="font-medium text-slate-800">{ev.commune_name}</div>
                    <div className="text-xs">
                      {ev.start_date} {ev.start_time ? `· ${ev.start_time.slice(0, 5)}` : ""}
                    </div>
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${
                        ev.status === "published"
                          ? "bg-emerald-100 text-emerald-800"
                          : ev.status === "to_verify"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {ev.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        title="Modifier la fiche"
                        onClick={() => {
                          setShowCreateForm(false);
                          setEditingEvent({
                            ...ev,
                            category_id: currentCategoryId,
                            initial_category_id: currentCategoryId,
                          });
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        title="Mettre à la une (À ne pas manquer)"
                        onClick={() => toggleFeatured(ev.id, ev.is_featured)}
                        className={`p-1.5 rounded-lg border ${
                          ev.is_featured
                            ? "bg-amber-50 border-amber-300 text-amber-600"
                            : "border-slate-200 text-slate-400"
                        }`}
                      >
                        <Star className="w-4 h-4" />
                      </button>
                      {ev.status !== "published" && (
                        <button
                          title="Valider et publier"
                          onClick={() => updateStatus(ev.id, "published")}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      {ev.status === "published" && (
                        <button
                          title="Repasser en vérification"
                          onClick={() => updateStatus(ev.id, "to_verify")}
                          className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        title="Marquer comme annulé"
                        onClick={() => updateStatus(ev.id, "cancelled")}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                      <button
                        title="Supprimer"
                        onClick={() => deleteEvent(ev.id)}
                        className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
