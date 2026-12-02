export type TileIconKey =
  | "sparkles"
  | "compass"
  | "umbrella"
  | "dices"
  | "calendar"
  | "plus";

export interface SommeServiceTile {
  id: string;
  title: string;
  shortMobileLabel: string;
  badge: string;
  description: string;
  href: string;
  icon: TileIconKey;
  tone: "amber" | "sea" | "lagoon" | "emerald" | "slate";
  featured?: boolean;
}

export const SOMME_SERVICE_TILES: SommeServiceTile[] = [
  {
    id: "ce-week-end",
    title: "Que faire ce week-end ?",
    shortMobileLabel: "Ce week-end",
    badge: "Sélection 80",
    description: "Les sorties du vendredi au dimanche classées par secteur de la Somme.",
    href: "/ce-week-end",
    icon: "sparkles",
    tone: "amber",
    featured: true,
  },
  {
    id: "autour-de-moi",
    title: "Autour de chez moi",
    shortMobileLabel: "Autour de moi",
    badge: "Radar & Carnet",
    description: "À 5, 10, 20 ou 30 km de votre commune, avec carnet et export agenda (.ics).",
    href: "/autour-de-moi",
    icon: "compass",
    tone: "sea",
    featured: true,
  },
  {
    id: "plan-b-meteo",
    title: "Plan B Météo",
    shortMobileLabel: "Plan B Météo",
    badge: "15 villes",
    description: "Sortir au sec ou au grand air selon la météo locale du jour ou du week-end.",
    href: "/plan-b-meteo",
    icon: "umbrella",
    tone: "lagoon",
    featured: true,
  },
  {
    id: "sortie-surprise",
    title: "Sortie surprise petit budget",
    shortMobileLabel: "Surprise budget",
    badge: "Tirage au sort",
    description: "Une idée tirée au sort selon votre budget (Gratuit, ≤ 10 €, ≤ 20 €) et secteur.",
    href: "/sortie-surprise",
    icon: "dices",
    tone: "emerald",
    featured: true,
  },
  {
    id: "agenda-complet",
    title: "Tout l'agenda de la Somme",
    shortMobileLabel: "Tout l'agenda",
    badge: "Catalogue",
    description: "Parcourir l'ensemble des événements publiés dans le département.",
    href: "/agenda",
    icon: "calendar",
    tone: "slate",
  },
];
