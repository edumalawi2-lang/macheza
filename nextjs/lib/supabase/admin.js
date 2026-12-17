import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
}

export async function findAuthUserByUsername(username) {
  const admin = createAdminClient();
  const normalized = username.trim().toLowerCase();

  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("username", normalized)
    .maybeSingle();

  if (profile?.id) {
    const { data, error } = await admin.auth.admin.getUserById(profile.id);
    if (!error && data.user) return data.user;
  }

  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 1000
    });
    if (error) throw error;
    const user = data.users.find(
      (candidate) =>
        String(candidate.user_metadata?.username || "").toLowerCase() ===
        normalized
    );
    if (user) return user;
    if (data.users.length < 1000) return null;
    page += 1;
  }
}
