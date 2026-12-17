"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  CircleUserRound,
  FolderOpen,
  HeartHandshake,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Newspaper,
  Phone,
  Settings,
  Store,
  Users,
  X
} from "lucide-react";
import { signOut } from "@/app/actions";

const primary = [
  ["/messages", MessageCircle, "Chats"],
  ["/friends", HeartHandshake, "Friends"],
  ["/status", CircleUserRound, "Status"],
  ["/posts", Newspaper, "Posts"]
];

const secondary = [
  ["/groups", Users, "Groups"],
  ["/market", Store, "Market"],
  ["/calls", Phone, "Calls"],
  ["/media", FolderOpen, "Media"],
  ["/ai", Bot, "AI"],
  ["/settings", Settings, "Settings"]
];

export default function MobileNav({ active, userId }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const moreActive = secondary.some(([href]) => href === active);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    function closeOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div className="mobile-nav" ref={menuRef}>
      {open && (
        <div className="mobile-more-menu" role="dialog" aria-label="More navigation">
          <div className="mobile-more-heading">
            <strong>More</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu"><X size={19} /></button>
          </div>
          <div className="mobile-more-grid">
            {secondary.map(([href, Icon, label]) => (
              <Link key={href} href={href} className={active === href ? "active" : ""} onClick={() => setOpen(false)}>
                <Icon size={21} />
                <span>{label}</span>
              </Link>
            ))}
            {userId && (
              <Link href="/notifications" className="mobile-notification-link" onClick={() => setOpen(false)}>
                <span className="mobile-notification-icon">●</span>
                <span>Notifications</span>
              </Link>
            )}
          </div>
          <form action={signOut} className="mobile-sign-out">
            <button type="submit"><LogOut size={19} /> Log out</button>
          </form>
        </div>
      )}
      <nav className="mobile-nav-bar" aria-label="Mobile navigation">
        {primary.map(([href, Icon, label]) => (
          <Link key={href} href={href} className={active === href ? "active" : ""} aria-label={label}>
            <Icon size={22} />
            <span>{label}</span>
          </Link>
        ))}
        <button type="button" className={moreActive || open ? "active" : ""} onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-label="More">
          <MoreHorizontal size={22} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
