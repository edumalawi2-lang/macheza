import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { createGroup } from "@/app/module-actions";

export default async function GroupsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: memberships } = await supabase.from("conversation_members").select("conversations(id,name,description)").eq("user_id", user.id);
  const groups = memberships?.map((item) => item.conversations).filter((item) => item?.name);
  return (
    <ModulePage active="/groups" title="Groups" description="Create and manage group conversations.">
      <form className="auth-form" action={createGroup}>
        <div className="field"><label htmlFor="name">Group name</label><input id="name" name="name" required /></div>
        <button className="btn" type="submit">Create group</button>
      </form>
      <div className="grid" style={{ marginTop: "2rem" }}>
        {groups?.map((group) => <article className="tile" key={group.id}><h3>{group.name}</h3><p>{group.description || "Group conversation"}</p></article>)}
      </div>
    </ModulePage>
  );
}
