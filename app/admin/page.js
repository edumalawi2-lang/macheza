import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) return <ModulePage title="Admin"><p>Administrator access required.</p></ModulePage>;
  const { data: reports } = await supabase.from("support_reports").select("id,category,subject,status,created_at").order("created_at", { ascending: false });
  return (
    <ModulePage active="/admin" title="Admin" description="Support reports and account administration.">
      <div className="grid">{reports?.map((report) => <article className="tile" key={report.id}><h3>{report.subject}</h3><p>{report.category} · {report.status}</p></article>)}</div>
    </ModulePage>
  );
}
