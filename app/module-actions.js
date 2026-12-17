"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";

async function currentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required");
  return { supabase, user };
}

export async function sendFriendRequest(formData) {
  const { supabase, user } = await currentUser();
  const username = String(formData.get("username") || "").trim();
  const { data: target } = await supabase.from("profiles").select("id").eq("username", username).single();
  if (!target || target.id === user.id) throw new Error("User not found");
  const { error } = await supabase.from("friend_requests").insert({ from_user: user.id, to_user: target.id });
  if (error) throw new Error(error.message);
  revalidatePath("/friends");
}

export async function respondToFriendRequest(formData) {
  const { supabase, user } = await currentUser();
  const requestId = String(formData.get("request_id") || "");
  const response = String(formData.get("response") || "");
  if (!requestId || !["accepted", "declined"].includes(response)) throw new Error("Invalid request");
  const { data: request, error } = await supabase
    .from("friend_requests")
    .select("from_user,to_user")
    .eq("id", requestId)
    .eq("to_user", user.id)
    .single();
  if (error || !request) throw new Error("Request not found");
  const { error: updateError } = await supabase
    .from("friend_requests")
    .update({ status: response, resolved_at: new Date().toISOString() })
    .eq("id", requestId);
  if (updateError) throw new Error(updateError.message);
  if (response === "accepted") {
    const [userA, userB] = [request.from_user, request.to_user].sort();
    await supabase.from("friendships").insert({ user_a: userA, user_b: userB });
  }
  revalidatePath("/requests");
  revalidatePath("/friends");
}

export async function createDirectConversation(formData) {
  const { supabase, user } = await currentUser();
  const targetId = String(formData.get("user_id") || "");
  if (!targetId || targetId === user.id) throw new Error("Choose a valid person");
  const { data: target } = await supabase.from("profiles").select("name").eq("id", targetId).single();
  if (!target) throw new Error("Person not found");
  const { data: conversation, error } = await supabase
    .from("conversations")
    .insert({ type: "direct", name: target.name, created_by: user.id })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  const { error: memberError } = await supabase.from("conversation_members").insert([
    { conversation_id: conversation.id, user_id: user.id, role: "member" },
    { conversation_id: conversation.id, user_id: targetId, role: "member" }
  ]);
  if (memberError) throw new Error(memberError.message);
  revalidatePath("/messages");
  revalidatePath("/friends");
  redirect(`/messages?conversation=${conversation.id}`);
}

export async function createGroup(formData) {
  const { supabase, user } = await currentUser();
  const name = String(formData.get("name") || "").trim();
  if (!name) throw new Error("Enter a group name");
  const { data: conversation, error } = await supabase
    .from("conversations")
    .insert({ type: "group", name, created_by: user.id })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await supabase.from("conversation_members").insert({ conversation_id: conversation.id, user_id: user.id, role: "admin" });
  revalidatePath("/groups");
}

export async function createPost(formData) {
  const { supabase, user } = await currentUser();
  const body = String(formData.get("body") || "").trim();
  const media = formData.get("media");
  let imageUrl = null;
  if (media && typeof media !== "string" && media.size > 0) {
    const path = `${user.id}/${randomUUID()}-${media.name}`;
    const { error: uploadError } = await supabase.storage
      .from("post-media")
      .upload(path, Buffer.from(await media.arrayBuffer()), {
        contentType: media.type,
        upsert: false
      });
    if (uploadError) throw new Error(uploadError.message);
    imageUrl = path;
  }
  if (!body && !imageUrl) throw new Error("Write something or attach media");
  const { error } = await supabase.from("posts").insert({
    user_id: user.id,
    body,
    image_url: imageUrl,
    visibility: String(formData.get("visibility") || "everyone")
  });
  if (error) throw new Error(error.message);
  revalidatePath("/posts");
}

export async function togglePostLike(formData) {
  const { supabase, user } = await currentUser();
  const postId = String(formData.get("post_id") || "");
  if (!postId) throw new Error("Post not found");
  const { data: existing } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existing) {
    await supabase.from("post_likes").delete().eq("post_id", postId).eq("user_id", user.id);
  } else {
    await supabase.from("post_likes").insert({ post_id: postId, user_id: user.id });
  }
  revalidatePath("/posts");
}

export async function addPostComment(formData) {
  const { supabase, user } = await currentUser();
  const postId = String(formData.get("post_id") || "");
  const body = String(formData.get("body") || "").trim();
  if (!postId || !body) throw new Error("Write a comment");
  const { error } = await supabase.from("post_comments").insert({
    post_id: postId,
    user_id: user.id,
    body
  });
  if (error) throw new Error(error.message);
  revalidatePath("/posts");
}

export async function createStatus(formData) {
  const { supabase, user } = await currentUser();
  const body = String(formData.get("body") || "").trim();
  const media = formData.get("media");
  let mediaUrl = null;
  if (media && typeof media !== "string" && media.size > 0) {
    const path = `${user.id}/${randomUUID()}-${media.name}`;
    const { error: uploadError } = await supabase.storage
      .from("story-media")
      .upload(path, Buffer.from(await media.arrayBuffer()), {
        contentType: media.type,
        upsert: false
      });
    if (uploadError) throw new Error(uploadError.message);
    mediaUrl = path;
  }
  if (!body && !mediaUrl) throw new Error("Add a message or media");
  const { error } = await supabase.from("stories").insert({
    user_id: user.id,
    body,
    media_url: mediaUrl
  });
  if (error) throw new Error(error.message);
  revalidatePath("/status");
  revalidatePath("/stories");
}

export async function markNotificationsRead() {
  const { supabase, user } = await currentUser();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) throw new Error(error.message);
  revalidatePath("/notifications");
}

export async function createCallSession(formData) {
  const { supabase, user } = await currentUser();
  const conversationId = String(formData.get("conversation_id") || "");
  const callType = String(formData.get("call_type") || "voice");
  if (!conversationId || !["voice", "video"].includes(callType)) throw new Error("Choose a conversation");
  const { error } = await supabase.from("call_sessions").insert({
    conversation_id: conversationId,
    initiated_by: user.id,
    call_type: callType,
    status: "ringing"
  });
  if (error) throw new Error(error.message);
  revalidatePath("/calls");
}

export async function createListing(formData) {
  const { supabase, user } = await currentUser();
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const price = Number(formData.get("price"));
  if (!title || !description || !Number.isFinite(price)) throw new Error("Complete the listing");
  const { error } = await supabase.from("market_listings").insert({ user_id: user.id, title, description, price });
  if (error) throw new Error(error.message);
  revalidatePath("/market");
}

export async function updateProfile(formData) {
  const { supabase, user } = await currentUser();
  const name = String(formData.get("name") || "").trim();
  const status = String(formData.get("status") || "").trim();
  const theme = String(formData.get("theme") || "system");
  const fontFamily = String(formData.get("font_family") || "system");
  const avatar = formData.get("avatar");
  let avatarUrl;
  if (avatar && typeof avatar !== "string" && avatar.size > 0) {
    if (!avatar.type.startsWith("image/")) throw new Error("Choose an image file");
    if (avatar.size > 5 * 1024 * 1024) throw new Error("Profile image must be under 5 MB");
    const extension = avatar.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${user.id}/avatar.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, Buffer.from(await avatar.arrayBuffer()), {
        contentType: avatar.type,
        upsert: true
      });
    if (uploadError) throw new Error(uploadError.message);
    avatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  }
  const { error } = await supabase.from("profiles").update({
    name,
    status,
    theme,
    font_family: fontFamily,
    ...(avatarUrl ? { avatar_url: avatarUrl } : {})
  }).eq("id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  revalidatePath("/profile");
}

export async function updatePrivacy(formData) {
  const { supabase, user } = await currentUser();
  const values = {
    user_id: user.id,
    last_seen_visibility: String(formData.get("last_seen_visibility") || "contacts"),
    online_visibility: String(formData.get("online_visibility") || "same_as_last_seen"),
    profile_photo_visibility: String(formData.get("profile_photo_visibility") || "everyone"),
    about_visibility: String(formData.get("about_visibility") || "everyone"),
    stories_visibility: String(formData.get("stories_visibility") || "contacts"),
    default_post_visibility: String(formData.get("default_post_visibility") || "everyone"),
    read_receipts: formData.get("read_receipts") === "on",
    group_invites: String(formData.get("group_invites") || "contacts")
  };
  const { error } = await supabase.from("privacy_settings").upsert(values);
  if (error) throw new Error(error.message);
  revalidatePath("/privacy");
}

export async function sendSupport(formData) {
  const { supabase, user } = await currentUser();
  const subject = String(formData.get("subject") || "").trim();
  const details = String(formData.get("details") || "").trim();
  const category = String(formData.get("category") || "other");
  if (!subject || !details) throw new Error("Complete the support report");
  const { error } = await supabase.from("support_reports").insert({ user_id: user.id, category, subject, details });
  if (error) throw new Error(error.message);
  revalidatePath("/support");
}
