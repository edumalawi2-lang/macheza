import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createGroup } from "@/app/module-actions";

export default async function GroupsPage() {
  const supabase = await createClient();
  const admin = createAdminClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const [{ data: memberships }, { data: friendships }] = await Promise.all([
    admin
      .from("conversation_members")
      .select("conversation_id,conversations(id,name,description,type)")
      .eq("user_id", user.id),
    admin
      .from("friendships")
      .select("user_a,user_b")
      .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
  ]);

  const groups = (memberships || [])
    .map((item) => item.conversations)
    .filter((conversation) => conversation?.type === "group");
  const friendIds = [
    ...new Set(
      (friendships || []).flatMap((row) =>
        row.user_a === user.id ? [row.user_b] : [row.user_a]
      )
    )
  ];
  const { data: friends } = friendIds.length
    ? await admin
        .from("profiles")
        .select("id,name,username")
        .in("id", friendIds)
        .order("name")
    : { data: [] };

  return (
    <ModulePage
      active="/groups"
      title="Groups"
      description="Create a group with your friends and message everyone together."
    >
      <form className="auth-form group-form" action={createGroup}>
        <div className="field">
          <label htmlFor="name">Group name</label>
          <input id="name" name="name" maxLength={60} required />
        </div>
        <fieldset className="group-members">
          <legend>Choose friends</legend>
          {(friends || []).map((friend) => (
            <label key={friend.id}>
              <input type="checkbox" name="members" value={friend.id} />
              <span>
                <strong>{friend.name}</strong>
                <small>@{friend.username}</small>
              </span>
            </label>
          ))}
          {!friends?.length && (
            <p>Add a friend before creating a group.</p>
          )}
        </fieldset>
        <button className="btn" type="submit">Create group</button>
      </form>

      <section className="group-list">
        <h2>Your groups</h2>
        <div className="grid">
          {groups.map((group) => (
            <a
              className="tile group-card"
              href={`/messages?conversation=${group.id}`}
              key={group.id}
            >
              <h3>{group.name}</h3>
              <p>{group.description || "Group conversation"}</p>
              <span>Open group chat</span>
            </a>
          ))}
          {!groups.length && (
            <div className="friend-empty">No groups yet. Create one above.</div>
          )}
        </div>
      </section>
    </ModulePage>
  );
}
