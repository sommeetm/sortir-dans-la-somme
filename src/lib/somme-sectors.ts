export interface SectorConfig {
  id: string;
  label: string;
  emoji: string;
  communes: string[];
}

export const SECTORS: SectorConfig[] = [
  {
    id: "littoral",
    label: "Littoral & Baie de Somme",
    emoji: "🌊",
    communes: [
      "Mers-les-Bains",
      "Rue",
      "Cayeux-sur-Mer",
      "Saint-Valery-sur-Somme",
      "Fort-Mahon-Plage",
      "Le Crotoy",
      "Noyelles-sur-Mer",
    ],
  },
  {
    id: "ponthieu-vimeu",
    label: "Abbeville, Ponthieu-Vimeu & Nord",
    emoji: "🌾",
    communes: [
      "Abbeville",
      "Flixecourt",
      "Gamaches",
      "Saint-Riquier",
      "Crécy-en-Ponthieu",
      "Doullens",
      "Vignacourt",
      "Berteaucourt-les-Dames",
      "Bettencourt-Saint-Ouen",
      "Canaples",
      "Halloy-lès-Pernois",
      "Long",
      "Maisnières",
      "Saint-Léger-lès-Domart",
      "Ville-le-Marclet",
      "Vitz-sur-Authie",
    ],
  },
  {
    id: "amienois",
    label: "Amiens & Vallée de la Somme",
    emoji: "🌿",
    communes: [
      "Amiens",
      "Ailly-sur-Noye",
      "Ailly-sur-Somme",
      "Argœuves",
      "Cavillon",
      "Crouy-Saint-Pierre",
      "La Chaussée-Tirancourt",
      "Picquigny",
    ],
  },
  {
    id: "santerre-haute-somme",
    label: "Santerre & Haute-Somme",
    emoji: "🌻",
    communes: [
      "Péronne",
      "Bray-sur-Somme",
      "Ham",
      "Nesle",
    ],
  },
];

export function normalizeCommune(name: string): string {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function classifySector(communeName: string): string {
  const norm = normalizeCommune(communeName);
  for (const sector of SECTORS) {
    if (sector.communes.some((c) => normalizeCommune(c) === norm)) {
      return sector.id;
    }
  }
  return "autres";
}
