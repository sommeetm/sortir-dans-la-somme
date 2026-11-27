import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type EventStatus =
  | 'to_verify'
  | 'validated'
  | 'published'
  | 'modified'
  | 'cancelled'
  | 'expired'
  | 'refused';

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
  location_environment: 'indoor' | 'outdoor' | 'both' | 'unknown';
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
