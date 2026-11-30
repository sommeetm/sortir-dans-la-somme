"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Smartphone,
  CheckCircle2,
  Download,
  Share,
  MoreVertical,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type DetectedDevice = "android" | "ios" | "desktop";

function detectDevice(): DetectedDevice {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/android/i.test(ua)) return "android";
  if (/iPad|iPhone|iPod/.test(ua)) return "ios";
  return "desktop";
}

export default function InstallerPage() {
  const [device, setDevice] = useState<DetectedDevice>("desktop");
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    setDevice(detectDevice());

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function handleDirectInstall() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } finally {
      setDeferredPrompt(null);
      setInstalling(false);
    }
  }

  return (
    <div className="bg-gradient-to-b from-sky-100/70 via-[#FBF7EE] to-[#F6F3EC] min-h-full pb-14">
      {/* En-tête de la page */}
      <section className="border-b border-somme-pebble/80 pt-7 pb-7 px-4">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-somme-sea hover:text-somme-lagoon bg-white/90 hover:bg-white border border-somme-pebble px-3 py-1.5 rounded-xl shadow-2xs transition mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Retour à l&apos;agenda
          </Link>

          <div className="inline-flex items-center gap-1.5 bg-white/90 border border-somme-pebble text-somme-sea text-xs font-semibold px-3 py-1 rounded-full shadow-2xs mb-2.5 ml-2">
            <Smartphone className="w-3.5 h-3.5 text-amber-500" />
            <span>Facultatif • Gratuit • Sans inscription</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-somme-sea tracking-tight">
            Ajouter l&apos;agenda sur votre téléphone 📱
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 leading-relaxed">
            L&apos;agenda fonctionne directement sur internet sans rien installer. Si vous souhaitez
            garder l&apos;icône <strong>Sortir 80</strong> à portée de main sur votre écran
            d&apos;accueil, voici comment faire en quelques secondes.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-700">
            <span className="inline-flex items-center gap-1.5 bg-white/85 border border-somme-pebble/80 px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-somme-marsh" /> Aucun compte à créer
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/85 border border-somme-pebble/80 px-3 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Accès direct aux sorties du 80
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-2xl mx-auto px-4 mt-7 space-y-6 text-sm">
        {/* Statut déjà installé ou bouton direct si disponible */}
        {isInstalled && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-5 flex items-start gap-3.5 text-emerald-950">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-base">L&apos;agenda est déjà ajouté sur votre appareil !</h2>
              <p className="text-xs sm:text-sm text-emerald-800 mt-1">
                Vous pouvez le retrouver directement depuis l&apos;écran d&apos;accueil ou la liste
                de vos applications.
              </p>
            </div>
          </div>
        )}

        {!isInstalled && deferredPrompt && (
          <div className="bg-white border border-amber-300 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-block text-xs font-bold uppercase tracking-wide text-amber-700">
                Installation rapide disponible
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Ajouter l&apos;icône en un clic
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Votre navigateur propose l&apos;ajout direct sans quitter la page.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDirectInstall}
              disabled={installing}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition shadow-2xs disabled:opacity-60 cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
              {installing ? "Ajout en cours..." : "Installer l'appli"}
            </button>
          </div>
        )}

        {/* Bloc Android */}
        <section
          className={`bg-white rounded-3xl p-6 border shadow-xs space-y-4 ${
            device === "android" ? "border-somme-lagoon ring-2 ring-sky-100" : "border-somme-pebble"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-somme-sea">
              🤖 Sur Android (Chrome)
            </h2>
            {device === "android" && (
              <span className="text-xs font-bold bg-sky-100 text-somme-sea px-2.5 py-1 rounded-full">
                Votre appareil
              </span>
            )}
          </div>

          <ol className="space-y-3 text-slate-700 list-decimal pl-5">
            <li>
              Ouvrez <strong>Sortir dans la Somme</strong> dans <strong>Google Chrome</strong>.
            </li>
            <li>
              Appuyez sur le menu des <strong>3 points</strong>{" "}
              <span className="inline-flex items-center align-middle px-1.5 py-0.5 rounded bg-[#FAF8F3] border border-somme-pebble text-slate-800">
                <MoreVertical className="w-3.5 h-3.5" />
              </span>{" "}
              en haut à droite.
            </li>
            <li>
              Choisissez <strong>Installer l&apos;application</strong> (ou{" "}
              <strong>Ajouter à l&apos;écran d&apos;accueil</strong>), puis validez.
            </li>
          </ol>

          <p className="text-xs text-slate-500 bg-[#FAF8F3] border border-somme-pebble/80 rounded-2xl p-3.5">
            💡 <em>Astuce :</em> Si l&apos;icône n&apos;apparaît pas tout de suite sur votre écran
            d&apos;accueil, jetez un œil dans la liste de vos applications (en faisant glisser vers
            le haut).
          </p>
        </section>

        {/* Bloc iPhone / iPad */}
        <section
          className={`bg-white rounded-3xl p-6 border shadow-xs space-y-4 ${
            device === "ios" ? "border-somme-lagoon ring-2 ring-sky-100" : "border-somme-pebble"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-somme-sea">
              🍏 Sur iPhone ou iPad (Safari)
            </h2>
            {device === "ios" && (
              <span className="text-xs font-bold bg-sky-100 text-somme-sea px-2.5 py-1 rounded-full">
                Votre appareil
              </span>
            )}
          </div>

          <ol className="space-y-3 text-slate-700 list-decimal pl-5">
            <li>
              Ouvrez <strong>Sortir dans la Somme</strong> dans <strong>Safari</strong>.
            </li>
            <li>
              Appuyez sur le bouton <strong>Partager</strong>{" "}
              <span className="inline-flex items-center align-middle px-1.5 py-0.5 rounded bg-[#FAF8F3] border border-somme-pebble text-slate-800">
                <Share className="w-3.5 h-3.5" />
              </span>{" "}
              (en bas sur iPhone, en haut sur iPad).
            </li>
            <li>
              Faites défiler puis touchez <strong>Sur l&apos;écran d&apos;accueil</strong>, puis
              appuyez sur <strong>Ajouter</strong> en haut à droite.
            </li>
          </ol>
        </section>

        {/* Rappel rassurant en bas */}
        <div className="bg-white/80 border border-somme-pebble rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            Pas envie d&apos;ajouter d&apos;icône ? Vous pouvez consulter l&apos;agenda à tout
            moment directement depuis votre navigateur.
          </span>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-somme-sea hover:bg-somme-lagoon text-white font-bold transition shrink-0"
          >
            Voir les sorties
          </Link>
        </div>
      </div>
    </div>
  );
}

