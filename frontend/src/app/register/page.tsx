"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { login } from "@/lib/auth";
import { nextPath } from "@/lib/redirect";

export default function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  // Carry ?next= across the login/sign-up switch (read after mount to avoid a hydration mismatch).
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(window.location.search), []);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/register/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      if (res.ok) {
        // Log them straight in after signing up.
        if (await login(username, password)) {
          router.replace(nextPath("/"));
        } else {
          setError("Account created, but we couldn't log you in. Please log in manually.");
        }
        return;
      }

      const text = await res.text();
      try {
        const data = JSON.parse(text);
        const first = Object.values(data)[0];
        setError((Array.isArray(first) ? first[0] : String(first)) || "Registration failed.");
      } catch {
        console.error("Backend error response:", text);
        setError("Something went wrong on our side. Please try again shortly.");
      }
    } catch (err) {
      console.error(err);
      setError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-md mx-auto p-6 mt-16">
      <div className="card">
        <h1 className="font-heading text-3xl font-bold mb-2 text-black">Create an account</h1>
        <p className="text-gray-500 mb-8 text-sm">Book in under a minute and keep track of your appointments.</p>

        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label htmlFor="username" className="field-label">Username</label>
            <input id="username" required autoComplete="username" value={username}
              onChange={(e) => setUsername(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="email" className="field-label">Email</label>
            <input id="email" required type="email" autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="password" className="field-label">Password</label>
            <input id="password" required type="password" minLength={6} autoComplete="new-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className="field" />
            <p className="text-xs text-gray-400 mt-1.5">At least 6 characters.</p>
          </div>

          {error && <p className="alert-error">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-6">
          Already have an account?{" "}
          <Link href={`/login${query}`} className="font-medium text-black underline underline-offset-4">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
