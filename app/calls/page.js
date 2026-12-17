import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { createCallSession } from "@/app/module-actions";

export default async function CallsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: memberships } = await supabase
    .from("conversation_members")
    .select("conversation_id,conversations(id,name,type)")
    .eq("user_id", user.id);
  const ids = memberships?.map((item) => item.conversation_id) || [];
  const { data: calls } = ids.length
    ? await supabase
        .from("call_sessions")
        .select("id,call_type,status,started_at,ended_at,conversations(name)")
        .in("conversation_id", ids)
        .order("started_at", { ascending: false })
        .limit(30)
    : { data: [] };

  return (
    <ModulePage active="/calls" title="Calls" description="Start voice or video calls and review recent call activity.">
      <form className="auth-form" action={createCallSession}>
        <div className="field"><label htmlFor="conversation_id">Conversation</label><select id="conversation_id" name="conversation_id" required><option value="">Choose a chat</option>{memberships?.map((item) => <option value={item.conversation_id} key={item.conversation_id}>{item.conversations?.name || "Conversation"}</option>)}</select></div>
        <div className="field"><label htmlFor="call_type">Call type</label><select id="call_type" name="call_type"><option value="voice">Voice call</option><option value="video">Video call</option></select></div>
        <button className="btn" type="submit">Start call</button>
      </form>
      <div className="grid" style={{ marginTop: "2rem" }}>
        {calls?.map((call) => <article className="tile" key={call.id}><h3>{call.conversations?.name || "Conversation"}</h3><p>{call.call_type} · {call.status}</p><small>{new Date(call.started_at).toLocaleString()}</small></article>)}
      </div>
    </ModulePage>
  );
}
