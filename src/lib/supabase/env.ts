export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** true, sobald URL und Publishable Key gesetzt sind (lokal in .env.local, auf Vercel als Env-Variablen). */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
