"use client";
import { useState } from "react";
export default function AiChat(){
 const[messages,setMessages]=useState([]),[body,setBody]=useState(""),[loading,setLoading]=useState(false);
 async function send(e){e.preventDefault();if(!body.trim())return;const prompt=body.trim();setBody("");setMessages(x=>[...x,{role:"user",content:prompt}]);setLoading(true);const r=await fetch("/api/ai",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({prompt})});const d=await r.json();setMessages(x=>[...x,{role:"assistant",content:d.response||d.error||"Unable to respond"}]);setLoading(false)}
 return <div><div style={{display:"grid",gap:".75rem",minHeight:"45vh"}}>{messages.map((m,i)=><article className="tile" key={i}><strong>{m.role}</strong><p>{m.content}</p></article>)}</div><form onSubmit={send} style={{display:"flex",gap:".6rem"}}><input value={body} onChange={e=>setBody(e.target.value)} placeholder="Ask MUDZI AI..." style={{flex:1,padding:".85rem",borderRadius:"12px",border:"1px solid #dce6e2"}}/><button className="btn" disabled={loading}>{loading?"Thinking...":"Send"}</button></form></div>
}
