export function getSupabaseConfigurationError() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return "Supabase is not configured. Add your project URL and anon key to .env.local.";
  }
  if (!/^https?:\/\/\S+$/.test(url) || anonKey === "placeholder") {
    return "Supabase credentials are invalid. Replace the placeholder values in .env.local.";
  }
  return null;
}
