import { supabase } from "@/lib/supabase";

export interface SectorConfig {
  id: string;
  label: string;
  emoji: string;
  postalCodes: string[];
  communes: string[];
}

export const SECTORS: SectorConfig[] = [
  {
    id: "littoral",
    label: "Littoral & Baie de Somme",
    emoji: "🌊",
    postalCodes: [
      "80120",
      "80230",
      "80350",
      "80410",
      "80460",
      "80550",
      "80860",
      "80880",
    ],
    communes: [
      "Mers-les-Bains",
      "Saint-Quentin-la-Motte-Croix-au-Bailly",
      "Ault",
      "Rue",
      "Cayeux-sur-Mer",
      "Saint-Valery-sur-Somme",
      "Fort-Mahon-Plage",
      "Quend",
      "Le Crotoy",
      "Noyelles-sur-Mer",
      "Favières",
      "Villers-sur-Authie",
      "Lanchères",
      "Pendé",
      "Friaucourt",
      "Woignarue",
      "Ponthoile",
    ],
  },
  {
    id: "ponthieu-vimeu",
    label: "Ponthieu & Vimeu",
    emoji: "🌾",
    postalCodes: [
      "80100",
      "80130",
      "80132",
      "80135",
      "80140",
      "80150",
      "80210",
      "80220",
      "80270",
      "80370",
      "80490",
      "80510",
      "80520",
      "80570",
      "80580",
      "80600",
      "80690",
      "80750",
      "80770",
      "80870",
      "80960",
    ],
    communes: [
      "Abbeville",
      "Gamaches",
      "Saint-Riquier",
      "Crécy-en-Ponthieu",
      "Nouvion",
      "Nouvion-en-Ponthieu",
      "Doullens",
      "Long",
      "Maisnières",
      "Maisnières-en-Vimeu",
      "Vitz-sur-Authie",
      "Friville-Escarbotin",
      "Feuquières-en-Vimeu",
      "Airaines",
      "Hallencourt",
      "Oisemont",
      "Ailly-le-Haut-Clocher",
      "Bernaville",
      "Beauval",
      "Beauquesne",
      "Pont-Remy",
      "Bouillancourt-en-Séry",
      "Beauchamps",
      "Biencourt",
      "Béthencourt-sur-Mer",
      "Tully",
      "Woincourt",
      "Dargnies",
      "Embreville",
      "Saint-Blimont",
      "Moyenneville",
      "Candas",
    ],
  },
  {
    id: "val-de-nievre",
    label: "Val de Nièvre",
    emoji: "🏞️",
    postalCodes: [
      "80310",
      "80420",
      "80610",
      "80620",
      "80650",
      "80670",
      "80830",
    ],
    communes: [
      "Flixecourt",
      "Vignacourt",
      "Berteaucourt-les-Dames",
      "Bettencourt-Saint-Ouen",
      "Saint-Ouen",
      "Canaples",
      "Halloy-lès-Pernois",
      "Pernois",
      "Saint-Léger-lès-Domart",
      "Domart-en-Ponthieu",
      "Ville-le-Marclet",
      "L'Étoile",
      "Bouchon",
      "Condé-Folie",
      "Hangest-sur-Somme",
      "Bourdon",
      "Yzeux",
      "Picquigny",
      "La Chaussée-Tirancourt",
      "Crouy-Saint-Pierre",
      "Belloy-sur-Somme",
    ],
  },
  {
    id: "amienois-val-de-somme",
    label: "Amiens & Val de Somme",
    emoji: "🌿",
    postalCodes: [
      "80000",
      "80080",
      "80090",
      "80260",
      "80330",
      "80440",
      "80450",
      "80470",
      "80480",
      "80560",
      "80680",
      "80800",
    ],
    communes: [
      "Amiens",
      "Ailly-sur-Somme",
      "Argœuves",
      "Corbie",
      "Camon",
      "Longueau",
      "Rivery",
      "Salouël",
      "Dury",
      "Boves",
      "Glisy",
      "Villers-Bretonneux",
      "Villers-Bocage",
      "Naours",
      "Poulainville",
      "Sains-en-Amiénois",
      "Saint-Fuscien",
      "Pont-de-Metz",
      "Saleux",
      "Cagny",
      "Flesselles",
    ],
  },
  {
    id: "val-de-noye-avre",
    label: "Val de Noye & Avre",
    emoji: "🌳",
    postalCodes: [
      "80110",
      "80160",
      "80250",
      "80290",
      "80500",
      "80540",
      "80640",
      "80710",
    ],
    communes: [
      "Conty",
      "Poix-de-Picardie",
      "Ailly-sur-Noye",
      "Moreuil",
      "Montdidier",
      "Hornoy-le-Bourg",
      "Quevauvillers",
      "Molliens-Dreuil",
      "Cavillon",
      "Lœuilly",
      "Ô-de-Selle",
      "Plachy-Buyon",
      "Prouzel",
      "Essertaux",
      "Beaucamps-le-Vieux",
    ],
  },
  {
    id: "santerre-haute-somme",
    label: "Santerre & Haute-Somme",
    emoji: "🌻",
    postalCodes: [
      "80170",
      "80190",
      "80200",
      "80240",
      "80300",
      "80320",
      "80340",
      "80360",
      "80400",
      "80700",
      "80740",
      "80910",
    ],
    communes: [
      "Péronne",
      "Bray-sur-Somme",
      "Ham",
      "Nesle",
      "Albert",
      "Roye",
      "Rosières-en-Santerre",
      "Chaulnes",
      "Hangest-en-Santerre",
      "Arvillers",
      "Harbonnières",
      "Combles",
      "Roisel",
      "Épehy",
      "Moislains",
      "Cléry-sur-Somme",
      "Cappy",
      "Flers",
    ],
  },
];

const DEFAULT_SECTOR_ID = "amienois-val-de-somme";

export function normalizeCommune(name: string): string {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’-]/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

export function extractSommePostalCode(...texts: Array<string | null | undefined>): string | null {
  for (const t of texts) {
    if (!t) continue;
    const match = String(t).match(/\b(80\d{3})\b/);
    if (match) return match[1];
  }
  return null;
}

export function createEmptySectorGroups<T>(): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const s of SECTORS) {
    groups[s.id] = [];
  }
  return groups;
}

export function classifySector(
  communeName: string,
  postalCode?: string | null,
  dynamicMap?: Record<string, string>,
  address?: string | null
): string {
  const norm = normalizeCommune(communeName);

  // 1. Priorité à la table dynamique Supabase (si la commune y est enregistrée)
  if (dynamicMap && norm && dynamicMap[norm]) {
    return dynamicMap[norm];
  }

  // 2. Correspondance exacte sur les communes listées (gère les exceptions de CP)
  for (const sector of SECTORS) {
    if (sector.communes.some((c) => normalizeCommune(c) === norm)) {
      return sector.id;
    }
  }

  // 3. Extraction automatique du code postal 80xxx (colonne, adresse ou nom)
  const cleanCp = extractSommePostalCode(postalCode, address, communeName);
  if (cleanCp) {
    for (const sector of SECTORS) {
      if (sector.postalCodes.includes(cleanCp)) {
        return sector.id;
      }
    }
  }

  return DEFAULT_SECTOR_ID;
}

export async function fetchDynamicCommuneSectorMap(): Promise<
  Record<string, string>
> {
  const { data, error } = await supabase.from("communes").select("*");

  if (error || !data) return {};

  const map: Record<string, string> = {};
  for (const row of data as Array<Record<string, unknown>>) {
    const rawName = String(
      row.name ?? row.commune_name ?? row.nom ?? ""
    ).trim();
    const rawCp = String(
      row.postal_code ?? row.code_postal ?? row.cp ?? ""
    ).trim();
    const explicitSector = String(row.sector_id ?? row.secteur ?? "").trim();

    if (!rawName) continue;
    const norm = normalizeCommune(rawName);
    map[norm] = explicitSector || classifySector(rawName, rawCp);
  }
  return map;
}
