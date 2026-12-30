"use client";

import { useUser } from "../lib/use-user";
import { AccountMenu } from "./account-menu";
import styles from "./landing.module.css";

export function HeaderAuth() {
  const user = useUser();
  // Firebase restores the session a moment after load; show nothing until
  // then so signed-in visitors don't see "Sign in" flash.
  if (user === undefined) return <nav className={styles.headerAuth} aria-label="Account" />;
  if (user) {
    return (
      <nav className={styles.headerAuth} aria-label="Account">
        <a className={styles.signUp} href="/dashboard">
          Dashboard
        </a>
        <AccountMenu user={user} />
      </nav>
    );
  }
  return (
    <nav className={styles.headerAuth} aria-label="Account">
      <a className={styles.signIn} href="/pricing">
        Pricing
      </a>
      <a className={styles.signIn} href="/login">
        Sign in
      </a>
      <a className={styles.signUp} href="/login?mode=signup">
        Sign up
      </a>
    </nav>
  );
}
