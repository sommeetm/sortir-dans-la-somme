import MapNavLink from "@/components/MapNavLink";
import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { CloudRain, Compass, Sparkles, Smartphone } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://sortirdanslasomme.toutpres.org"),
  title: "Sortir dans la Somme — Agenda des sorties et événements (80)",
  description:
    "Toutes les idées de sorties dans la Somme, au même endroit ! Marchés, réderies, festivals, patrimoine et balades nature d'Amiens à la Baie de Somme.",
  verification: {
    google: "7u2h4GsglDdPAkCuoAa5sa3riQjx_7AYCAu-Y_o-xwg",
  },
  manifest: `/manifest.json`,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Sortir 80",
  },
  icons: [
    { rel: "icon", url: `/favicon.ico` },
    { rel: "apple-touch-icon", url: `/icon-192.png`, sizes: "192x192" },
    { rel: "icon", url: `/icon-192.png`, sizes: "192x192" },
    { rel: "icon", url: `/icon-512.png`, sizes: "512x512" },
  ],
  openGraph: {
    title: "Sortir dans la Somme",
    description: "Toutes les idées de sorties dans la Somme, au même endroit !",
    locale: "fr_FR",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="min-h-screen flex flex-col bg-somme-sand text-slate-800 antialiased">
        <header className="bg-somme-sea text-white shadow-md sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden bg-white ring-2 ring-white/80 shadow-sm shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                <img
                  src={`/logo-somme-terre-mer.jpg`}
                  alt="Logo Somme, entre Terre & Mer"
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </div>
              <div>
                <span className="font-bold text-lg sm:text-xl tracking-tight block leading-none">
                  Sortir dans la Somme
                </span>
                <span className="text-xs text-sky-200 block mt-0.5">
                  Toutes les idées de sorties dans la Somme, au même endroit !
                </span>
              </div>
            </Link>

            <nav className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 text-sm font-medium">
              <Link href="/" className="hover:text-sky-200 transition px-1.5 py-1">
                Agenda
              </Link>
              <Link
                href="/autour-de-moi/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
              >
                <Compass className="w-4 h-4 text-sky-200" />
                Autour de moi
              </Link>
              <Link
                href="/plan-b-meteo/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
              >
                <CloudRain className="w-4 h-4 text-sky-200" />
                Plan B météo
              </Link>
              <Link
                href="/sortie-surprise/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                Sortie surprise
              </Link>
              <Link
                href="/proposer/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition shadow-2xs"
              >
                Proposer un événement
              </Link>
              <MapNavLink />
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-slate-900 text-slate-300 mt-16 py-10 px-4">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <div>
              <p className="font-semibold text-white text-base">
                Sortir dans la Somme (80)
              </p>
              <p className="text-sm text-slate-400 mt-1">
                <span className="text-sky-300 font-medium">
                  « Somme, entre Terre et mer »
                </span>
              </p>
              <p className="text-xs text-slate-500 mt-2">
                Données vérifiées et sourcées (DATAtourisme, offices de tourisme et organisateurs locaux).
              </p>
            </div>
            <div className="flex flex-col sm:items-end gap-2.5 text-xs text-slate-400">
              <Link
                href="/installer/"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-sky-200 border border-slate-700 font-medium transition"
              >
                <Smartphone className="w-3.5 h-3.5" />
                Ajouter l&apos;agenda sur votre téléphone
              </Link>
              <span>© {new Date().getFullYear()} Somme, entre Terre &amp; Mer</span>
            </div>
          </div>
        </footer>

        {/* Cloudflare Web Analytics */}
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "72b6a964f50b4804b2a9bdd379fe62ca"}'
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
