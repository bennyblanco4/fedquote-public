"use client";
import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "firebase/auth";

// Set the NEXT_PUBLIC_FIREBASE_* variables to your own Firebase project to
// turn sign-in on. Without them the site still runs, but the placeholder
// project below doesn't exist, so signing in only works with the Auth emulator.
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-fedquote";
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "demo-key",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
  projectId,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "demo-app",
};

const fresh = !getApps().length;
export const auth = getAuth(fresh ? initializeApp(config) : getApp());
// Local testing against `firebase emulators:start --only auth`.
const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR;
if (fresh && emulator) connectAuthEmulator(auth, emulator, { disableWarnings: true });
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
