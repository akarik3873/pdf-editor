import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL || '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Create a client even if keys are missing so UI can mount; calls will error.
export const supabase = createClient(url || 'http://localhost', anonKey || 'anon');

export function isSupabaseConfigured() {
  return Boolean(url && anonKey);
}
