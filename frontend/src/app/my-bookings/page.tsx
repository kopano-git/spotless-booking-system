"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Booking, cancelBooking, getBookings } from "@/lib/api";
import { AuthError, hasToken, loginPath } from "@/lib/auth";
import { canChangeBooking, formatBookingDate } from "@/lib/format";

const STATUS_STYLES: Record<Booking["status"], string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  completed: "bg-gray-200 text-gray-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function MyBookings() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const load = useCallback(() => {
    getBookings()
      .then(setBookings)
      .catch((err) => {
        if (err instanceof AuthError) router.replace(loginPath());
        else setError(err.message);
      });
  }, [router]);

  useEffect(() => {
    if (!hasToken()) {
      router.replace(loginPath());
      return;
    }
    if (new URLSearchParams(window.location.search).get("updated")) {
      setNotice("Your booking has been rescheduled.");
      window.history.replaceState(null, "", "/my-bookings");
    }
    load();
  }, [load, router]);

  const handleCancel = async (b: Booking) => {
    if (!window.confirm(`Cancel your ${b.service_detail.category_display} (${b.service_detail.name}) on ${formatBookingDate(b.scheduled_at)}?`)) return;
    setCancellingId(b.id);
    setNotice(null);
    setError(null);
    try {
      await cancelBooking(b.id);
      setNotice("Your booking has been cancelled.");
      load();
    } catch (err) {
      if (err instanceof AuthError) return router.replace(loginPath());
      setError(err instanceof Error ? err.message : "Could not cancel booking.");
    } finally {
      setCancellingId(null);
    }
  };

  if (!bookings && !error) {
    return (
      <div className="max-w-3xl mx-auto mt-10 p-6 space-y-4" aria-busy="true">
        <div className="skeleton h-9 w-64 mb-6" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-32" />
        ))}
      </div>
    );
  }

  const list = bookings ?? [];
  const now = Date.now();
  const isActive = (b: Booking) => b.status === "pending" || b.status === "confirmed";
  const isPast = (b: Booking) => new Date(b.scheduled_at).getTime() <= now;
  // Upcoming = still active and not yet started. Anything whose time has passed moves to history,
  // even if it hasn't been marked completed in admin yet.
  const upcoming = list
    .filter((b) => isActive(b) && !isPast(b))
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)); // soonest first
  const past = list.filter((b) => !isActive(b) || isPast(b));

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6">
      {notice && (
        <p role="status" className="mb-6 text-sm text-green-800 bg-green-50 border border-green-100 p-3 rounded-lg">
          {notice}
        </p>
      )}
      {error && <p className="alert-error mb-6">{error}</p>}

      <section className="mb-12">
        <h1 className="font-heading text-3xl font-bold mb-6 text-black">Upcoming Bookings</h1>

        <div className="space-y-4">
          {upcoming.length === 0 && (
            <div className="card text-center">
              <p className="text-gray-500 mb-4">You don&apos;t have any upcoming bookings.</p>
              <Link href="/" className="inline-block bg-black text-white px-6 py-3 rounded-full text-sm font-medium hover:bg-gray-800">
                Book a Service
              </Link>
            </div>
          )}

          {upcoming.map((b) => (
            <div key={b.id} className="card flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">{b.service_detail.category_display}</p>
                <h2 className="font-heading font-bold text-lg text-black">{b.service_detail.name}</h2>
                <p className="text-black text-sm font-medium mt-1">{formatBookingDate(b.scheduled_at)}</p>
                <p className="text-gray-500 text-sm">{b.address}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge className={STATUS_STYLES[b.status]}>{b.status}</Badge>
                  <Badge className={b.payment_status === "paid" ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-800"}>
                    {b.payment_status}
                  </Badge>
                  <span className="text-xs text-gray-400">R {b.service_detail.price} · Ref #{b.id}</span>
                </div>
              </div>

              {!canChangeBooking(b.scheduled_at) ? (
                <p className="text-xs text-gray-500 sm:text-right sm:max-w-[12rem] border-t sm:border-t-0 pt-4 sm:pt-0">
                  Less than 24 hours to go. To make changes, WhatsApp us on 078 079 3185.
                </p>
              ) : (
              <div className="flex flex-wrap items-center gap-3 border-t sm:border-t-0 pt-4 sm:pt-0">
                <Link
                  href={`/my-bookings/${b.id}`}
                  className="px-4 py-2 text-xs font-semibold tracking-wide text-black bg-white border border-gray-300 rounded-full hover:bg-black hover:text-white transition-all active:scale-95"
                >
                  Reschedule
                </Link>
                <button
                  onClick={() => handleCancel(b)}
                  disabled={cancellingId === b.id}
                  className="px-4 py-2 text-xs font-semibold tracking-wide text-red-600 bg-white border border-red-200 rounded-full hover:bg-red-50 transition-all active:scale-95 disabled:opacity-50"
                >
                  {cancellingId === b.id ? "Cancelling..." : "Cancel"}
                </button>
              </div>
              )}
            </div>
          ))}
        </div>
        {upcoming.length > 0 && (
          <p className="text-xs text-gray-400 mt-4">Bookings can be rescheduled or cancelled up to 24 hours before the appointment.</p>
        )}
      </section>

      <section>
        <h2 className="font-heading text-2xl font-bold mb-6 text-gray-800">Booking History</h2>

        <div className="space-y-4">
          {past.length === 0 && (
            <div className="text-center p-6 bg-gray-50 rounded-3xl border border-gray-100">
              <p className="text-gray-400">No past bookings yet.</p>
            </div>
          )}

          {past.map((b) => (
            <div key={b.id} className="bg-gray-50 p-6 rounded-3xl border border-gray-100 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">{b.service_detail.category_display}</p>
                <h3 className="font-heading font-bold text-lg text-gray-600">{b.service_detail.name}</h3>
                <p className="text-gray-500 text-sm">{formatBookingDate(b.scheduled_at)}</p>
                <div className="mt-3 flex items-center gap-2">
                  {isActive(b) ? (
                    <Badge className="bg-gray-200 text-gray-700">past</Badge>
                  ) : (
                    <Badge className={STATUS_STYLES[b.status]}>{b.status}</Badge>
                  )}
                </div>
              </div>
              <div className="sm:text-right">
                <Badge className={b.payment_status === "paid" ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-800"}>
                  {b.payment_status}
                </Badge>
                {b.payment_status === "paid" && (
                  <div className="text-sm text-gray-500 mt-2">
                    Paid via <span className="font-medium text-black capitalize">{b.payment_method || "Unknown"}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${className}`}>{children}</span>;
}
