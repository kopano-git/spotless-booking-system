"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login } from "@/lib/auth";

export default function ResetPassword() {
  const router = useRouter();
  const [params, setParams] = useState<{ uid: string; token: string } | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [loading, setLoading] = useState(false);

  // Read uid/token from the emailed link after mount (avoids a hydration mismatch).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const uid = q.get("uid");
    const token = q.get("token");
    if (uid && token) setParams({ uid, token });
    else setLinkInvalid(true);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!params) return;
    if (password !== confirm) {
      setError("The passwords don't match.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/password-reset/confirm/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...params, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.token) setLinkInvalid(true);
        else setError(data.password?.[0] || "Something went wrong. Please try again.");
        return;
      }
      // Sign them straight in with the new password.
      if (data.username && (await login(data.username, password))) {
        router.replace("/my-bookings");
      } else {
        router.replace("/login");
      }
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-md mx-auto p-6 mt-16">
      <div className="card">
        <h1 className="font-heading text-3xl font-bold mb-2 text-black">Choose a new password</h1>

        {linkInvalid ? (
          <>
            <p className="text-gray-600 text-sm leading-relaxed mb-8">
              This reset link is invalid or has expired. Links work for 1 hour and only once.
            </p>
            <Link href="/forgot-password" className="btn-primary">Request a New Link</Link>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 mt-6">
            <div>
              <label htmlFor="password" className="field-label">New password</label>
              <input id="password" required type="password" minLength={6} autoComplete="new-password" value={password}
                onChange={(e) => setPassword(e.target.value)} className="field" />
              <p className="text-xs text-gray-400 mt-1.5">At least 6 characters.</p>
            </div>
            <div>
              <label htmlFor="confirm" className="field-label">Confirm new password</label>
              <input id="confirm" required type="password" minLength={6} autoComplete="new-password" value={confirm}
                onChange={(e) => setConfirm(e.target.value)} className="field" />
            </div>

            {error && <p className="alert-error">{error}</p>}

            <button type="submit" disabled={loading || !params} className="btn-primary">
              {loading ? "Saving..." : "Save New Password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
