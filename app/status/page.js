import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import DeviceMedia from "@/components/DeviceMedia";
import StatusComposer from "@/components/StatusComposer";

export default async function StatusPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id,name,status,avatar_url")
    .eq("id", user.id)
    .single();
  const { data: statuses } = await supabase
    .from("stories")
    .select("id,user_id,body,media_url,created_at,profiles(name,avatar_url)")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  return (
    <ModulePage active="/status" title="Status" description="Share photos, videos, or a short update that disappears after 24 hours." className="status-module">
      <StatusComposer profile={profile} />
      <section className="status-section">
        <div className="status-section-heading">
          <h2>Recent updates</h2>
          <span>{statuses?.length || 0} status updates</span>
        </div>
        <div className="status-list">
        {(statuses || []).map((status) => (
          <article className="status-row" key={status.id}>
            <div className="status-ring">
              {status.media_url
                ? <DeviceMedia src={status.media_url} storageKey={status.media_url} kind={/\.(mp4|webm)$/i.test(status.media_url) ? "video" : "image"} alt="" />
                : status.profiles?.avatar_url
                  ? <DeviceMedia src={status.profiles.avatar_url} storageKey={status.profiles.avatar_url} alt="" />
                  : <span>{status.profiles?.name?.slice(0, 1)?.toUpperCase() || "M"}</span>}
            </div>
            <div className="status-row-copy">
              <h3>{status.user_id === user.id ? "My status" : status.profiles?.name || "MUDZI member"}</h3>
              <p>{status.body || "Photo or video status"}</p>
              <small>{status.user_id === user.id ? "Your update" : "Tap to view"}</small>
            </div>
          </article>
        ))}
        </div>
      </section>
    </ModulePage>
  );
}
