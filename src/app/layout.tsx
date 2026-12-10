import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Nunito, Inter } from "next/font/google";
import { ArrowLeft, Smartphone } from "lucide-react";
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

const focusClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${nunito.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-sable pb-24 font-sans text-body text-ink antialiased">
        <header className="bg-gradient-to-b from-surface to-[#FDE3BF] border-b border-line text-ink">
          <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3.5 min-w-0">
                <a
                  href="https://toutpres.org/"
                  aria-label="Accueil Tout près ! dans la Somme"
                  className={`w-11 h-11 shrink-0 rounded-full overflow-hidden flex items-center justify-center ${focusClass}`}
                >
                  <img
                    src="/logo-toutpres.svg"
                    alt="Tout près ! dans la Somme"
                    className="w-11 h-11 object-contain"
                  />
                </a>

                <a
                  href="https://toutpres.org/"
                  className={`font-display text-h2 font-extrabold leading-none tracking-tight text-ink hover:text-primary transition rounded-control ${focusClass}`}
                >
                  Tout près ! dans la Somme
                </a>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <a
                  href="https://toutpres.org/"
                  className={`min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-control bg-surface hover:bg-agenda-tint border border-line text-small font-display font-bold text-ink transition shrink-0 ${focusClass}`}
                >
                  <ArrowLeft className="w-4 h-4 text-agenda" aria-hidden />
                  <span>Retour au portail</span>
                </a>
              </div>
            </div>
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
