"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "../../lib/api";
import { useUser } from "../../lib/use-user";

// Sends signed-out visitors to /login and brings them back here afterwards.
export function AuthGate({
  children,
  next = "/dashboard",
}: {
  children: React.ReactNode;
  next?: string;
}) {
  const router = useRouter();
  const user = useUser();

  useEffect(() => {
    if (user === null) router.replace(`/login?next=${next}`);
  }, [user, router, next]);

  if (!user) {
    return (
      <div className="auth-wait" role="status">
        <span className="spinner" aria-hidden="true" /> Checking your sign-in
      </div>
    );
  }
  return <>{children}</>;
}

// Inside AuthGate: sends signed-in visitors without Pro (or a trial) to /pricing.
export function ProGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pro, setPro] = useState(false);

  useEffect(() => {
    authFetch("/api/billing/status")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((body) => (body.pro ? setPro(true) : router.replace("/pricing")))
      .catch(() => router.replace("/pricing"));
  }, [router]);

  if (!pro) {
    return (
      <div className="auth-wait" role="status">
        <span className="spinner" aria-hidden="true" /> Checking your plan
      </div>
    );
  }
  return <>{children}</>;
}
