import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { createStatus } from "@/app/module-actions";
import DeviceMedia from "@/components/DeviceMedia";

export default async function StatusPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: statuses } = await supabase
    .from("stories")
    .select("id,user_id,body,media_url,created_at,profiles(name)")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  const items = await Promise.all((statuses || []).map(async (status) => {
    let mediaUrl = null;
    if (status.media_url) {
      const { data } = await supabase.storage
        .from("story-media")
        .createSignedUrl(status.media_url, 3600);
      mediaUrl = data?.signedUrl;
    }
    return { ...status, mediaUrl };
  }));

  return (
    <ModulePage active="/status" title="Status" description="Share photos, videos, or a short update that disappears after 24 hours.">
      <form className="auth-form" action={createStatus} encType="multipart/form-data">
        <div className="field"><label htmlFor="body">Status message</label><textarea id="body" name="body" rows="3" /></div>
        <div className="field"><label htmlFor="media">Photo or video</label><input id="media" name="media" type="file" accept="image/*,video/*" /></div>
        <button className="btn" type="submit">Add status</button>
      </form>
      <div className="status-grid">
        {items.map((status) => (
          <article className="status-card" key={status.id}>
            {status.mediaUrl && <DeviceMedia src={status.mediaUrl} storageKey={status.media_url} kind={/\.(mp4|webm)$/i.test(status.media_url) ? "video" : "image"} alt="" />}
            <h3>{status.profiles?.name || "MUDZI member"}</h3>
            <p>{status.body}</p>
            {status.user_id === user.id && <small>Your status</small>}
          </article>
        ))}
      </div>
    </ModulePage>
  );
}
