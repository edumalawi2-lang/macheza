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
    <ModulePage active="/friends" title="Contacts" description="Find people and manage friend requests." className="friends-module">
      <form className="friends-request-form" action={sendFriendRequest}>
        <div className="field">
          <label htmlFor="username">Add a friend by username</label>
          <div className="friends-request-input">
            <span>@</span>
            <input id="username" name="username" placeholder="username" required />
            <button className="btn" type="submit">Add</button>
          </div>
        </div>
      </form>
      <div className="friends-section-heading">
        <h2>People you may know</h2>
        <span>{people?.length || 0} contacts</span>
      </div>
      <div className="friends-grid">
        {people?.map((person) => (
          <article className="friend-card" key={person.id}>
            {person.avatar_url
              ? <DeviceMedia src={person.avatar_url} storageKey={person.avatar_url} alt="" className="contact-avatar" />
              : <div className="contact-avatar contact-avatar-fallback">{person.name?.slice(0, 1)?.toUpperCase()}</div>}
            <div className="friend-card-copy">
              <h3>{person.name}</h3>
              <p>@{person.username}</p>
              {person.status && <small>{person.status}</small>}
            </div>
            <form action={createDirectConversation}>
              <input type="hidden" name="user_id" value={person.id} />
              <button className="btn secondary" type="submit">Message</button>
            </form>
          </article>
        ))}
      </div>
      <a className="friends-request-link" href="/requests">{requests?.length || 0} friend request(s)</a>
    </ModulePage>
  );
}
