"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { login } from "@/lib/auth";
import { nextPath } from "@/lib/redirect";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  // Carry ?next= across the login/sign-up switch (read after mount to avoid a hydration mismatch).
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(window.location.search), []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (await login(username, password)) {
        router.replace(nextPath());
      } else {
        setError("Invalid username or password. Please try again.");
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
        <h1 className="font-heading text-3xl font-bold mb-2 text-black">Welcome back</h1>
        <p className="text-gray-500 mb-8 text-sm">Log in to book and manage your appointments.</p>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label htmlFor="username" className="field-label">Username</label>
            <input id="username" required autoComplete="username" value={username}
              onChange={(e) => setUsername(e.target.value)} className="field" />
          </div>
          <div>
            <div className="flex justify-between items-baseline">
              <label htmlFor="password" className="field-label">Password</label>
              <Link href="/forgot-password" className="text-sm text-gray-500 hover:text-black underline underline-offset-4">
                Forgot password?
              </Link>
            </div>
            <input id="password" required type="password" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className="field" />
          </div>

          {error && <p className="alert-error">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-6">
          Don&apos;t have an account?{" "}
          <Link href={`/register${query}`} className="font-medium text-black underline underline-offset-4">
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
