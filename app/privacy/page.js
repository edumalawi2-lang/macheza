import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { updatePrivacy } from "@/app/module-actions";

export default async function PrivacyPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: privacy } = await supabase.from("privacy_settings").select("*").eq("user_id", user.id).maybeSingle();
  return (
    <ModulePage active="/privacy" title="Privacy" description="Choose who can see your presence and profile.">
      <form className="auth-form" action={updatePrivacy}>
        <div className="field">
          <label htmlFor="last_seen_visibility">Last seen visibility</label>
          <select id="last_seen_visibility" name="last_seen_visibility" defaultValue={privacy?.last_seen_visibility || "contacts"}>
            <option value="everyone">Everyone</option>
            <option value="contacts">Contacts</option>
            <option value="nobody">Nobody</option>
          </select>
        </div>
        <div className="field"><label htmlFor="online_visibility">Online visibility</label><select id="online_visibility" name="online_visibility" defaultValue={privacy?.online_visibility || "same_as_last_seen"}><option value="same_as_last_seen">Same as last seen</option><option value="everyone">Everyone</option><option value="nobody">Nobody</option></select></div>
        <div className="field"><label htmlFor="profile_photo_visibility">Profile photo</label><select id="profile_photo_visibility" name="profile_photo_visibility" defaultValue={privacy?.profile_photo_visibility || "everyone"}><option value="everyone">Everyone</option><option value="contacts">Contacts</option><option value="nobody">Nobody</option></select></div>
        <div className="field"><label htmlFor="stories_visibility">Stories</label><select id="stories_visibility" name="stories_visibility" defaultValue={privacy?.stories_visibility || "contacts"}><option value="everyone">Everyone</option><option value="contacts">Contacts</option><option value="nobody">Nobody</option></select></div>
        <div className="field"><label htmlFor="default_post_visibility">Default post visibility</label><select id="default_post_visibility" name="default_post_visibility" defaultValue={privacy?.default_post_visibility || "everyone"}><option value="everyone">Everyone</option><option value="contacts">Contacts</option><option value="only_me">Only me</option></select></div>
        <div className="field"><label htmlFor="group_invites">Group invites</label><select id="group_invites" name="group_invites" defaultValue={privacy?.group_invites || "contacts"}><option value="everyone">Everyone</option><option value="contacts">Contacts</option><option value="nobody">Nobody</option></select></div>
        <label className="check-field"><input type="checkbox" name="read_receipts" defaultChecked={privacy?.read_receipts !== false} /> Send read receipts</label>
        <button className="btn" type="submit">Save privacy settings</button>
      </form>
    </ModulePage>
  );
}
