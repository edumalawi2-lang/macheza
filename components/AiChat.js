"use client";

import { useState } from "react";

export default function AiChat() {
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(event) {
    event.preventDefault();
    if (!body.trim()) return;
    const prompt = body.trim();
    setBody("");
    setMessages((items) => [...items, { role: "user", content: prompt }]);
    setLoading(true);
    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt })
    });
    const data = await response.json();
    setMessages((items) => [...items, { role: "assistant", content: data.response || data.error || "Unable to respond" }]);
    setLoading(false);
  }

  return (
    <div>
      <div style={{ display: "grid", gap: ".75rem", minHeight: "45vh" }}>
        {messages.map((message, index) => <article className="tile" key={index}><strong>{message.role}</strong><p>{message.content}</p></article>)}
      </div>
      <form onSubmit={send} style={{ display: "flex", gap: ".6rem" }}>
        <input value={body} onChange={(event) => setBody(event.target.value)} placeholder="Ask MUDZI AI..." style={{ flex: 1, padding: ".85rem", borderRadius: "12px", border: "1px solid #dce6e2" }} />
        <button className="btn" disabled={loading}>{loading ? "Thinking..." : "Send"}</button>
      </form>
    </div>
  );
}
