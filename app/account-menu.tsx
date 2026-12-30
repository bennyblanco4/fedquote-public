"use client";
import { useEffect, useRef, useState } from "react";
import { signOut, type User } from "firebase/auth";
import { CreditCard, LayoutDashboard, LogOut } from "lucide-react";
import { auth } from "../lib/firebase";

// Google accounts bring a photo; email sign-ups get their first letter.
export function Avatar({ user, size = 32 }: { user: User; size?: number }) {
  const [broken, setBroken] = useState(false);
  const label = user.displayName || user.email || "Account";
  if (user.photoURL && !broken) {
    return (
      <img
        className="acct-avatar"
        src={user.photoURL}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <span className="acct-avatar acct-initial" style={{ width: size, height: size }} aria-hidden="true">
      {label.trim().charAt(0).toUpperCase()}
    </span>
  );
}

// Profile button with a menu for the dashboard, billing and signing out.
export function AccountMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="acct" ref={root}>
      <button
        className="acct-button"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar user={user} />
      </button>
      {open && (
        <div className="acct-menu" role="menu">
          <div className="acct-who">
            <Avatar user={user} size={40} />
            <div>
              {user.displayName && <strong>{user.displayName}</strong>}
              <span>{user.email}</span>
            </div>
          </div>
          <a role="menuitem" href="/dashboard">
            <LayoutDashboard size={16} aria-hidden="true" /> Dashboard
          </a>
          <a role="menuitem" href="/account">
            <CreditCard size={16} aria-hidden="true" /> Account and billing
          </a>
          <button
            role="menuitem"
            onClick={() => void signOut(auth).then(() => window.location.assign("/"))}
          >
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
