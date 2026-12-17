"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ChatClient from "@/components/ChatClient";

export default function DmClient({
  conversations,
  selectedConversation,
  initialMessages,
  profile
}) {
  const supabase = useMemo(() => createClient(), []);
  const [onlineIds, setOnlineIds] = useState([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const channel = supabase.channel("mudzi-presence");
    channel
      .on("presence", { event: "sync" }, () => {
        const presence = channel.presenceState();
        setOnlineIds(
          Object.values(presence)
            .flat()
            .map((item) => item.user_id)
            .filter(Boolean)
        );
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: profile.id,
            name: profile.name,
            online_at: new Date().toISOString()
          });
        }
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile.id, profile.name, supabase]);

  const filtered = conversations.filter((conversation) =>
    conversation.peer.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <aside className={`dm-sidebar ${selectedConversation ? "has-chat" : ""}`}>
        <div className="dm-sidebar-heading">
          <div>
            <span>Messages</span>
            <h2>Chats</h2>
          </div>
          <span className="dm-online-count">
            {onlineIds.filter((id) => id !== profile.id).length} online
          </span>
        </div>
        <label className="dm-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
          />
        </label>
        <div className="dm-conversation-list">
          {filtered.map((conversation) => {
            const online = onlineIds.includes(conversation.peer.id);
            return (
              <Link
                href={`/dm?conversation=${conversation.id}`}
                className={`dm-conversation ${selectedConversation?.id === conversation.id ? "active" : ""}`}
                key={conversation.id}
              >
                <span className="dm-avatar">
                  {conversation.peer.avatar_url
                    ? <img src={conversation.peer.avatar_url} alt="" />
                    : conversation.peer.name.slice(0, 1).toUpperCase()}
                  {online && <i aria-label="Online" />}
                </span>
                <span className="dm-conversation-copy">
                  <strong>{conversation.peer.name}</strong>
                  <small>{online ? "Online" : conversation.peer.status || "Offline"}</small>
                </span>
              </Link>
            );
          })}
          {!filtered.length && <p className="dm-empty">No conversations found.</p>}
        </div>
      </aside>
      <div className={`dm-chat ${selectedConversation ? "has-chat" : ""}`}>
        {selectedConversation
          ? <ChatClient
              conversation={selectedConversation}
              initialMessages={initialMessages}
              profile={profile}
            />
          : <section className="dm-welcome">
              <div className="dm-welcome-icon">M</div>
              <h1>Your conversations</h1>
              <p>Select a friend to start chatting.</p>
            </section>}
      </div>
    </>
  );
}
