"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createBooking, getProfile, getServices, Service } from "@/lib/api";
import { AuthError, hasToken, loginPath } from "@/lib/auth";
import { formatDuration, todayInSA, toSAIso } from "@/lib/format";
import SlotPicker from "@/components/SlotPicker";

export default function BookingForm() {
  const params = useParams<{ serviceId: string }>();
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [service, setService] = useState<Service | null>(null);
  const [form, setForm] = useState({ customer_name: "", customer_phone: "", address: "", notes: "" });
  const [date, setDate] = useState(todayInSA());
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Require login, then pre-fill details from the last booking.
  useEffect(() => {
    if (!hasToken()) {
      router.replace(loginPath());
      return;
    }
    getProfile()
      .then((p) =>
        setForm((f) => ({
          ...f,
          customer_name: f.customer_name || p.username,
          customer_phone: f.customer_phone || p.last_phone || "",
          address: f.address || p.last_address || "",
        }))
      )
      .then(() => setReady(true))
      .catch((err) => {
        if (err instanceof AuthError) router.replace(loginPath());
        else setReady(true); // pre-fill is optional
      });
  }, [router]);

  // Service details for the header and slot end times.
  useEffect(() => {
    getServices()
      .then((all) => setService(all.find((s) => String(s.id) === params.serviceId) ?? null))
      .catch(() => setService(null));
  }, [params.serviceId]);

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const booking = await createBooking({
        ...form,
        service: Number(params.serviceId),
        scheduled_at: toSAIso(date, time),
        location_type: "mobile",
      });
      router.push(`/confirmation/${booking.id}`);
    } catch (err) {
      if (err instanceof AuthError) return router.replace(loginPath());
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready) return <FormSkeleton />;

  return (
    <main className="max-w-lg mx-auto p-6 mt-10">
      <div className="card">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
          {service?.category_display ?? "Mobile Detailing"}
        </p>
        <h1 className="font-heading text-3xl font-bold mb-2 text-black">{service?.name ?? "Book a Service"}</h1>
        {service && (
          <p className="text-sm text-black mb-1">
            R {service.price} · about {formatDuration(service.duration_minutes)}
          </p>
        )}
        <p className="text-gray-500 mb-8 text-sm">We come to you. Please provide your address below.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="field-label">Name</label>
              <input id="name" required autoComplete="name" placeholder="Your name" value={form.customer_name}
                onChange={(e) => update("customer_name", e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="phone" className="field-label">WhatsApp number</label>
              <input id="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="082 123 4567"
                value={form.customer_phone} onChange={(e) => update("customer_phone", e.target.value)} className="field" />
            </div>
          </div>

          <div>
            <label htmlFor="address" className="field-label">Your address</label>
            <textarea id="address" required autoComplete="street-address" placeholder="Where should we come to?"
              value={form.address} onChange={(e) => update("address", e.target.value)} className="field" />
          </div>

          <SlotPicker serviceId={params.serviceId} durationMinutes={service?.duration_minutes} date={date} onDateChange={setDate} time={time} onTimeChange={setTime} />

          <div>
            <label htmlFor="notes" className="field-label">
              Notes <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea id="notes" rows={2} placeholder="Gate code, parking, anything we should know"
              value={form.notes} onChange={(e) => update("notes", e.target.value)} className="field" />
          </div>

          {error && <p className="alert-error">{error}</p>}

          <div>
            <button disabled={submitting || !time} className="btn-primary">
              {submitting ? "Booking..." : "Confirm Booking"}
            </button>
            <p className="text-xs text-gray-400 text-center font-light mt-3">
              No online payment required. Payment is collected upon arrival, before the service begins.
            </p>
          </div>
        </form>
      </div>
    </main>
  );
}

function FormSkeleton() {
  return (
    <main className="max-w-lg mx-auto p-6 mt-10" aria-busy="true">
      <div className="card space-y-6">
        <div className="skeleton h-8 w-2/3" />
        <div className="skeleton h-4 w-1/2" />
        <div className="grid grid-cols-2 gap-4">
          <div className="skeleton h-12" />
          <div className="skeleton h-12" />
        </div>
        <div className="skeleton h-20" />
        <div className="skeleton h-12" />
        <div className="skeleton h-14" />
      </div>
    </main>
  );
}
