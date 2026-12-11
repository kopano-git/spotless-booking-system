import { authFetch } from "./auth";

const getBaseUrl = () => {
  // 1. Browser: Use relative path (rewrites handle it)
  if (typeof window !== "undefined") return "/api";

  // 2. Server: Use the internal service URL
  if (process.env.BACKEND_INTERNAL_URL) {
    return `${process.env.BACKEND_INTERNAL_URL}/api`;
  }

  // 3. Local fallback
  return "http://localhost:8000/api";
};

const API_URL = getBaseUrl();

export type Service = {
  id: number;
  name: string;
  category: string;
  category_display: string;
  description: string;
  price: string;
  duration_minutes: number;
};

export type BookingPayload = {
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  service: number;
  scheduled_at: string;
  location_type: "in_store" | "mobile";
  address?: string;
  notes?: string;
  payment_method?: string; // <-- Add this

};

export async function getServices(): Promise<Service[]> {
  // Using full URL here for server-side rendering
  const res = await fetch(`${API_URL}/services/`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load services: ${res.status}`);
  return res.json();
}

export type Booking = {
  id: number;
  customer_name: string;
  customer_phone: string;
  service: number;
  service_detail: Service;
  scheduled_at: string;
  scheduled_at_display: string;
  address: string;
  notes: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  payment_status: "unpaid" | "paid";
  payment_method: string | null;
};

// Turns DRF error bodies ({"detail": ...}, ["msg"], {"field": ["msg"]}) into one readable line.
function readableError(err: unknown, fallback: string): string {
  const first = (v: unknown): string | undefined => {
    if (typeof v === "string") return v;
    if (Array.isArray(v)) return first(v[0]);
    if (v && typeof v === "object") return first(Object.values(v)[0]);
    return undefined;
  };
  return first(err) || fallback;
}

async function parse<T>(res: Response, fallback: string): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    let err: unknown = null;
    try {
      err = JSON.parse(text);
    } catch {
      console.error("Backend error response:", text); // HTML 500 page
    }
    throw new Error(readableError(err, fallback));
  }
  return res.json();
}

export async function getBookings(): Promise<Booking[]> {
  return parse(await authFetch(`${API_URL}/bookings/`), "Could not load your bookings.");
}

export async function getBooking(id: number | string): Promise<Booking> {
  return parse(await authFetch(`${API_URL}/bookings/${id}/`), "Booking could not be found.");
}

export async function createBooking(payload: BookingPayload): Promise<Booking> {
  const res = await authFetch(`${API_URL}/bookings/`, { method: "POST", body: JSON.stringify(payload) });
  return parse(res, "Something went wrong. Please try again.");
}

export async function updateBooking(id: number, payload: Partial<BookingPayload>): Promise<Booking> {
  const res = await authFetch(`${API_URL}/bookings/${id}/`, { method: "PATCH", body: JSON.stringify(payload) });
  return parse(res, "Failed to update booking.");
}

export async function cancelBooking(id: number) {
  const res = await authFetch(`${API_URL}/bookings/${id}/cancel/`, { method: "POST" });
  return parse(res, "Failed to cancel booking.");
}

export type Profile = { username: string; email: string; last_phone: string; last_address: string };

export async function getProfile(): Promise<Profile> {
  return parse(await authFetch(`${API_URL}/me/`), "Could not load your profile.");
}
