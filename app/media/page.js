import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";

export default async function MediaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: memberships } = await supabase.from("conversation_members").select("conversation_id").eq("user_id", user.id);
  const ids = memberships?.map((item) => item.conversation_id) || [];
  const { data: media } = ids.length
    ? await supabase.from("messages").select("id,attachment_url,attachment_kind,created_at").in("conversation_id", ids).not("attachment_url", "is", null).order("created_at", { ascending: false })
    : { data: [] };
  const items = await Promise.all((media || []).map(async (item) => {
    const { data } = await supabase.storage
      .from("chat-media")
      .createSignedUrl(item.attachment_url, 3600);
    return { ...item, signedUrl: data?.signedUrl };
  }));

  return (
    <ModulePage active="/media" title="Media library" description="Files and media shared in your conversations.">
      <div className="grid">
        {items.map((item) => <article className="tile" key={item.id}><h3>{item.attachment_kind || "file"}</h3>{item.signedUrl ? <a href={item.signedUrl} target="_blank" rel="noreferrer">Open media</a> : <p>Media unavailable</p>}</article>)}
      </div>
    </ModulePage>
  );
}
