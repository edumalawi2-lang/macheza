"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { createClient } from "@/lib/supabase/client";
export default function ChatClient({conversation,initialMessages,profile}) {
  const supabase=useMemo(()=>createClient(),[]);
  const channelRef=useRef(null);
  const [messages,setMessages]=useState(initialMessages),[body,setBody]=useState("");
  useEffect(()=>{
    if(!conversation)return;
    const channel=supabase.channel(`conversation:${conversation.id}`)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:`conversation_id=eq.${conversation.id}`},({new:message})=>setMessages(c=>c.some(i=>i.id===message.id)?c:[...c,message]))
      .on("broadcast",{event:"message"},({payload})=>setMessages(c=>c.some(i=>i.id===payload.id)?c:[...c,payload]))
      .subscribe();
    channelRef.current=channel;
    return()=>{supabase.removeChannel(channel);channelRef.current=null};
  },[conversation,supabase]);
  async function send(event){
    event.preventDefault(); const text=body.trim(); if(!text||!conversation)return;
    setBody("");
    const response=await fetch("/api/messages",{
      method:"POST",
      headers:{ "content-type":"application/json" },
      body:JSON.stringify({
        conversation_id:conversation.id,
        body:text
      })
    });
    const data=await response.json();
    if(!response.ok)setBody(text);
    else if(data.message){
      setMessages(current=>current.some(item=>item.id===data.message.id)?current:[...current,data.message]);
      channelRef.current?.send({
        type:"broadcast",
        event:"message",
        payload:data.message
      });
    }
  }
  return <section className="main"><div style={{width:"min(760px,100%)"}}><h1>{conversation?.name||"Select a conversation"}</h1><div style={{minHeight:"55vh",display:"grid",alignContent:"end",gap:".65rem"}}>{messages.map(m=><div key={m.id} style={{padding:".75rem 1rem",borderRadius:"14px",background:m.sender_id===profile.id?"#daf5ed":"#f1f4f3"}}>{m.body}</div>)}</div>{conversation&&<form onSubmit={send} style={{display:"flex",gap:".6rem",marginTop:"1rem"}}><input value={body} onChange={e=>setBody(e.target.value)} placeholder="Write a message..." style={{flex:1,padding:".85rem",border:"1px solid #dce6e2",borderRadius:"12px"}}/><button className="btn" type="submit">Send</button></form>}</div></section>;
}
