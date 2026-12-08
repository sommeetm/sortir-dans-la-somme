import MapNavLink from "@/components/MapNavLink";
import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Nunito, Inter } from "next/font/google";
import { CloudRain, Compass, Sparkles, Smartphone } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-nunito",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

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
    <html lang="fr" className={`${nunito.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-sable pb-24 font-sans text-body text-ink antialiased">
        <header className="bg-gradient-to-b from-[#FDE3BF] to-sable border-b border-line text-ink sticky top-0 z-40">
          <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-3 group min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden bg-surface ring-2 ring-line shadow-card shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                <img
                  src={`/logo-somme-terre-mer.jpg`}
                  alt="Logo Somme, entre Terre & Mer"
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </div>
              <div className="min-w-0">
                <span className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-primary block leading-none truncate">
                  Sortir dans la Somme
                </span>
                <span className="text-small text-ink-soft block mt-0.5 truncate">
                  Toutes les idées de sorties dans la Somme, au même endroit !
                </span>
              </div>
            </Link>

            <nav
              aria-label="Navigation principale"
              className="flex flex-wrap items-center gap-2 sm:gap-3 text-small font-medium"
            >
              <Link
                href="/"
                className="min-h-11 inline-flex items-center hover:text-primary transition px-2 py-1 rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Agenda
              </Link>
              <Link
                href="/autour-de-moi/"
                className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-surface hover:bg-primary-tint text-ink border border-line text-small font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Compass className="w-4 h-4 text-primary" aria-hidden />
                Autour de moi
              </Link>
              <Link
                href="/plan-b-meteo/"
                className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-surface hover:bg-meteo-tint text-ink border border-line text-small font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <CloudRain className="w-4 h-4 text-meteo" aria-hidden />
                Plan B météo
              </Link>
              <Link
                href="/sortie-surprise/"
                className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-surface hover:bg-amber-tint text-ink border border-line text-small font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Sparkles className="w-4 h-4 text-agenda" aria-hidden />
                Sortie surprise
              </Link>
              <Link
                href="/proposer/"
                className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control bg-amber hover:bg-amber/90 text-ink font-display text-small font-extrabold transition shadow-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
                className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-sky-200 border border-slate-700 font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden />
                Ajouter l&apos;agenda sur votre téléphone
              </Link>
              <span>© {new Date().getFullYear()} Somme, entre Terre &amp; Mer</span>
            </div>
          </div>
        </footer>

        <BottomNav active="agenda" />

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
