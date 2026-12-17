"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  CheckCheck,
  Keyboard,
  Mic,
  MoreVertical,
  Paperclip,
  Send,
  Smile,
  Wifi,
  X
} from "lucide-react";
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
  const [toast, setToast] = useState(null);
  const fileRef = useRef(null);
  const typingTimerRef = useRef(null);
  const channelRef = useRef(null);
  const typingSentRef = useRef(false);
  const messagesEndRef = useRef(null);

  const showToast = useCallback((message, kind) => {
    const nextToast = { message, kind };
    setToast(nextToast);
    sessionStorage.setItem(
      `mudzi-chat-toast:${conversation.id}`,
      JSON.stringify(nextToast)
    );
  }, [conversation.id]);

  useEffect(() => {
    const saved = sessionStorage.getItem(`mudzi-chat-toast:${conversation.id}`);
    if (saved) {
      try {
        setToast(JSON.parse(saved));
      } catch {
        sessionStorage.removeItem(`mudzi-chat-toast:${conversation.id}`);
      }
    }
  }, [conversation.id]);

  useEffect(() => {
    setMessages(initialMessages);
    setTypingUsers([]);
    setOnlineUsers([]);
  }, [conversation?.id, initialMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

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
        showToast(`${payload.name || "Someone"} is typing...`, "typing");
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
        const peers = Object.values(presence)
            .flat()
            .filter((item) => item.user_id !== profile.id);
        setOnlineUsers(peers);
        if (peers[0]) {
          showToast(`${peers[0].name || "A contact"} is online`, "online");
        }
      })
      .on("presence", { event: "join" }, ({ joins }) => {
        const peer = Object.values(joins || {})
          .flat()
          .find((item) => item.user_id !== profile.id);
        if (peer) showToast(`${peer.name || "A contact"} is online`, "online");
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
    channelRef.current = channel;

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [conversation, profile.id, profile.name, showToast, supabase]);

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
        let url = /^https?:\/\//i.test(key) ? key : "";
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
    if (!conversation || !channelRef.current || typingSentRef.current) return;
    typingSentRef.current = true;
    channelRef.current.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: profile.id, name: profile.name }
    });
    const globalChannel = supabase.channel("mudzi-global-presence");
    globalChannel.subscribe((status) => {
      if (status !== "SUBSCRIBED") return;
      globalChannel.send({
        type: "broadcast",
        event: "typing",
        payload: { userId: profile.id, name: profile.name }
      });
      window.setTimeout(() => {
        supabase.removeChannel(globalChannel);
      }, 500);
    });
    window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      typingSentRef.current = false;
    }, 900);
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
      const path = `chat/${profile.id}/${conversation.id}/${crypto.randomUUID()}-${file.name}`;
      attachmentUrl = path;
      attachmentKind = file.type || "file";
      await saveDeviceMedia(path, file);
    }
    const optimisticMessage = {
      id: crypto.randomUUID(),
      conversation_id: conversation.id,
      sender_id: profile.id,
      body: text || (file ? file.name : ""),
      attachment_url: attachmentUrl,
      attachment_kind: attachmentKind,
      reply_to: replyTo?.id || null,
      view_once: viewOnce,
      created_at: new Date().toISOString()
    };
    setMessages((current) => [...current, optimisticMessage]);
    const { data: inserted, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: optimisticMessage.conversation_id,
        sender_id: optimisticMessage.sender_id,
        body: optimisticMessage.body,
        attachment_url: optimisticMessage.attachment_url,
        attachment_kind: optimisticMessage.attachment_kind,
        reply_to: optimisticMessage.reply_to,
        view_once: optimisticMessage.view_once
      })
      .select("*")
      .single();
    if (inserted) {
      setMessages((current) =>
        current.map((item) => item.id === optimisticMessage.id ? inserted : item)
      );
    }
    setUploading(false);
    setReplyTo(null);
    setViewOnce(false);
    if (fileRef.current) fileRef.current.value = "";
    if (error) {
      setMessages((current) =>
        current.filter((item) => item.id !== optimisticMessage.id)
      );
      setBody(text);
    }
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
        {toast && (
          <div className={`chat-toast ${toast.kind}`} role="status" aria-live="polite">
            {toast.kind === "typing" ? <Keyboard size={18} /> : <Wifi size={18} />}
            <span>{toast.message}</span>
          </div>
        )}
        <header className="chat-header">
          <a className="chat-back" href="/dm?conversation=none" aria-label="Back to chats">
            <ArrowLeft size={21} />
          </a>
          <div className="chat-contact-avatar">
            {conversation?.peer?.avatar_url
              ? <img src={conversation.peer.avatar_url} alt="" />
              : (conversation?.name || "M").slice(0, 1).toUpperCase()}
            {onlineUsers.length > 0 && <i />}
          </div>
          <div className="chat-header-copy">
            <h1>{conversation?.name || "Select a conversation"}</h1>
            <p>
              {typingUsers.length
                ? `${typingUsers.map((item) => item.name).join(", ")} typing...`
                : onlineUsers.length
                  ? `${onlineUsers.length} online`
                  : "Offline"}
            </p>
          </div>
          <button type="button" className="chat-header-action" aria-label="Chat options"><MoreVertical size={21} /></button>
        </header>
        <div className="messages chat-background">
          {messages.map((message) => (
            <article
              className={`message ${message.sender_id === profile.id ? "mine" : "theirs"}`}
              key={message.id}
            >
              {message.reply_to && <small className="message-reply">Replying to message</small>}
              {message.attachment_url && mediaUrls[message.attachment_url] && (
                message.attachment_kind?.startsWith("image/")
                  ? <img src={mediaUrls[message.attachment_url]} alt="Shared media" />
                  : message.attachment_kind?.startsWith("video/")
                    ? <video controls src={mediaUrls[message.attachment_url]} />
                    : <a href={mediaUrls[message.attachment_url]} target="_blank" rel="noreferrer">Open attachment</a>
              )}
              <div className="message-content">
                <p>{message.body}</p>
                <span className="message-meta">
                  {new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  {message.sender_id === profile.id && <CheckCheck size={14} />}
                </span>
              </div>
              <div className="message-actions">
                <button type="button" onClick={() => react(message.id, "❤️")}>❤️</button>
                <button type="button" onClick={() => setReplyTo(message)}>Reply</button>
                {message.sender_id === profile.id && (
                  <button type="button" onClick={() => removeMessage(message)}>Delete</button>
                )}
              </div>
            </article>
          ))}
          <div ref={messagesEndRef} />
        </div>
        {conversation && (
          <form onSubmit={sendMessage} className="composer">
            {replyTo && <div className="reply-preview"><div><strong>Replying</strong><p>{replyTo.body}</p></div><button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply"><X size={17} /></button></div>}
            <input ref={fileRef} type="file" accept="image/*,video/*,audio/*,.pdf,.doc,.docx" hidden />
            <button type="button" className="composer-icon" onClick={() => fileRef.current?.click()} aria-label="Attach media"><Paperclip size={20} /></button>
            <button type="button" className="composer-icon composer-smile" aria-label="Emoji"><Smile size={20} /></button>
            <input
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                announceTyping();
              }}
              placeholder="Message"
            />
            <label className="view-once" title="View once"><input type="checkbox" checked={viewOnce} onChange={(event) => setViewOnce(event.target.checked)} /> 1×</label>
            <button className="composer-send" type="submit" disabled={uploading} aria-label={body.trim() ? "Send message" : "Record voice message"}>
              {body.trim() || fileRef.current?.files?.[0] ? <Send size={19} /> : <Mic size={19} />}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
