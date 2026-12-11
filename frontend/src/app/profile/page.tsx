"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getProfile, Profile as ProfileData } from "@/lib/api";
import { AuthError, clearTokens, hasToken, loginPath } from "@/lib/auth";

export default function Profile() {
  const [user, setUser] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!hasToken()) {
      router.replace(loginPath());
      return;
    }
    getProfile()
      .then(setUser)
      .catch((err) => {
        if (err instanceof AuthError) router.replace(loginPath());
        else setError(err.message);
      });
  }, [router]);

  if (error) {
    return (
      <main className="max-w-md mx-auto p-6 mt-16">
        <p className="alert-error">{error}</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-md mx-auto p-6 mt-16" aria-busy="true">
        <div className="card space-y-5">
          <div className="skeleton h-8 w-1/2" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-12" />
          ))}
        </div>
      </main>
    );
  }

  const rows = [
    ["Username", user.username],
    ["Email", user.email || "No email provided"],
    ["WhatsApp number", user.last_phone || "Added when you book"],
    ["Address", user.last_address || "Added when you book"],
  ];

  return (
    <main className="max-w-md mx-auto p-6 mt-16">
      <div className="card">
        <h1 className="font-heading text-3xl font-bold mb-8 text-black">My Profile</h1>
        <dl className="space-y-5">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-gray-500">{label}</dt>
              <dd className="font-medium text-black">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-gray-400 mt-6">Your number and address are filled in from your latest booking.</p>

        <div className="mt-8 space-y-3">
          <Link href="/my-bookings" className="btn-primary">My Bookings</Link>
          <button
            onClick={() => {
              clearTokens();
              router.push("/");
            }}
            className="w-full py-3 rounded-xl text-sm font-medium border border-gray-300 hover:bg-gray-50"
          >
            Log out
          </button>
        </div>
      </div>
    </main>
  );
}
