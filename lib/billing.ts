import Stripe from "stripe";
import { signedInUser, type SignedIn } from "./auth";
import { loadBilling, saveSubscription } from "./store";

// The Pro price is found by lookup key, so test and live mode need no price
// IDs in the environment. scripts/stripe-setup.mjs creates it.
export const PRO_LOOKUP_KEY = "fedquote_pro_monthly";
export const TRIAL_DAYS = 7;

const globalStripe = globalThis as unknown as { stripe?: Stripe };

export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set.");
  globalStripe.stripe ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return globalStripe.stripe;
}

export async function proPrice() {
  const { data } = await stripe().prices.list({ lookup_keys: [PRO_LOOKUP_KEY], active: true });
  if (!data[0]) throw new Error(`No active Stripe price with lookup key ${PRO_LOOKUP_KEY}.`);
  return data[0];
}

// Trialing and active both unlock Pro. past_due keeps access while Stripe
// retries the card; it moves to canceled or unpaid if every retry fails.
export function hasPro(status: string | null | undefined) {
  return status === "trialing" || status === "active" || status === "past_due";
}

function iso(seconds: number | null | undefined) {
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

export async function recordSubscription(sub: Stripe.Subscription) {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  await saveSubscription(customerId, {
    subscriptionId: sub.id,
    status: sub.status,
    trialEnd: iso(sub.trial_end),
    periodEnd: iso(sub.items.data[0]?.current_period_end),
    // cancel_at covers cancellations scheduled from the customer portal too.
    cancelAtPeriodEnd: sub.cancel_at_period_end || Boolean(sub.cancel_at),
  });
}

// Accounts given Pro without a subscription, from PRO_EMAILS (comma
// separated). Only a verified email counts, so nobody can claim one by
// signing up with the address and a password.
export function isComplimentary(user: SignedIn | null) {
  if (!user?.email || !user.emailVerified) return false;
  const list = (process.env.PRO_EMAILS || "").toLowerCase().split(",").map((e) => e.trim());
  return list.includes(user.email.toLowerCase());
}

// For API routes that only Pro members (or trials) may use.
export async function requestHasPro(request: Request) {
  const user = await signedInUser(request);
  if (!user) return false;
  return isComplimentary(user) || hasPro((await loadBilling(user.uid))?.status);
}
