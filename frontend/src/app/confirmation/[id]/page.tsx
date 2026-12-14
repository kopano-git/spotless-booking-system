"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Booking, getBooking } from "@/lib/api";
import { AuthError, loginPath } from "@/lib/auth";
import { formatBookingDate } from "@/lib/format";

export default function Confirmation() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!params.id) return;
    getBooking(params.id)
      .then(setBooking)
      .catch((err) => {
        if (err instanceof AuthError) router.replace(loginPath());
        else setNotFound(true);
      });
  }, [params.id, router]);

  if (notFound) {
    return (
      <main className="max-w-lg mx-auto p-6 mt-20">
        <div className="card text-center">
          <p className="text-gray-600 mb-6">Booking could not be found.</p>
          <Link href="/my-bookings" className="btn-primary">View My Bookings</Link>
        </div>
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="max-w-lg mx-auto p-6 mt-20" aria-busy="true">
        <div className="card space-y-5 flex flex-col items-center">
          <div className="skeleton w-20 h-20 rounded-full" />
          <div className="skeleton h-8 w-2/3" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-48 w-full" />
        </div>
      </main>
    );
  }

  const itemType = booking.service_detail.category === "sneaker" ? "kicks" : "ride";

  return (
    <main className="max-w-lg mx-auto p-6 mt-20">
      <div className="card text-center sm:p-10">
        <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
          </svg>
        </div>

        <h1 className="font-heading text-3xl font-bold mb-3 text-black">Booking Confirmed</h1>
        <p className="text-gray-500 mb-8 font-light">
          Your slot is locked in. We can&apos;t wait to make your {itemType} spotless.
        </p>

        <dl className="bg-gray-50 rounded-2xl p-6 mb-8 text-left border border-gray-100 space-y-3">
          <Row label="Reference"><span className="font-mono font-bold">#{booking.id}</span></Row>
          <Row label="Service">{booking.service_detail.category_display} · {booking.service_detail.name}</Row>
          <Row label="When">{formatBookingDate(booking.scheduled_at)}</Row>
          <Row label="Where">{booking.address}</Row>
          <Row label="Price">R {booking.service_detail.price}</Row>

          <div className="pt-3 border-t border-gray-200">
            <h3 className="font-medium text-black mb-2">Payment</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Payment is collected <strong className="text-black">when we arrive at your address</strong>, before
              the service starts. We accept Cash, Card or EFT.
            </p>
          </div>
        </dl>

        <Link href="/my-bookings" className="btn-primary">View My Bookings</Link>
        <p className="text-xs text-gray-400 mt-4">
          Need to change something? You can reschedule from My Bookings.
        </p>
      </div>
    </main>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between items-start gap-4">
      <dt className="text-sm text-gray-500 shrink-0">{label}</dt>
      <dd className="font-medium text-black text-right">{children}</dd>
    </div>
  );
}
