export interface CommunePoint {
  name: string;
  lat: number;
  lng: number;
}

export const REFERENCE_COMMUNES_80: CommunePoint[] = [
  { name: "Abbeville", lat: 50.1055, lng: 1.8368 },
  { name: "Acheux-en-Amiénois", lat: 50.0706, lng: 2.5269 },
  { name: "Airaines", lat: 49.9656, lng: 1.9431 },
  { name: "Albert", lat: 50.0031, lng: 2.6514 },
  { name: "Amiens", lat: 49.8941, lng: 2.2958 },
  { name: "Ault", lat: 50.1014, lng: 1.4489 },
  { name: "Bray-sur-Somme", lat: 49.9403, lng: 2.7178 },
  { name: "Cayeux-sur-Mer", lat: 50.1819, lng: 1.4956 },
  { name: "Chaulnes", lat: 49.8147, lng: 2.8047 },
  { name: "Conty", lat: 49.7406, lng: 2.1517 },
  { name: "Corbie", lat: 49.9089, lng: 2.5078 },
  { name: "Crécy-en-Ponthieu", lat: 50.2519, lng: 1.8831 },
  { name: "Doullens", lat: 50.1567, lng: 2.3406 },
  { name: "Flixecourt", lat: 50.0125, lng: 2.0811 },
  { name: "Fort-Mahon-Plage", lat: 50.3414, lng: 1.5689 },
  { name: "Friville-Escarbotin", lat: 50.0906, lng: 1.5494 },
  { name: "Gamaches", lat: 49.9856, lng: 1.5608 },
  { name: "Ham", lat: 49.7464, lng: 3.0728 },
  { name: "Hangest-en-Santerre", lat: 49.7536, lng: 2.6056 },
  { name: "Le Crotoy", lat: 50.2158, lng: 1.6253 },
  { name: "Mers-les-Bains", lat: 50.0669, lng: 1.3878 },
  { name: "Montdidier", lat: 49.6481, lng: 2.5703 },
  { name: "Moreuil", lat: 49.7747, lng: 2.4831 },
  { name: "Nesle", lat: 49.7583, lng: 2.9103 },
  { name: "Nouvion", lat: 50.2119, lng: 1.7744 },
  { name: "Péronne", lat: 49.9317, lng: 2.9364 },
  { name: "Poix-de-Picardie", lat: 49.7744, lng: 1.9819 },
  { name: "Quend", lat: 50.3239, lng: 1.6367 },
  { name: "Rosières-en-Santerre", lat: 49.8147, lng: 2.7031 },
  { name: "Roye", lat: 49.6994, lng: 2.7906 },
  { name: "Rue", lat: 50.2731, lng: 1.6681 },
  { name: "Saint-Riquier", lat: 50.1339, lng: 1.9472 },
  { name: "Saint-Valery-sur-Somme", lat: 50.1881, lng: 1.6306 },
  { name: "Villers-Bretonneux", lat: 49.8669, lng: 2.5194 },
];

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function estimateDriveMinutes(distanceKm: number): number {
  // Facteur de détour routier (~1.22) à 65 km/h de moyenne départementale
  const roadKm = distanceKm * 1.22;
  return Math.max(2, Math.round((roadKm / 65) * 60));
}

export interface CalendarExportEvent {
  title: string;
  description?: string | null;
  start_date: string;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  commune_name: string;
  venue_name?: string | null;
  official_url?: string | null;
  source_url?: string | null;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function formatIcsDateTime(dateIso: string, timeIso?: string | null): string {
  const cleanDate = dateIso.replace(/-/g, "");
  if (!timeIso) return cleanDate;
  const cleanTime = timeIso.slice(0, 8).replace(/:/g, "").padEnd(6, "0");
  return `${cleanDate}T${cleanTime}`;
}

export function downloadEventsIcs(
  events: CalendarExportEvent[],
  filename = "sorties-somme.ics"
): void {
  if (events.length === 0) return;

  const nowStamp =
    new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Somme entre Terre & Mer//Sortir en Somme//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  events.forEach((ev, idx) => {
    const hasTime = Boolean(ev.start_time);
    const dtStart = formatIcsDateTime(ev.start_date, ev.start_time);
    const endDate = ev.end_date || ev.start_date;
    const dtEnd = hasTime
      ? formatIcsDateTime(endDate, ev.end_time || ev.start_time)
      : formatIcsDateTime(endDate);

    const location = [ev.venue_name, ev.commune_name, "Somme (80)"]
      .filter(Boolean)
      .join(", ");
    const link = ev.official_url || ev.source_url || "";
    const desc = [ev.description?.trim(), link ? `Infos : ${link}` : ""]
      .filter(Boolean)
      .join("\n\n");

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:sortir-somme-${ev.start_date}-${idx}-${Date.now()}@somme80`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(hasTime ? `DTSTART:${dtStart}` : `DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(hasTime ? `DTEND:${dtEnd}` : `DTEND;VALUE=DATE:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);
    lines.push(`LOCATION:${escapeIcsText(location)}`);
    if (desc) {
      lines.push(`DESCRIPTION:${escapeIcsText(desc)}`);
    }
    lines.push("END:VEVENT");
  });

  lines.push("END:VCALENDAR");

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function reverseGeocodeFrance(
  lat: number,
  lng: number
): Promise<string> {
  try {
    const res = await fetch(
      `https://api-adresse.data.gouv.fr/reverse/?lon=${lng}&lat=${lat}&limit=1`
    );
    if (!res.ok) return "Position actuelle";
    const data = await res.json();
    const feature = data?.features?.[0];
    if (!feature) return "Position actuelle";

    const props = feature.properties;
    // Priorité : libellé complet (rue + ville), sinon nom de la commune
    return props.label || props.city || "Position actuelle";
  } catch {
    return "Position actuelle";
  }
}
