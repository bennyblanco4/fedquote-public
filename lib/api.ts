"use client";
import { auth } from "./firebase";

// fetch with the signed-in user's Firebase ID token attached.
export async function authFetch(path: string, init: RequestInit = {}) {
  const token = await auth.currentUser?.getIdToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(path, { ...init, headers });
}

// Asks the server for a Stripe URL and sends the browser there.
export async function goToStripe(path: string) {
  const res = await authFetch(path, { method: "POST" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.url) throw new Error(body.message || "Something went wrong. Try again.");
  window.location.assign(body.url);
}
