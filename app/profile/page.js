import Link from "next/link";
import ModulePage from "@/components/ModulePage";
import DeviceMedia from "@/components/DeviceMedia";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  const { count: postCount } = await supabase
    .from("posts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  const { count: friendCount } = await supabase
    .from("friendships")
    .select("id", { count: "exact", head: true })
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);

  return (
    <ModulePage active="/settings" title="My profile" description="Your public profile and account overview.">
      <div className="profile-hero">
        {profile?.avatar_url
          ? <DeviceMedia src={profile.avatar_url} storageKey={profile.avatar_url} alt={`${profile.name}'s profile`} className="profile-avatar" />
          : <div className="avatar">{profile?.name?.slice(0, 1)?.toUpperCase() || "M"}</div>}
        <div><h2>{profile?.name}</h2><p>@{profile?.username}</p><p>{profile?.status || "No status yet"}</p></div>
      </div>
      <div className="stat-grid">
        <article className="tile"><strong>{postCount || 0}</strong><p>Posts</p></article>
        <article className="tile"><strong>{friendCount || 0}</strong><p>Friends</p></article>
      </div>
      <Link className="btn" href="/settings">Edit profile</Link>
    </ModulePage>
  );
}
