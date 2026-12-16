"use client";

import { useCallback, useEffect, useState } from "react";

export interface LocalisationState {
  commune: string;
  lat: number | null;
  lon: number | null;
  source?: "gps" | "commune" | "default";
}

const STORAGE_KEY = "somme_localisation_v1";

const DEFAULT_LOCALISATION: LocalisationState = {
  commune: "Amiens",
  lat: 49.894067,
  lon: 2.295753,
  source: "default",
};

function readStoredLocalisation(): LocalisationState {
  if (typeof window === "undefined") {
    return DEFAULT_LOCALISATION;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LOCALISATION;
    const parsed = JSON.parse(raw) as Partial<LocalisationState>;
    return {
      commune:
        typeof parsed.commune === "string" && parsed.commune.trim()
          ? parsed.commune.trim()
          : DEFAULT_LOCALISATION.commune,
      lat:
        typeof parsed.lat === "number" && Number.isFinite(parsed.lat)
          ? parsed.lat
          : DEFAULT_LOCALISATION.lat,
      lon:
        typeof parsed.lon === "number" && Number.isFinite(parsed.lon)
          ? parsed.lon
          : DEFAULT_LOCALISATION.lon,
      source: parsed.source || "commune",
    };
  } catch {
    return DEFAULT_LOCALISATION;
  }
}

export function useLocalisation() {
  const [localisation, setLocalisationState] = useState<LocalisationState>(
    DEFAULT_LOCALISATION
  );

  useEffect(() => {
    setLocalisationState(readStoredLocalisation());
  }, []);

  const setLocalisation = useCallback(
    (
      next:
        | LocalisationState
        | Partial<LocalisationState>
        | ((prev: LocalisationState) => LocalisationState)
    ) => {
      setLocalisationState((prev) => {
        const resolved =
          typeof next === "function"
            ? next(prev)
            : {
                ...prev,
                ...next,
              };
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(resolved));
          } catch {
            // Ignorer les erreurs de stockage (navigation privée, quota dépassé)
          }
        }
        return resolved;
      });
    },
    []
  );

  const resetLocalisation = useCallback(() => {
    setLocalisationState(DEFAULT_LOCALISATION);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignorer
      }
    }
  }, []);

  return {
    localisation,
    setLocalisation,
    resetLocalisation,
  };
}
