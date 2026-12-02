import { haversineKm } from "@/lib/somme-geo";

export interface WeatherCity {
  id: string;
  name: string;
  sectorId: string;
  lat: number;
  lng: number;
}

// Les 15 villes repères couvrant l'ensemble des bassins de vie de la Somme (80)
export const WEATHER_CITIES_80: WeatherCity[] = [
  // Littoral & Baie de Somme
  { id: "rue", name: "Rue", sectorId: "baie-littoral", lat: 50.2731, lng: 1.6681 },
  { id: "saint-valery", name: "Saint-Valery", sectorId: "baie-littoral", lat: 50.1881, lng: 1.6306 },
  { id: "mers", name: "Mers-les-Bains", sectorId: "baie-littoral", lat: 50.0669, lng: 1.3878 },

  // Abbevillois & Vimeu
  { id: "abbeville", name: "Abbeville", sectorId: "baie-littoral", lat: 50.1055, lng: 1.8368 },
  { id: "friville", name: "Friville-Escarbotin", sectorId: "baie-littoral", lat: 50.0906, lng: 1.5494 },

  // Amiénois, Nord & Sud-Ouest
  { id: "amiens", name: "Amiens", sectorId: "amiens-vallee", lat: 49.8941, lng: 2.2958 },
  { id: "doullens", name: "Doullens", sectorId: "amiens-vallee", lat: 50.1567, lng: 2.3406 },
  { id: "corbie", name: "Corbie", sectorId: "amiens-vallee", lat: 49.9089, lng: 2.5078 },
  { id: "poix", name: "Poix-de-Picardie", sectorId: "amiens-vallee", lat: 49.7744, lng: 1.9819 },

  // Haute-Somme
  { id: "albert", name: "Albert", sectorId: "haute-somme", lat: 50.0031, lng: 2.6514 },
  { id: "peronne", name: "Péronne", sectorId: "haute-somme", lat: 49.9317, lng: 2.9364 },
  { id: "ham", name: "Ham", sectorId: "haute-somme", lat: 49.7464, lng: 3.0728 },

  // Santerre & Plateau Picard
  { id: "montdidier", name: "Montdidier", sectorId: "santerre-plateau", lat: 49.6481, lng: 2.5703 },
  { id: "roye", name: "Roye", sectorId: "santerre-plateau", lat: 49.6994, lng: 2.7906 },
  { id: "moreuil", name: "Moreuil", sectorId: "santerre-plateau", lat: 49.7747, lng: 2.4831 },
];

export interface DailyForecast {
  date: string; // YYYY-MM-DD
  weatherCode: number;
  tempMin: number;
  tempMax: number;
  precipProbMax: number;
}

export interface CityForecast {
  city: WeatherCity;
  daily: DailyForecast[];
}

export type SettingType = "indoor" | "outdoor" | "mixed";

export function describeWmoCode(code: number): {
  label: string;
  emoji: string;
  isWetOrCold: boolean;
} {
  if (code === 0) return { label: "Ciel dégagé", emoji: "☀️", isWetOrCold: false };
  if (code === 1 || code === 2) return { label: "Éclaircies", emoji: "🌤️", isWetOrCold: false };
  if (code === 3) return { label: "Très nuageux", emoji: "☁️", isWetOrCold: false };
  if (code === 45 || code === 48) return { label: "Brouillard", emoji: "🌫️", isWetOrCold: true };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: "Pluie / Averses", emoji: "🌧️", isWetOrCold: true };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: "Neige / Giboulées", emoji: "❄️", isWetOrCold: true };
  }
  if (code >= 95) return { label: "Orages", emoji: "⛈️", isWetOrCold: true };
  return { label: "Variable", emoji: "⛅", isWetOrCold: false };
}

export async function fetchSommeCitiesForecast(): Promise<CityForecast[]> {
  const lats = WEATHER_CITIES_80.map((c) => c.lat).join(",");
  const lngs = WEATHER_CITIES_80.map((c) => c.lng).join(",");
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FParis&forecast_days=7`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Impossible de récupérer les prévisions Open-Meteo.");
  }

  const raw = await res.json();
  const list = Array.isArray(raw) ? raw : [raw];

  return WEATHER_CITIES_80.map((city, index) => {
    const item = list[index];
    const d = item?.daily;
    const dates: string[] = d?.time ?? [];
    const daily: DailyForecast[] = dates.map((date, i) => ({
      date,
      weatherCode: Number(d?.weather_code?.[i] ?? 3),
      tempMin: Math.round(Number(d?.temperature_2m_min?.[i] ?? 5)),
      tempMax: Math.round(Number(d?.temperature_2m_max?.[i] ?? 10)),
      precipProbMax: Number(d?.precipitation_probability_max?.[i] ?? 20),
    }));
    return { city, daily };
  });
}

export function findNearestWeatherCity(
  lat: number | null,
  lng: number | null
): WeatherCity {
  if (lat === null || lng === null) {
    return WEATHER_CITIES_80.find((c) => c.id === "amiens") ?? WEATHER_CITIES_80[0];
  }
  let best = WEATHER_CITIES_80[0];
  let bestDist = Infinity;
  for (const c of WEATHER_CITIES_80) {
    const d = haversineKm(lat, lng, c.lat, c.lng);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

const INDOOR_KEYWORDS = [
  "salle",
  "théâtre",
  "theatre",
  "cinéma",
  "cinema",
  "musée",
  "musee",
  "église",
  "eglise",
  "cathédrale",
  "cathedrale",
  "médiathèque",
  "mediatheque",
  "bibliothèque",
  "bibliotheque",
  "exposition",
  "concert",
  "spectacle",
  "conférence",
  "conference",
  "atelier",
  "loto",
  "auditorium",
  "espace culturel",
  "centre culturel",
  "foyer",
  "gymnase",
  "piscine",
  "château",
  "chateau",
];

const OUTDOOR_KEYWORDS = [
  "randonnée",
  "randonnee",
  "balade",
  "marche",
  "plein air",
  "extérieur",
  "exterieur",
  "parc",
  "jardin",
  "baie",
  "plage",
  "forêt",
  "foret",
  "étang",
  "etang",
  "marais",
  "brocante",
  "vide-grenier",
  "course",
  "trail",
  "vélo",
  "velo",
  "place ",
  "parvis",
];

export function classifyEventSetting(ev: {
  title: string;
  description?: string | null;
  venue_name?: string | null;
  categoryNames?: string[];
}): SettingType {
  const haystack = [
    ev.title,
    ev.venue_name ?? "",
    ev.description ?? "",
    ...(ev.categoryNames ?? []),
  ]
    .join(" ")
    .toLowerCase();

  let indoorScore = 0;
  let outdoorScore = 0;

  for (const kw of INDOOR_KEYWORDS) {
    if (haystack.includes(kw)) indoorScore += 1;
  }
  for (const kw of OUTDOOR_KEYWORDS) {
    if (haystack.includes(kw)) outdoorScore += 1;
  }

  const catsJoined = (ev.categoryNames ?? []).join(" ").toLowerCase();
  if (
    catsJoined.includes("concert") ||
    catsJoined.includes("exposition") ||
    catsJoined.includes("patrimoine")
  ) {
    indoorScore += 2;
  }
  if (
    catsJoined.includes("nature") ||
    catsJoined.includes("randonn") ||
    catsJoined.includes("sport")
  ) {
    outdoorScore += 2;
  }

  if (indoorScore > outdoorScore) return "indoor";
  if (outdoorScore > indoorScore) return "outdoor";
  return "mixed";
}
