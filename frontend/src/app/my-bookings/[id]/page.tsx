"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Booking, getBooking, updateBooking } from "@/lib/api";
import { AuthError, hasToken, loginPath } from "@/lib/auth";
import { canChangeBooking, formatBookingDate, splitSA, toSAIso } from "@/lib/format";
import SlotPicker from "@/components/SlotPicker";

export default function EditBooking() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hasToken()) {
      router.replace(loginPath());
      return;
    }
    getBooking(params.id)
      .then((b) => {
        setBooking(b);
        const current = splitSA(b.scheduled_at);
        setDate(current.date);
        setTime(current.time);
      })
      .catch((err) => {
        if (err instanceof AuthError) router.replace(loginPath());
        else setLoadError(err.message);
      });
  }, [params.id, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!booking) return;
    setError(null);
    setSubmitting(true);
    try {
      await updateBooking(booking.id, { scheduled_at: toSAIso(date, time) });
      router.push("/my-bookings?updated=1");
    } catch (err) {
      if (err instanceof AuthError) return router.replace(loginPath());
      const reason = err instanceof Error ? err.message : "";
      setError(`${reason} If you need help, WhatsApp us on 078 079 3185.`.trim());
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <main className="max-w-lg mx-auto p-6 mt-10">
        <div className="card text-center">
          <p className="text-gray-600 mb-6">{loadError}</p>
          <Link href="/my-bookings" className="btn-primary">Back to My Bookings</Link>
        </div>
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="max-w-lg mx-auto p-6 mt-10" aria-busy="true">
        <div className="card space-y-6">
          <div className="skeleton h-8 w-1/2" />
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-12" />
          <div className="skeleton h-24" />
          <div className="skeleton h-14" />
        </div>
      </main>
    );
  }

  const editable = booking.status === "pending" || booking.status === "confirmed";
  const unchanged = `${date} ${time}` === `${splitSA(booking.scheduled_at).date} ${splitSA(booking.scheduled_at).time}`;

  return (
    <main className="max-w-lg mx-auto p-6 mt-10">
      <Link href="/my-bookings" className="text-sm text-gray-500 hover:text-black">&larr; My Bookings</Link>
      <div className="card mt-3">
        <h1 className="font-heading text-3xl font-bold mb-2 text-black">Reschedule</h1>
        <p className="text-gray-500 mb-1 text-sm">{booking.service_detail.category_display} · {booking.service_detail.name}</p>
        <p className="text-gray-500 mb-8 text-sm">
          Currently: <span className="font-medium text-black">{formatBookingDate(booking.scheduled_at)}</span>
        </p>

        {!editable ? (
          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
            This booking is {booking.status} and can no longer be changed.
          </p>
        ) : !canChangeBooking(booking.scheduled_at) ? (
          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
            Bookings can&apos;t be rescheduled within 24 hours of the appointment. If you need to make a change,
            WhatsApp us on 078 079 3185.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <SlotPicker
              serviceId={booking.service}
              durationMinutes={booking.service_detail.duration_minutes}
              bookingId={booking.id}
              date={date}
              onDateChange={setDate}
              time={time}
              onTimeChange={setTime}
            />

            {error && <p className="alert-error">{error}</p>}

            <button disabled={submitting || !time || unchanged} className="btn-primary">
              {submitting ? "Saving..." : "Save New Time"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
