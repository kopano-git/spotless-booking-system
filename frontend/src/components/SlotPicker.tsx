"use client";

import { useEffect, useState } from "react";
import { formatSlot, todayInSA } from "@/lib/format";

type Props = {
  serviceId: number | string;
  date: string;
  onDateChange: (date: string) => void;
  time: string;
  onTimeChange: (time: string) => void;
  /** When rescheduling, the booking being moved, so its own slot counts as free. */
  bookingId?: number | string;
};

/** Date input plus the available start times for that day, from /api/availability/. */
export default function SlotPicker({ serviceId, date, onDateChange, time, onTimeChange, bookingId }: Props) {
  const [slots, setSlots] = useState<string[]>([]);
  const [closed, setClosed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    const params = new URLSearchParams({ date, service_id: String(serviceId) });
    if (bookingId) params.set("booking_id", String(bookingId));

    fetch(`/api/availability/?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const available: string[] = data.available_slots || [];
        setSlots(available);
        setClosed(!!data.closed);
        // Drop a selected time that isn't offered on the new date.
        if (time && !available.includes(time)) onTimeChange("");
      })
      .catch(() => {
        if (cancelled) return;
        setSlots([]);
        setFailed(true);
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch only when the day or service changes
  }, [date, serviceId, bookingId]);

  let body;
  if (loading) {
    body = (
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton h-9" />
        ))}
      </div>
    );
  } else if (failed) {
    body = <p className="alert-error">Could not load available times. Please try again.</p>;
  } else if (closed) {
    body = (
      <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
        We&apos;re closed on Sundays. Please pick another day.
      </p>
    );
  } else if (slots.length === 0) {
    body = (
      <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
        No times left on this day. Please pick another date.
      </p>
    );
  } else {
    body = (
      <div className="grid grid-cols-4 gap-2">
        {slots.map((slot) => (
          <button
            key={slot}
            type="button"
            onClick={() => onTimeChange(slot)}
            aria-pressed={time === slot}
            className={`py-2 rounded-lg text-sm font-medium transition-all ${
              time === slot ? "bg-black text-white shadow-md" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {formatSlot(slot)}
          </button>
        ))}
      </div>
    );
  }

  return (
    <>
      <div>
        <label htmlFor="booking-date" className="field-label">Date</label>
        <input
          id="booking-date"
          type="date"
          required
          min={todayInSA()}
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          className="field"
        />
        <p className="text-xs text-gray-400 mt-1.5">Mon–Fri 9am–6pm · Sat 9am–1pm · Sun closed</p>
      </div>
      <div>
        <span className="field-label mb-2">Time</span>
        {body}
      </div>
    </>
  );
}
