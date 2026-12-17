import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import ProfileSettings from "@/components/ProfileSettings";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (
    <ModulePage active="/settings" title="Settings" description="Manage your profile and account preferences.">
      <ProfileSettings profile={profile} />
    </ModulePage>
  );
}
