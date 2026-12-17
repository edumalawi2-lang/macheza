import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import GlobalPresence from "@/components/GlobalPresence";

export const metadata = {
  title: "MUDZI",
  description: "A modern, private place to stay connected."
};

export default async function RootLayout({ children }) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return (
      <html lang="en">
        <body>{children}</body>
      </html>
    );
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let profile = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", user.id)
      .single();
    profile = data;
  }
  return (
    <html lang="en">
      <body>
        {children}
        {user && <GlobalPresence userId={user.id} name={profile?.name || "MUDZI user"} />}
      </body>
    </html>
  );
}
