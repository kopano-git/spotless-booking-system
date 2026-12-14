"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/password-reset/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.status === 429) {
        setError("Too many requests. Please wait a while and try again.");
      } else if (!res.ok) {
        setError("Something went wrong. Please try again.");
      } else {
        setSent(true);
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
        <h1 className="font-heading text-3xl font-bold mb-2 text-black">Forgot password</h1>

        {sent ? (
          <>
            <p className="text-gray-600 text-sm leading-relaxed mb-8">
              If an account uses <span className="font-medium text-black">{email}</span>, we&apos;ve emailed a link to
              reset your password. It works for 1 hour. The email also reminds you of your username.
              <br />
              <br />
              Can&apos;t see it? Check your spam folder, or WhatsApp us on 078 079 3185.
            </p>
            <Link href="/login" className="btn-primary">Back to Log In</Link>
          </>
        ) : (
          <>
            <p className="text-gray-500 mb-8 text-sm">
              Enter the email you signed up with and we&apos;ll send you a link to choose a new password.
            </p>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="field-label">Email</label>
                <input id="email" required type="email" autoComplete="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} className="field" />
              </div>

              {error && <p className="alert-error">{error}</p>}

              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
            <p className="text-center text-sm text-gray-600 mt-6">
              Remembered it?{" "}
              <Link href="/login" className="font-medium text-black underline underline-offset-4">Log in</Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
