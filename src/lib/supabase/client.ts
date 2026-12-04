import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

/** Supabase-Client für Client Components ("use client"). */
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
