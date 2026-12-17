import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import {
  sendFriendRequest,
  respondToFriendRequest,
  cancelFriendRequest,
  removeFriend,
  startDirectChat
} from "@/app/module-actions";

function PersonCard({ person, action, children }) {
  return (
    <article className="person-card">
      <span className="person-avatar">
        {(person.name || person.username || "M").charAt(0).toUpperCase()}
      </span>
      <div className="person-copy">
        <strong>{person.name}</strong>
        <span>@{person.username}</span>
        {person.status && <small>{person.status}</small>}
      </div>
      {children || (
        <form action={action}>
          <input type="hidden" name="username" value={person.username} />
          <button className="btn" type="submit">Add friend</button>
        </form>
      )}
    </article>
  );
}

export default async function FriendsPage({ searchParams }) {
  const params = await searchParams;
  const tab = ["people", "requests", "friends"].includes(params?.tab)
    ? params.tab
    : "people";
  const query = String(params?.q || "").trim().toLowerCase();
  const notice = String(params?.notice || "");

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const [{ data: profiles }, { data: requests }, { data: friendships }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id,username,name,status")
        .neq("id", user.id)
        .order("name"),
      supabase
        .from("friend_requests")
        .select("id,from_user,to_user,status,created_at")
        .or(`from_user.eq.${user.id},to_user.eq.${user.id}`),
      supabase
        .from("friendships")
        .select("id,user_a,user_b")
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
    ]);

  const profileMap = new Map(
    (profiles || []).map((person) => [person.id, person])
  );
  const friendIds = new Set(
    (friendships || []).flatMap((row) =>
      row.user_a === user.id ? [row.user_b] : [row.user_a]
    )
  );
  const incoming = (requests || []).filter(
    (request) =>
      request.to_user === user.id && request.status === "pending"
  );
  const outgoing = (requests || []).filter(
    (request) =>
      request.from_user === user.id && request.status === "pending"
  );
  const outgoingIds = new Set(outgoing.map((request) => request.to_user));
  const incomingIds = new Set(incoming.map((request) => request.from_user));

  const visiblePeople = (profiles || []).filter((person) => {
    if (
      friendIds.has(person.id) ||
      outgoingIds.has(person.id) ||
      incomingIds.has(person.id)
    ) return false;
    if (!query) return true;
    return (
      person.name.toLowerCase().includes(query) ||
      person.username.toLowerCase().includes(query)
    );
  });
  const visibleFriends = (profiles || []).filter(
    (person) =>
      friendIds.has(person.id) &&
      (!query ||
        person.name.toLowerCase().includes(query) ||
        person.username.toLowerCase().includes(query))
  );

  return (
    <ModulePage
      active="/friends"
      title="Friends"
      description="Find people, manage requests, and stay connected."
    >
      {notice && <div className="friend-notice" role="status">{notice}</div>}

      <nav className="friend-tabs" aria-label="Friend sections">
        <a className={tab === "people" ? "active" : ""} href="/friends?tab=people">People</a>
        <a className={tab === "requests" ? "active" : ""} href="/friends?tab=requests">
          Requests
          {incoming.length > 0 && <span>{incoming.length}</span>}
        </a>
        <a className={tab === "friends" ? "active" : ""} href="/friends?tab=friends">
          Friends
          {friendIds.size > 0 && <span>{friendIds.size}</span>}
        </a>
      </nav>

      <form className="friend-search" action="/friends" method="get">
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={query} placeholder="Search people by name or username" />
        <button className="btn" type="submit">Search</button>
      </form>

      {tab === "people" && (
        <section className="friend-section">
          <h2>People you may know</h2>
          <div className="friend-list">
            {visiblePeople.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                action={sendFriendRequest}
              />
            ))}
            {!visiblePeople.length && (
              <div className="friend-empty">No new people found.</div>
            )}
          </div>
        </section>
      )}

      {tab === "requests" && (
        <section className="friend-section">
          <h2>Incoming requests</h2>
          <div className="friend-list">
            {incoming.map((request) => {
              const person = profileMap.get(request.from_user);
              if (!person) return null;
              return (
                <PersonCard key={request.id} person={person}>
                  <div className="friend-actions">
                    <form action={respondToFriendRequest}>
                      <input type="hidden" name="request_id" value={request.id} />
                      <input type="hidden" name="action" value="accept" />
                      <button className="btn" type="submit">Confirm</button>
                    </form>
                    <form action={respondToFriendRequest}>
                      <input type="hidden" name="request_id" value={request.id} />
                      <input type="hidden" name="action" value="decline" />
                      <button className="btn secondary" type="submit">Delete</button>
                    </form>
                  </div>
                </PersonCard>
              );
            })}
            {!incoming.length && (
              <div className="friend-empty">No incoming requests.</div>
            )}
          </div>

          <h2>Sent requests</h2>
          <div className="friend-list">
            {outgoing.map((request) => {
              const person = profileMap.get(request.to_user);
              if (!person) return null;
              return (
                <PersonCard key={request.id} person={person}>
                  <form action={cancelFriendRequest}>
                    <input type="hidden" name="request_id" value={request.id} />
                    <button className="btn secondary" type="submit">Cancel</button>
                  </form>
                </PersonCard>
              );
            })}
            {!outgoing.length && (
              <div className="friend-empty">No sent requests.</div>
            )}
          </div>
        </section>
      )}

      {tab === "friends" && (
        <section className="friend-section">
          <h2>Your friends</h2>
          <div className="friend-list">
            {visibleFriends.map((person) => (
              <PersonCard key={person.id} person={person}>
                <div className="friend-actions">
                  <form action={startDirectChat}>
                    <input type="hidden" name="friend_id" value={person.id} />
                    <button className="btn" type="submit">Message</button>
                  </form>
                  <form action={removeFriend}>
                    <input type="hidden" name="friend_id" value={person.id} />
                    <button className="btn secondary" type="submit">Remove</button>
                  </form>
                </div>
              </PersonCard>
            ))}
            {!visibleFriends.length && (
              <div className="friend-empty">You have no friends yet.</div>
            )}
          </div>
        </section>
      )}
    </ModulePage>
  );
}
