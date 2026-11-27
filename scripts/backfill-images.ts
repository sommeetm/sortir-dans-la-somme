import { createClient } from "@supabase/supabase-js";

declare const Deno:
  | { env?: { get?: (key: string) => string | undefined } }
  | undefined;

function getEnv(key: string): string {
  const denoVal = Deno?.env?.get?.(key);
  if (typeof denoVal === "string" && denoVal.length > 0) return denoVal;
  const nodeVal = typeof process !== "undefined" ? process.env?.[key] : undefined;
  return typeof nodeVal === "string" ? nodeVal : "";
}

const SUPABASE_URL = getEnv("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = getEnv("SUPABASE_SERVICE_ROLE_KEY");
const SERPER_API_KEY = getEnv("SERPER_API_KEY");
const BATCH_SIZE = Number(getEnv("BATCH_SIZE") || "50");
const DRY_RUN = getEnv("DRY_RUN") === "true";

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis.");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const THEMATIC_IMAGES = {
  marche:
    "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1000&q=80",
  concert:
    "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1000&q=80",
  sport:
    "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1000&q=80",
  nature:
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
  patrimoine:
    "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=1000&q=80",
  default:
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80",
};

function normalizeText(val: string): string {
  return String(val || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function isValidImageUrl(url: string): boolean {
  if (!url.startsWith("https://") && !url.startsWith("http://")) return false;
  const lower = url.toLowerCase();
  const forbiddenExt = [
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".zip",
    ".mp4",
    ".mp3",
    ".svg",
  ];
  if (forbiddenExt.some((ext) => lower.includes(ext))) return false;
  const forbiddenHosts = ["lookaside.fbsbx.com", "instagram.com", "facebook.com"];
  if (forbiddenHosts.some((host) => lower.includes(host))) return false;
  return true;
}

function pickThematicImage(title: string, description = ""): string {
  const norm = normalizeText(`${title} ${description}`);

  if (norm.includes("marche") || norm.includes("noel")) {
    return THEMATIC_IMAGES.marche;
  }
  if (
    norm.includes("concert") ||
    norm.includes("spectacle") ||
    norm.includes("festival") ||
    norm.includes("danse") ||
    norm.includes("theatre")
  ) {
    return THEMATIC_IMAGES.concert;
  }
  if (
    norm.includes("sport") ||
    norm.includes("course") ||
    norm.includes("trail") ||
    norm.includes("tournoi") ||
    norm.includes("velo")
  ) {
    return THEMATIC_IMAGES.sport;
  }
  if (
    norm.includes("baie") ||
    norm.includes("nature") ||
    norm.includes("randonnee") ||
    norm.includes("balade") ||
    norm.includes("marais")
  ) {
    return THEMATIC_IMAGES.nature;
  }
  if (
    norm.includes("musee") ||
    norm.includes("chateau") ||
    norm.includes("archive") ||
    norm.includes("patrimoine") ||
    norm.includes("visite")
  ) {
    return THEMATIC_IMAGES.patrimoine;
  }
  return THEMATIC_IMAGES.default;
}

async function searchImageSerper(
  title: string,
  communeName: string | null
): Promise<string | null> {
  if (!SERPER_API_KEY) return null;

  const cleanTitle = title.replace(/^(CONCERT|ATELIER|STAGE|EXPO)\s*:\s*/i, "").trim();
  const query = `${cleanTitle} ${communeName || ""} Somme`.trim();

  try {
    const res = await fetch("https://google.serper.dev/images", {
      method: "POST",
      headers: {
        "X-API-KEY": SERPER_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, num: 6 }),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      images?: Array<{ imageUrl?: string; imageWidth?: number; imageHeight?: number }>;
    };

    for (const img of json.images ?? []) {
      const url = String(img.imageUrl || "").trim();
      const w = Number(img.imageWidth || 0);
      const h = Number(img.imageHeight || 0);
      if (!isValidImageUrl(url)) continue;
      if (w > 0 && h > 0 && (w < 250 || h < 180)) continue;
      return url;
    }
    return null;
  } catch {
    return null;
  }
}

async function runBackfill() {
  let totalProcessed = 0;
  let fromSerper = 0;
  let fromFallback = 0;
  let errors = 0;

  while (true) {
    const { data: rows, error } = await supabase
      .from("events")
      .select("id, title, description, commune_name, image_url")
      .is("image_url", null)
      .order("start_date", { ascending: true })
      .limit(BATCH_SIZE);

    if (error) {
      console.error("Erreur lecture events :", error.message);
      break;
    }

    if (!rows || rows.length === 0) {
      console.log("Plus aucun événement avec image_url NULL.");
      break;
    }

    for (const ev of rows) {
      let resolvedUrl = await searchImageSerper(ev.title, ev.commune_name);
      if (resolvedUrl) {
        fromSerper++;
      } else {
        resolvedUrl = pickThematicImage(ev.title, ev.description ?? "");
        fromFallback++;
      }

      if (DRY_RUN) {
        console.log(`[DRY_RUN] ${ev.title} (${ev.commune_name}) -> ${resolvedUrl}`);
      } else {
        const { error: updErr } = await supabase
          .from("events")
          .update({
            image_url: resolvedUrl,
            updated_at: new Date().toISOString(),
          })
          .eq("id", ev.id);

        if (updErr) {
          console.error(`Erreur update ${ev.id} :`, updErr.message);
          errors++;
        }
      }

      totalProcessed++;
      if (SERPER_API_KEY) {
        await new Promise((r) => setTimeout(r, 200));
      }
    }

    if (DRY_RUN) break;
  }

  console.log("Terminé :", {
    totalProcessed,
    fromSerper,
    fromFallback,
    errors,
  });
}

runBackfill();
