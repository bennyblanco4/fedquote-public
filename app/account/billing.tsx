"use client";
import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { authFetch, goToStripe } from "../../lib/api";
import { auth } from "../../lib/firebase";
import { useUser } from "../../lib/use-user";
import { Avatar } from "../account-menu";
import styles from "../content.module.css";

type Status = {
  pro: boolean;
  status: string | null;
  trialEnd: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hadTrial: boolean;
};

function day(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : "";
}

// Badge, explanation and the date row for each subscription state.
function describe(s: Status) {
  const ending = s.cancelAtPeriodEnd;
  if (s.status === "complimentary")
    return { badge: "Complimentary", tone: "good", text: "Pro is included with this account at no charge.", label: "", date: null };
  if (s.status === "trialing")
    return ending
      ? { badge: "Cancelled", tone: "warn", text: "Your trial is cancelled. You keep Pro until it ends and won't be charged.", label: "Pro ends", date: s.trialEnd }
      : { badge: "Free trial", tone: "good", text: "You're on the 7-day free trial. Cancel before it ends and you won't be charged.", label: "First charge of $49", date: s.trialEnd };
  if (s.status === "active")
    return ending
      ? { badge: "Cancelled", tone: "warn", text: "Pro is cancelled. You keep it until the end of the month you paid for.", label: "Pro ends", date: s.periodEnd }
      : { badge: "Active", tone: "good", text: "Thanks for subscribing. You have unlimited DIBBS navigation.", label: "Next charge of $49", date: s.periodEnd };
  if (s.status === "past_due")
    return { badge: "Payment failed", tone: "bad", text: "Your last payment didn't go through. Update your card to keep Pro.", label: "", date: null };
  return { badge: "Free plan", tone: "muted", text: "Pro unlocks the full daily list, past award prices and approved sources.", label: "", date: null };
}

function method(providerId: string | undefined) {
  return providerId === "google.com" ? "Google" : "email and password";
}

export function Billing() {
  const user = useUser();
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    const refresh = new URLSearchParams(window.location.search).has("checkout");
    authFetch(`/api/billing/status${refresh ? "?refresh=1" : ""}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setStatus)
      .catch(() => setError("Could not load your plan. Refresh to try again."));
  }, [user]);

  async function open(key: string, path: string) {
    setBusy(key);
    setError("");
    try {
      await goToStripe(path);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy("");
    }
  }

  if (!user) return null;
  const info = status && describe(status);
  const comp = status?.status === "complimentary";
  const hasSub = Boolean(status?.status) && !comp;
  const portal = "/api/billing/portal";

  return (
    <div className={styles.accountGrid}>
      <section className={styles.accountCard}>
        <h2>Profile</h2>
        <div className="acct-who acct-who-page">
          <Avatar user={user} size={56} />
          <div>
            {user.displayName && <strong>{user.displayName}</strong>}
            <span>{user.email}</span>
          </div>
        </div>
        <p className={styles.accountNote}>
          Signed in with {method(user.providerData[0]?.providerId)}.
        </p>
        <button
          className={styles.planButtonAlt}
          onClick={() => void signOut(auth).then(() => window.location.assign("/"))}
        >
          Sign out
        </button>
      </section>

      <section className={styles.accountCard}>
        <div className={styles.accountHead}>
          <h2>Subscription</h2>
          {info && <span className={`${styles.badge} ${styles[info.tone]}`}>{info.badge}</span>}
        </div>
        {!status && !error && <p className={styles.accountNote}>Loading your plan…</p>}
        {status && info && (
          <>
            <dl className={styles.accountRows}>
              <div>
                <dt>Plan</dt>
                <dd>{status.pro ? "FedQuote Pro" : "Free"}</dd>
              </div>
              <div>
                <dt>Price</dt>
                <dd>
                  {status.status === "complimentary" ? "Free" : status.pro ? "$49 a month, plus any sales tax" : "$0"}
                </dd>
              </div>
              {info.date && (
                <div>
                  <dt>{info.label}</dt>
                  <dd>{day(info.date)}</dd>
                </div>
              )}
            </dl>
            <p className={styles.accountNote}>{info.text}</p>

            <div className={styles.accountActions}>
              {status.pro && status.cancelAtPeriodEnd && (
                <button className={styles.planButton} disabled={!!busy} onClick={() => open("keep", portal)}>
                  {busy === "keep" ? "Opening…" : "Keep my subscription"}
                </button>
              )}
              {status.status === "past_due" && (
                <button className={styles.planButton} disabled={!!busy} onClick={() => open("card", `${portal}?flow=card`)}>
                  {busy === "card" ? "Opening…" : "Update card"}
                </button>
              )}
              {!status.pro && (
                <button
                  className={styles.planButton}
                  disabled={!!busy}
                  onClick={() => open("start", "/api/billing/checkout")}
                >
                  {busy === "start"
                    ? "Opening checkout…"
                    : status.hadTrial
                      ? "Subscribe for $49 a month"
                      : "Start 7-day free trial"}
                </button>
              )}
              {status.pro && !comp && status.status !== "past_due" && (
                <button className={styles.planButtonAlt} disabled={!!busy} onClick={() => open("card", `${portal}?flow=card`)}>
                  {busy === "card" ? "Opening…" : "Update payment method"}
                </button>
              )}
              {hasSub && (
                <button className={styles.planButtonAlt} disabled={!!busy} onClick={() => open("history", portal)}>
                  {busy === "history" ? "Opening…" : "Invoices and billing details"}
                </button>
              )}
            </div>
            {status.pro && !comp && !status.cancelAtPeriodEnd && (
              <button
                className={styles.cancelLink}
                disabled={!!busy}
                onClick={() => open("cancel", `${portal}?flow=cancel`)}
              >
                {busy === "cancel" ? "Opening…" : "Cancel subscription"}
              </button>
            )}
          </>
        )}
        {error && <p className={styles.planError} role="alert">{error}</p>}
      </section>
    </div>
  );
}
