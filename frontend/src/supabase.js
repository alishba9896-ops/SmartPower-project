import { createClient } from "@supabase/supabase-js";

const runtimeConfig = window.SMARTPOWER_CONFIG || {};
const url = import.meta.env.VITE_SUPABASE_URL || runtimeConfig.supabaseUrl;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || runtimeConfig.supabaseAnonKey;

export const supabaseConfigured = Boolean(url && anonKey);
export const supabase = supabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    })
  : null;
