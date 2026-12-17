import ModulePage from "@/components/ModulePage";
import DeviceMedia from "@/components/DeviceMedia";
import { createClient } from "@/lib/supabase/server";
import { createDirectConversation, sendFriendRequest } from "@/app/module-actions";

export default async function FriendsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: people } = await supabase.from("profiles").select("id,username,name,status,avatar_url").neq("id", user.id).limit(50);
  const { data: requests } = await supabase.from("friend_requests").select("id,status,from_user,to_user").or(`from_user.eq.${user.id},to_user.eq.${user.id}`);
  return (
    <ModulePage active="/friends" title="Contacts" description="Find people and manage friend requests.">
      <form className="auth-form" action={sendFriendRequest}>
        <div className="field"><label htmlFor="username">Username</label><input id="username" name="username" required /></div>
        <button className="btn" type="submit">Send request</button>
      </form>
      <div className="grid" style={{ marginTop: "2rem" }}>
        {people?.map((person) => (
          <article className="tile" key={person.id}>
            {person.avatar_url
              ? <DeviceMedia src={person.avatar_url} storageKey={person.avatar_url} alt="" className="contact-avatar" />
              : <div className="contact-avatar contact-avatar-fallback">{person.name?.slice(0, 1)?.toUpperCase()}</div>}
            <h3>{person.name}</h3><p>@{person.username}</p>
            <form action={createDirectConversation}><input type="hidden" name="user_id" value={person.id} /><button className="btn secondary" type="submit">Message</button></form>
          </article>
        ))}
      </div>
      <p><a className="text-link" href="/requests">{requests?.length || 0} friend request(s)</a></p>
    </ModulePage>
  );
}
