import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";

// Server-side check of the Firebase ID token the browser sends as
// "Authorization: Bearer <token>". Firebase signs these with Google's
// securetoken keys, so no service account is needed to verify them.
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-fedquote";
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

export type SignedIn = { uid: string; email: string | null; emailVerified: boolean };

export async function signedInUser(request: Request): Promise<SignedIn | null> {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (!token) return null;
  try {
    // The Auth emulator issues unsigned tokens; only trust them locally.
    const payload =
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR && process.env.NODE_ENV !== "production"
        ? decodeJwt(token)
        : (
            await jwtVerify(token, keys, {
              issuer: `https://securetoken.google.com/${projectId}`,
              audience: projectId,
            })
          ).payload;
    if (!payload.sub) return null;
    return {
      uid: payload.sub,
      email: typeof payload.email === "string" ? payload.email : null,
      emailVerified: payload.email_verified === true,
    };
  } catch {
    return null;
  }
}
