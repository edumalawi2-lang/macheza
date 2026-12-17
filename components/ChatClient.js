"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getDeviceMedia, saveDeviceMedia } from "@/lib/local-media";

export default function ChatClient({ conversation, initialMessages, profile }) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [mediaUrls, setMediaUrls] = useState({});
  const [typingUsers, setTypingUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [viewOnce, setViewOnce] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const fileRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    if (!conversation) return undefined;
    const channel = supabase
      .channel(`conversation:${conversation.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversation.id}`
        },
        ({ new: message }) => {
          setMessages((current) =>
            current.some((item) => item.id === message.id)
              ? current
              : [...current, message]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversation.id}`
        },
        ({ new: message }) =>
          setMessages((current) =>
            current.map((item) => item.id === message.id ? message : item)
          )
      )
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.userId === profile.id) return;
        setTypingUsers((current) =>
          current.some((item) => item.userId === payload.userId)
            ? current
            : [...current, payload]
        );
        window.setTimeout(() => {
          setTypingUsers((current) =>
            current.filter((item) => item.userId !== payload.userId)
          );
        }, 2200);
      })
      .on("presence", { event: "sync" }, () => {
        const presence = channel.presenceState();
        setOnlineUsers(
          Object.values(presence)
            .flat()
            .filter((item) => item.user_id !== profile.id)
        );
      })
      .subscribe();

    channel.track({
      user_id: profile.id,
      name: profile.name,
      online_at: new Date().toISOString()
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversation, profile.id, profile.name, supabase]);

  useEffect(() => {
    let active = true;
    async function resolveMedia() {
      const nextUrls = {};
      for (const message of messages) {
        if (!message.attachment_url) continue;
        const key = message.attachment_url;
        const cached = await getDeviceMedia(key);
        if (cached) {
          nextUrls[key] = URL.createObjectURL(cached);
          continue;
        }
        let url = key;
        if (!/^https?:\/\//i.test(key)) {
          const { data } = await supabase.storage
            .from("chat-media")
            .createSignedUrl(key, 3600);
          url = data?.signedUrl || "";
        }
        if (url) {
          const response = await fetch(url);
          if (response.ok) {
            const blob = await response.blob();
            await saveDeviceMedia(key, blob);
            nextUrls[key] = URL.createObjectURL(blob);
          } else {
            nextUrls[key] = url;
          }
        }
      }
      if (active) setMediaUrls(nextUrls);
    }
    resolveMedia();
    return () => {
      active = false;
      Object.values(mediaUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [messages, supabase]);

  useEffect(() => {
    if (!conversation) return;
    messages
      .filter((message) => message.sender_id !== profile.id && !message.read_at)
      .forEach((message) =>
        supabase.from("message_receipts").upsert({
          message_id: message.id,
          user_id: profile.id,
          read_at: new Date().toISOString()
        })
      );
  }, [conversation, messages, profile.id, supabase]);

  function announceTyping() {
    if (!conversation) return;
    const channel = supabase.channel(`conversation:${conversation.id}`);
    channel.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: profile.id, name: profile.name }
    });
    window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      supabase.removeChannel(channel);
    }, 1000);
  }

  async function sendMessage(event) {
    event.preventDefault();
    const text = body.trim();
    if ((!text && !fileRef.current?.files?.[0]) || !conversation) return;
    setBody("");
    setUploading(true);
    let attachmentUrl = null;
    let attachmentKind = null;
    const file = fileRef.current?.files?.[0];
    if (file) {
      const path = `${profile.id}/${conversation.id}/${crypto.randomUUID()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("chat-media")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (uploadError) {
        setUploading(false);
        setBody(text);
        return;
      }
      attachmentUrl = path;
      attachmentKind = file.type || "file";
      await saveDeviceMedia(path, file);
    }
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversation.id,
      sender_id: profile.id,
      body: text || (file ? file.name : ""),
      attachment_url: attachmentUrl,
      attachment_kind: attachmentKind,
      reply_to: replyTo?.id || null,
      view_once: viewOnce
    });
    setUploading(false);
    setReplyTo(null);
    setViewOnce(false);
    if (fileRef.current) fileRef.current.value = "";
    if (error) setBody(text);
  }

  async function react(messageId, reaction) {
    await supabase.from("message_reactions").upsert({
      message_id: messageId,
      user_id: profile.id,
      reaction
    });
  }

  async function removeMessage(message) {
    await supabase.from("messages").update({
      deleted_at: new Date().toISOString(),
      body: "Message deleted"
    }).eq("id", message.id);
  }

  return (
    <section className="chat-main">
      <div className="chat-window">
        <header className="chat-header">
          <div>
            <h1>{conversation?.name || "Select a conversation"}</h1>
            <p>
              {typingUsers.length
                ? `${typingUsers.map((item) => item.name).join(", ")} typing...`
                : onlineUsers.length
                  ? `${onlineUsers.length} online`
                  : "Offline"}
            </p>
          </div>
        </header>
        <div className="messages">
          {messages.map((message) => (
            <article
              className={`message ${message.sender_id === profile.id ? "mine" : "theirs"}`}
              key={message.id}
            >
              {message.reply_to && <small>Replying to message {message.reply_to.slice(0, 8)}</small>}
              {message.attachment_url && mediaUrls[message.attachment_url] && (
                message.attachment_kind?.startsWith("image/")
                  ? <img src={mediaUrls[message.attachment_url]} alt="Shared media" />
                  : message.attachment_kind?.startsWith("video/")
                    ? <video controls src={mediaUrls[message.attachment_url]} />
                    : <a href={mediaUrls[message.attachment_url]} target="_blank" rel="noreferrer">Open attachment</a>
              )}
              <p>{message.body}</p>
              <div className="message-actions">
                <button type="button" onClick={() => react(message.id, "❤️")}>❤️</button>
                <button type="button" onClick={() => setReplyTo(message)}>Reply</button>
                {message.sender_id === profile.id && (
                  <button type="button" onClick={() => removeMessage(message)}>Delete</button>
                )}
              </div>
            </article>
          ))}
        </div>
        {conversation && (
          <form onSubmit={sendMessage} className="composer">
            {replyTo && <div className="reply-preview">Replying to {replyTo.body}<button type="button" onClick={() => setReplyTo(null)}>×</button></div>}
            <input ref={fileRef} type="file" accept="image/*,video/*,audio/*,.pdf,.doc,.docx" hidden />
            <button type="button" className="icon-button" onClick={() => fileRef.current?.click()} aria-label="Attach media">＋</button>
            <input
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                announceTyping();
              }}
              placeholder="Write a message..."
            />
            <label className="view-once"><input type="checkbox" checked={viewOnce} onChange={(event) => setViewOnce(event.target.checked)} /> View once</label>
            <button className="btn" type="submit" disabled={uploading}>{uploading ? "Sending..." : "Send"}</button>
          </form>
        )}
      </div>
    </section>
  );
}
