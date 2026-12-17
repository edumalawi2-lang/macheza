"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
async function current(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error("Authentication required");return{supabase,user};}
function friendRedirect(tab, notice) {
  redirect(`/friends?tab=${tab}&notice=${encodeURIComponent(notice)}`);
}

export async function sendFriendRequest(formData){
  const {user}=await current();
  const admin=createAdminClient();
  const username=String(formData.get("username")||"").trim().toLowerCase();
  const {data:target,error:profileError}=await admin.from("profiles").select("id").eq("username",username).maybeSingle();
  if(profileError||!target||target.id===user.id){
    friendRedirect("people","No account was found with that username.");
  }

  const {data:friendship}=await admin.from("friendships").select("id")
    .or(`and(user_a.eq.${user.id},user_b.eq.${target.id}),and(user_a.eq.${target.id},user_b.eq.${user.id})`)
    .maybeSingle();
  if(friendship)friendRedirect("friends","You are already friends.");

  const {data:outgoing}=await admin.from("friend_requests").select("id,status")
    .eq("from_user",user.id).eq("to_user",target.id).maybeSingle();
  if(outgoing?.status==="pending")friendRedirect("requests","Friend request already sent.");
  if(outgoing?.status==="accepted")friendRedirect("friends","You are already friends.");

  const {data:incoming}=await admin.from("friend_requests").select("id,status")
    .eq("from_user",target.id).eq("to_user",user.id).maybeSingle();
  if(incoming?.status==="pending"){
    friendRedirect("requests","This person already sent you a request.");
  }

  let error;
  if(outgoing?.status==="declined"){
    ({error}=await admin.from("friend_requests").update({
      status:"pending",
      resolved_at:null,
      created_at:new Date().toISOString()
    }).eq("id",outgoing.id));
  }else{
    ({error}=await admin.from("friend_requests").insert({
      from_user:user.id,
      to_user:target.id
    }));
  }
  if(error)friendRedirect("people","Could not send that friend request.");
  revalidatePath("/friends");
  friendRedirect("requests","Friend request sent.");
}

export async function respondToFriendRequest(formData){
  const{user}=await current();
  const admin=createAdminClient();
  const requestId=String(formData.get("request_id")||"");
  const action=String(formData.get("action")||"");
  if(!requestId||!["accept","decline"].includes(action)){
    friendRedirect("requests","Invalid friend request.");
  }
  const{data:request,error:requestError}=await admin.from("friend_requests")
    .select("id,from_user,to_user,status").eq("id",requestId).eq("to_user",user.id)
    .eq("status","pending").maybeSingle();
  if(requestError||!request)friendRedirect("requests","Friend request not found.");

  if(action==="accept"){
    const{error}=await admin.from("friend_requests").update({
      status:"accepted",
      resolved_at:new Date().toISOString()
    }).eq("id",requestId);
    if(error)friendRedirect("requests","Could not accept that friend request.");
    const pair=[request.from_user,request.to_user].sort();
    const{error:friendError}=await admin.from("friendships").insert({
      user_a:pair[0],
      user_b:pair[1]
    });
    if(friendError)friendRedirect("requests","Could not add this friend.");

    const{data:friendProfile}=await admin.from("profiles").select("name")
      .eq("id",request.from_user).maybeSingle();
    const{data:conversation,error:conversationError}=await admin
      .from("conversations").insert({
        type:"direct",
        name:friendProfile?.name||"Friend",
        created_by:user.id
      }).select("id").single();
    if(conversationError||!conversation){
      friendRedirect("requests","Friend added, but chat could not be created.");
    }
    const{error:memberError}=await admin.from("conversation_members").insert([
        {conversation_id:conversation.id,user_id:user.id,role:"member"},
        {conversation_id:conversation.id,user_id:request.from_user,role:"member"}
      ]);
    if(memberError){
      friendRedirect("requests","Friend added, but chat members could not be created.");
    }
  }else{
    const{error}=await admin.from("friend_requests").update({
      status:"declined",
      resolved_at:new Date().toISOString()
    }).eq("id",requestId);
    if(error)friendRedirect("requests","Could not decline that friend request.");
  }
  revalidatePath("/friends");
  friendRedirect("requests",action==="accept"?"Friend request accepted.":"Friend request declined.");
}

export async function cancelFriendRequest(formData){
  const{user}=await current();
  const admin=createAdminClient();
  const requestId=String(formData.get("request_id")||"");
  if(!requestId)friendRedirect("requests","Invalid friend request.");
  const{error}=await admin.from("friend_requests").delete()
    .eq("id",requestId).eq("from_user",user.id).eq("status","pending");
  if(error)friendRedirect("requests","Could not cancel that friend request.");
  revalidatePath("/friends");
  friendRedirect("requests","Friend request canceled.");
}

export async function removeFriend(formData){
  const{user}=await current();
  const admin=createAdminClient();
  const friendId=String(formData.get("friend_id")||"");
  if(!friendId)friendRedirect("friends","Invalid friend.");
  const{error}=await admin.from("friendships").delete()
    .or(`and(user_a.eq.${user.id},user_b.eq.${friendId}),and(user_a.eq.${friendId},user_b.eq.${user.id})`);
  if(error)friendRedirect("friends","Could not remove that friend.");
  revalidatePath("/friends");
  friendRedirect("friends","Friend removed.");
}

export async function startDirectChat(formData){
  const{user}=await current();
  const admin=createAdminClient();
  const friendId=String(formData.get("friend_id")||"");
  if(!friendId)friendRedirect("friends","Invalid friend.");

  const{data:friendship}=await admin.from("friendships").select("id")
    .or(`and(user_a.eq.${user.id},user_b.eq.${friendId}),and(user_a.eq.${friendId},user_b.eq.${user.id})`)
    .maybeSingle();
  if(!friendship)friendRedirect("friends","You are no longer friends.");

  const{data:memberships}=await admin.from("conversation_members")
    .select("conversation_id,conversations(type)")
    .eq("user_id",user.id);
  const directIds=(memberships||[])
    .filter(item=>item.conversations?.type==="direct")
    .map(item=>item.conversation_id);
  let conversationId=null;
  if(directIds.length){
    const{data:matches}=await admin.from("conversation_members")
      .select("conversation_id").in("conversation_id",directIds)
      .eq("user_id",friendId).limit(1);
    conversationId=matches?.[0]?.conversation_id||null;
  }

  if(!conversationId){
    const{data:profile}=await admin.from("profiles").select("name")
      .eq("id",friendId).maybeSingle();
    const{data:conversation,error}=await admin.from("conversations")
      .insert({type:"direct",name:profile?.name||"Friend",created_by:user.id})
      .select("id").single();
    if(error)friendRedirect("friends","Could not start a chat.");
    conversationId=conversation.id;
    const{error:memberError}=await admin.from("conversation_members").insert([
      {conversation_id:conversationId,user_id:user.id,role:"member"},
      {conversation_id:conversationId,user_id:friendId,role:"member"}
    ]);
    if(memberError)friendRedirect("friends","Could not add the friend to chat.");
  }
  redirect(`/messages?conversation=${conversationId}`);
}

export async function createGroup(formData){
  const{user}=await current();
  const admin=createAdminClient();
  const name=String(formData.get("name")||"").trim();
  const selected=String(formData.getAll("members")||"").split(",");
  const members=[...new Set(selected.filter(Boolean))];
  if(!name)throw new Error("Enter a group name");
  if(!members.length)throw new Error("Choose at least one friend");

  const{data:friendships,error:friendError}=await admin
    .from("friendships").select("user_a,user_b")
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);
  if(friendError)throw new Error("Could not verify your friends");
  const friendIds=new Set(friendships?.flatMap(row=>row.user_a===user.id?[row.user_b]:[row.user_a])||[]);
  if(members.some(id=>!friendIds.has(id)))throw new Error("You can only add friends");

  const{data:conversation,error}=await admin
    .from("conversations").insert({type:"group",name,created_by:user.id})
    .select("id").single();
  if(error)throw new Error(error.message);

  const rows=[
    {conversation_id:conversation.id,user_id:user.id,role:"admin"},
    ...members.map(id=>({conversation_id:conversation.id,user_id:id,role:"member"}))
  ];
  const{error:memberError}=await admin.from("conversation_members").insert(rows);
  if(memberError)throw new Error("The group was created, but members could not be added.");

  revalidatePath("/groups");
  redirect(`/messages?conversation=${conversation.id}`);
}
export async function createPost(formData){const{supabase,user}=await current();const body=String(formData.get("body")||"").trim();if(!body)throw new Error("Write something");const{error}=await supabase.from("posts").insert({user_id:user.id,body});if(error)throw new Error(error.message);revalidatePath("/posts");}
export async function createListing(formData){const{supabase,user}=await current();const title=String(formData.get("title")||"").trim(),description=String(formData.get("description")||"").trim(),price=Number(formData.get("price"));if(!title||!description||!Number.isFinite(price))throw new Error("Complete the listing");const{error}=await supabase.from("market_listings").insert({user_id:user.id,title,description,price});if(error)throw new Error(error.message);revalidatePath("/market");}
export async function updateProfile(formData){const{supabase,user}=await current();const name=String(formData.get("name")||"").trim(),status=String(formData.get("status")||"").trim();const{error}=await supabase.from("profiles").update({name,status}).eq("id",user.id);if(error)throw new Error(error.message);revalidatePath("/settings");}
export async function updatePrivacy(formData){const{supabase,user}=await current();const last_seen_visibility=String(formData.get("last_seen_visibility")||"contacts");const{error}=await supabase.from("privacy_settings").upsert({user_id:user.id,last_seen_visibility});if(error)throw new Error(error.message);revalidatePath("/privacy");}
export async function sendSupport(formData){const{supabase,user}=await current();const subject=String(formData.get("subject")||"").trim(),details=String(formData.get("details")||"").trim(),category=String(formData.get("category")||"other");if(!subject||!details)throw new Error("Complete the support report");const{error}=await supabase.from("support_reports").insert({user_id:user.id,category,subject,details});if(error)throw new Error(error.message);revalidatePath("/support");}
