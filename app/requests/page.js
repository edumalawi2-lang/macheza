import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { respondToFriendRequest } from "@/app/module-actions";

export default async function RequestsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: requests } = await supabase
    .from("friend_requests")
    .select("id,from_user,to_user,status,created_at")
    .or(`from_user.eq.${user.id},to_user.eq.${user.id}`)
    .order("created_at", { ascending: false });
  const ids = [...new Set((requests || []).flatMap((item) => [item.from_user, item.to_user]))];
  const { data: profiles } = ids.length
    ? await supabase.from("profiles").select("id,name,username").in("id", ids)
    : { data: [] };
  const profileMap = Object.fromEntries((profiles || []).map((profile) => [profile.id, profile]));

  return (
    <ModulePage active="/friends" title="Friend requests" description="Review incoming and outgoing requests.">
      <div className="request-list">
        {(requests || []).map((request) => {
          const incoming = request.to_user === user.id;
          const person = profileMap[incoming ? request.from_user : request.to_user];
          return (
            <article className="tile request-card" key={request.id}>
              <h3>{person?.name || "MUDZI member"} @{person?.username || "member"}</h3>
              <p>{incoming ? "Wants to connect" : "Request sent"} · {request.status}</p>
              {incoming && request.status === "pending" && (
                <div className="button-row">
                  <form action={respondToFriendRequest}><input type="hidden" name="request_id" value={request.id} /><input type="hidden" name="response" value="accepted" /><button className="btn" type="submit">Accept</button></form>
                  <form action={respondToFriendRequest}><input type="hidden" name="request_id" value={request.id} /><input type="hidden" name="response" value="declined" /><button className="btn secondary" type="submit">Decline</button></form>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </ModulePage>
  );
}
