import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { updateProfile } from "@/app/module-actions";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (
    <ModulePage active="/settings" title="Settings" description="Manage your profile and account preferences.">
      <form className="auth-form" action={updateProfile}>
        <div className="field"><label htmlFor="name">Display name</label><input id="name" name="name" defaultValue={profile?.name} required /></div>
        <div className="field"><label htmlFor="status">Status</label><input id="status" name="status" defaultValue={profile?.status || ""} /></div>
        <div className="field"><label htmlFor="theme">Theme</label><select id="theme" name="theme" defaultValue={profile?.theme || "system"}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div>
        <div className="field"><label htmlFor="font_family">Font</label><select id="font_family" name="font_family" defaultValue={profile?.font_family || "system"}><option value="system">System</option><option value="sans">Sans</option><option value="serif">Serif</option></select></div>
        <button className="btn" type="submit">Save profile</button>
      </form>
    </ModulePage>
  );
}
