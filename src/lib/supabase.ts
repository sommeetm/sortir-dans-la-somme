import { createClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://rrqnzphqrizsjldgeoap.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJycW56cGhxcml6c2psZGdlb2FwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NzQ4NDAsImV4cCI6MjExMTM1MDg0MH0.TkHI04wjUoKg9XJ0CfPtcWW5I89bYvGGKaFUZteydRs";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type EventStatus =
  | "to_verify"
  | "validated"
  | "published"
  | "modified"
  | "cancelled"
  | "expired"
  | "refused";

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  schedule_details: string | null;
  commune_insee: string | null;
  commune_name: string;
  venue_name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  is_exact_location: boolean;
  is_free: boolean | null;
  price_details: string | null;
  is_family_friendly: boolean;
  location_environment: "indoor" | "outdoor" | "both" | "unknown";
  is_featured: boolean;
  image_url: string | null;
  image_copyright: string | null;
  official_url: string | null;
  organizer_name: string | null;
  status: EventStatus;
  source_url: string | null;
  quality_alerts: string[];
  event_categories?: {
    categories: {
      id: number;
      slug: string;
      name: string;
    };
  }[];
}
