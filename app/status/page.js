import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import DeviceMedia from "@/components/DeviceMedia";
import StatusComposer from "@/components/StatusComposer";

export default async function StatusPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: statuses } = await supabase
    .from("stories")
    .select("id,user_id,body,media_url,created_at,profiles(name)")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  return (
    <ModulePage active="/status" title="Status" description="Share photos, videos, or a short update that disappears after 24 hours.">
      <StatusComposer />
      <div className="status-grid">
        {(statuses || []).map((status) => (
          <article className="status-card" key={status.id}>
            {status.media_url && <DeviceMedia src={status.media_url} storageKey={status.media_url} kind={/\.(mp4|webm)$/i.test(status.media_url) ? "video" : "image"} alt="" />}
            <h3>{status.profiles?.name || "MUDZI member"}</h3>
            <p>{status.body}</p>
            {status.user_id === user.id && <small>Your status</small>}
          </article>
        ))}
      </div>
    </ModulePage>
  );
}
