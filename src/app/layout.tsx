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
        <main className="flex-1">{children}</main>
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
