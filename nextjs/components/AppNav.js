import Link from "next/link";
import { signOut } from "@/app/actions";
import { Bot, HeartHandshake, LogOut, MessageCircle, Settings, Users, Newspaper, Store } from "lucide-react";

const links=[
  ["/messages", MessageCircle, "Chats"],
  ["/friends", HeartHandshake, "Friends"],
  ["/groups", Users, "Groups"],
  ["/posts", Newspaper, "Posts"],
  ["/market", Store, "Market"],
  ["/ai", Bot, "AI"],
  ["/settings", Settings, "Settings"]
];

export default function AppNav({active}) {
  return (
    <>
    <Link
      className={`mobile-ai-fab ${active === "/ai" ? "active" : ""}`}
      href="/ai"
      aria-label="Open AI chat"
      title="AI chat"
    >
      <Bot size={25} />
    </Link>
    <nav className="nav" aria-label="Main navigation">
      <Link className="nav-brand" href="/messages" aria-label="MUDZI home">M</Link>
      <div className="nav-items">
        {links.map(([href, Icon, label]) => (
          <Link
            key={href}
            href={href}
            className={`${active === href ? "active" : ""} ${["/posts","/market","/ai"].includes(href)?"mobile-hidden":""}`}
            title={label}
            aria-label={label}
          >
            <Icon size={22} />
            <span>{label}</span>
          </Link>
        ))}
      </div>
      <form className="nav-logout" action={signOut}>
        <button title="Log out" aria-label="Log out">
          <LogOut size={22} />
          <span>Logout</span>
        </button>
      </form>
    </nav>
    </>
  );
}
