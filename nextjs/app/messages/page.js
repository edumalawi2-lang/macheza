import AppNav from "@/components/AppNav";
import ChatClient from "@/components/ChatClient";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
export default async function MessagesPage({searchParams}) {
  const supabase=await createClient();
  const admin=createAdminClient();
  const {data:{user}}=await supabase.auth.getUser();
  const {data:profile}=await supabase.from("profiles").select("*").eq("id",user.id).single();
  const {data:memberships}=await admin
    .from("conversation_members")
    .select("conversation_id,conversations(id,name,type)")
    .eq("user_id",user.id);
  const conversationIds=memberships?.map(item=>item.conversation_id)||[];
  const {data:allMembers}=conversationIds.length
    ? await admin
        .from("conversation_members")
        .select("conversation_id,user_id,profiles(name,username)")
        .in("conversation_id",conversationIds)
    : {data:[]};
  const displayNames=new Map();
  (memberships||[]).forEach(item=>{
    const conversation=item.conversations;
    if(conversation?.type==="direct"){
      const other=(allMembers||[]).find(member =>
        member.conversation_id===item.conversation_id &&
        member.user_id!==user.id
      );
      displayNames.set(
        item.conversation_id,
        other?.profiles?.name||other?.profiles?.username||conversation.name||"Friend"
      );
    }else{
      displayNames.set(item.conversation_id,conversation?.name||"Group");
    }
  });
  const requestedConversation=(await searchParams)?.conversation;
  const selectedId=requestedConversation||memberships?.[0]?.conversation_id||null;
  const conversation=memberships?.find(i=>i.conversation_id===selectedId)?.conversations||null;
  const {data:messages}=selectedId?await admin.from("messages").select("*").eq("conversation_id",selectedId).order("created_at",{ascending:true}).limit(100):{data:[]};
  return (
    <main className={`app-shell ${requestedConversation?"mobile-chat-open":""}`}>
      <AppNav active="/messages"/>
      <aside className="sidebar">
        <h2>Chats</h2>
        <input className="sidebar-search" placeholder="Search conversations"/>
        {memberships?.map(i=>(
          <a
            className={`conversation ${i.conversation_id===selectedId?"active":""}`}
            href={`/messages?conversation=${i.conversation_id}`}
            key={i.conversation_id}
          >
            <strong>{displayNames.get(i.conversation_id)||i.conversations?.name||"Conversation"}</strong>
            <span>{i.conversations?.type||"direct"}</span>
          </a>
        ))}
      </aside>
      <section className="mobile-chat-list">
        <header className="mobile-chat-header">
          <div>
            <small>MUDZI</small>
            <h1>Chats</h1>
          </div>
        </header>
        <input className="mobile-chat-search" placeholder="Search or start a new chat"/>
        <div className="mobile-conversations">
          {memberships?.map(i=>(
            <a
              className="mobile-conversation"
              href={`/messages?conversation=${i.conversation_id}`}
              key={i.conversation_id}
            >
              <span className="mobile-avatar">{(displayNames.get(i.conversation_id)||i.conversations?.name||"C").charAt(0).toUpperCase()}</span>
              <span className="mobile-conversation-copy">
                <strong>{displayNames.get(i.conversation_id)||i.conversations?.name||"Conversation"}</strong>
                <small>{i.conversations?.type||"direct"}</small>
              </span>
            </a>
          ))}
          {!memberships?.length && (
            <div className="mobile-empty">No conversations yet. Add a friend to start chatting.</div>
          )}
        </div>
      </section>
      <ChatClient
        conversation={
          conversation
            ? {...conversation,name:displayNames.get(selectedId)||conversation.name}
            : null
        }
        initialMessages={messages||[]}
        profile={profile}
      />
    </main>
  );
}
