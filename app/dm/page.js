import AppNav from "@/components/AppNav";
import DmClient from "@/components/DmClient";
import { createClient } from "@/lib/supabase/server";

export default async function DmPage({ searchParams }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  const { data: memberships } = await supabase
    .from("conversation_members")
    .select("conversation_id,conversations(id,name,type)")
    .eq("user_id", user.id);
  const directIds = (memberships || [])
    .filter((item) => item.conversations?.type === "direct")
    .map((item) => item.conversation_id);
  const { data: members } = directIds.length
    ? await supabase
        .from("conversation_members")
        .select("conversation_id,user_id,profiles(id,name,status,avatar_url)")
        .in("conversation_id", directIds)
    : { data: [] };

  const conversations = directIds.map((id) => {
    const conversation = memberships.find((item) => item.conversation_id === id)?.conversations;
    const conversationMembers = (members || []).filter(
      (item) => item.conversation_id === id
    );
    const peer = conversationMembers.find(
      (item) => item.user_id !== user.id && item.profiles?.id
    )?.profiles;
    const hasMissingMember = conversationMembers.some(
      (item) => item.user_id !== user.id && !item.profiles?.id
    );
    if (hasMissingMember) return null;
    return peer ? { ...conversation, peer } : null;
  }).filter(Boolean);

  const uniqueConversations = [];
  const seenPeers = new Set();
  for (const conversation of conversations) {
    if (seenPeers.has(conversation.peer.id)) continue;
    seenPeers.add(conversation.peer.id);
    uniqueConversations.push(conversation);
  }

  const requestedId = (await searchParams)?.conversation;
  const selectedConversation = requestedId === "none"
    ? null
    : uniqueConversations.find(
        (conversation) => conversation.id === requestedId
      ) || uniqueConversations[0] || null;
  const { data: messages } = selectedConversation
    ? await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", selectedConversation.id)
        .order("created_at", { ascending: true })
        .limit(100)
    : { data: [] };

  return (
    <main className={`app-shell dm-shell ${selectedConversation ? "dm-chat-open" : ""}`}>
      <AppNav active="/messages" />
      <DmClient
        conversations={uniqueConversations}
        selectedConversation={selectedConversation}
        initialMessages={messages || []}
        profile={profile}
      />
    </main>
  );
}
