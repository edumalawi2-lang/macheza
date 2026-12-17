import Link from "next/link";
import { signOut } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";
import NotificationBell from "@/components/NotificationBell";
import MobileNav from "@/components/MobileNav";
import {
  Bot,
  HeartHandshake,
  LogOut,
  MessageCircle,
  Settings,
  Users,
  Newspaper,
  Store,
  CircleUserRound,
  Phone,
  FolderOpen
} from "lucide-react";

const links = [
  ["/messages", MessageCircle, "Chats"],
  ["/friends", HeartHandshake, "Friends"],
  ["/groups", Users, "Groups"],
  ["/status", CircleUserRound, "Status"],
  ["/posts", Newspaper, "Posts"],
  ["/market", Store, "Market"],
  ["/calls", Phone, "Calls"],
  ["/media", FolderOpen, "Media"],
  ["/ai", Bot, "AI"],
  ["/settings", Settings, "Settings"]
];

export default async function AppNav({ active }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <>
    <nav className="nav desktop-nav" aria-label="Main navigation">
      <Link className="brand" href="/messages">M</Link>
      {links.map(([href, Icon, label]) => (
        <Link
          key={href}
          href={href}
          className={active === href ? "active" : ""}
          title={label}
          aria-label={label}
        >
          <Icon size={22} />
        </Link>
      ))}
      {user && <NotificationBell userId={user.id} />}
      <form action={signOut}>
        <button title="Log out" aria-label="Log out"><LogOut size={22} /></button>
      </form>
    </nav>
    {user && <MobileNav active={active} userId={user.id} />}
    </>
  );
}
