import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// A redirect sign-in returns through the auth domain's handler. When that
// handler sits on firebaseapp.com instead of fedquote.com, Safari and Chrome
// keep its storage apart from ours, and phones land back on /login signed
// out. Redirect is only safe once the auth domain is our own.
test("Google sign-in never redirects through another site's handler", () => {
  const login = source("app/login/page.tsx");
  const firebase = source("lib/firebase.ts");
  const redirects = /signInWithRedirect\s*\(/.test(login);
  const foreignHandler = /authDomain:[^,]*firebaseapp\.com/.test(firebase);
  assert.ok(
    !(redirects && foreignHandler),
    "app/login/page.tsx uses signInWithRedirect while lib/firebase.ts keeps authDomain on firebaseapp.com. Use signInWithPopup, or move authDomain to fedquote.com first.",
  );
});
