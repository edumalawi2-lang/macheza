import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { markNotificationsRead } from "@/app/module-actions";

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <ModulePage active="/notifications" title="Notifications" description="Messages, requests, and activity updates.">
      <form action={markNotificationsRead}><button className="btn secondary" type="submit">Mark all as read</button></form>
      <div className="notification-list">
        {notifications?.map((notification) => (
          <a className={`notification-item ${notification.read_at ? "" : "unread"}`} href={notification.href || "/messages"} key={notification.id}>
            <strong>{notification.title}</strong>
            <p>{notification.body}</p>
            <small>{new Date(notification.created_at).toLocaleString()}</small>
          </a>
        ))}
        {!notifications?.length && <p>No notifications yet.</p>}
      </div>
    </ModulePage>
  );
}
