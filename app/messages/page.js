import AppNav from "@/components/AppNav";
import ChatClient from "@/components/ChatClient";
import { createClient } from "@/lib/supabase/server";

export default async function MessagesPage({ searchParams }) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  const { data: memberships } = await supabase
    .from("conversation_members")
    .select("conversation_id, conversations(id,name,type)")
    .eq("user_id", user.id);
  const selectedId =
    (await searchParams)?.conversation ||
    memberships?.[0]?.conversation_id ||
    null;
  const conversation =
    memberships?.find((item) => item.conversation_id === selectedId)?.conversations ||
    null;
  const { data: messages } = selectedId
    ? await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", selectedId)
        .order("created_at", { ascending: true })
        .limit(100)
    : { data: [] };

  return (
    <main className="app-shell">
      <AppNav active="/messages" />
      <aside className="sidebar">
        <h2>Chats</h2>
        <input className="sidebar-search" placeholder="Search conversations" />
        {memberships?.map((item) => (
          <a
            className={`conversation ${item.conversation_id === selectedId ? "active" : ""}`}
            href={`/messages?conversation=${item.conversation_id}`}
            key={item.conversation_id}
          >
            <strong>{item.conversations?.name || "Conversation"}</strong>
            <span>{item.conversations?.type || "direct"}</span>
          </a>
        ))}
      </aside>
      <ChatClient conversation={conversation} initialMessages={messages || []} profile={profile} />
    </main>
  );
}
