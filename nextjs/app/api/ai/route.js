import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "AI is not configured" },
      { status: 503 }
    );
  }

  const { prompt } = await request.json();
  if (!prompt || prompt.length > 4000) {
    return NextResponse.json({ error: "Invalid prompt" }, { status: 422 });
  }

  const model =
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const upstream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    }
  );

  if (!upstream.ok) {
    const details = await upstream.text();
    console.error("Gemini request failed:", upstream.status, details);
    return NextResponse.json(
      { error: "AI request failed" },
      { status: 502 }
    );
  }

  const data = await upstream.json();
  const response =
    data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
  if (!response) {
    return NextResponse.json(
      { error: "AI returned an empty response" },
      { status: 502 }
    );
  }

  await supabase.from("ai_messages").insert([
    { user_id: user.id, role: "user", content: prompt },
    { user_id: user.id, role: "assistant", content: response }
  ]);
  return NextResponse.json({ response });
}
