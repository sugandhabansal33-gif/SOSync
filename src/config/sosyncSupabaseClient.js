import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
const supabaseUrl = env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const isSosyncSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-ref') &&
  !supabaseAnonKey.includes('your-supabase')
);

/**
 * Dedicated Supabase client for the SOSync Emergency Response module.
 * Uses an isolated auth storageKey ('sosync-emergency-auth').
 */
export const sosyncSupabase = isSosyncSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storageKey: 'sosync-emergency-auth',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
