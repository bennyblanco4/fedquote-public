"use client";
import { useState } from "react";
import { goToStripe } from "../../lib/api";
import { useUser } from "../../lib/use-user";
import styles from "../content.module.css";

export function StartTrial() {
  const user = useUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    if (!user) {
      window.location.assign("/login?mode=signup&next=/pricing");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await goToStripe("/api/billing/checkout");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <button className={styles.planButton} onClick={start} disabled={busy || user === undefined}>
        {busy ? "Opening checkout…" : "Start 7-day free trial"}
      </button>
      {error && <p className={styles.planError} role="alert">{error}</p>}
    </>
  );
}
