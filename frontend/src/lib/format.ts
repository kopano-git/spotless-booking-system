// Display helpers. All times are shown in South African time, whatever the visitor's device is set to.

const TZ = "Africa/Johannesburg";

/** "Mon, 14 Dec 2026 · 10:00" */
export function formatBookingDate(iso: string) {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-ZA", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("en-ZA", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  return `${date} · ${time}`;
}

/** "09:00" -> "9am", "13:00" -> "1pm" */
export function formatSlot(slot: string) {
  const hour = Number(slot.slice(0, 2));
  const suffix = hour < 12 ? "am" : "pm";
  return `${hour % 12 || 12}${suffix}`;
}

/** Today's date in South Africa as YYYY-MM-DD, for date inputs. */
export function todayInSA() {
  return new Date().toLocaleDateString("en-CA", { timeZone: TZ });
}

/** Date (YYYY-MM-DD) and hour (HH:00) of an ISO timestamp, in South African time. */
export function splitSA(iso: string) {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-CA", { timeZone: TZ });
  const hour = d.toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }).slice(0, 2);
  return { date, time: `${hour}:00` };
}

/** ISO timestamp for a South African date + "HH:00" slot (SA has no daylight saving: always +02:00). */
export function toSAIso(date: string, slot: string) {
  return `${date}T${slot}:00+02:00`;
}

/** Bookings can't be cancelled or rescheduled within this many hours of the appointment (matches the backend). */
export const CHANGE_CUTOFF_HOURS = 24;

export function canChangeBooking(iso: string) {
  return new Date(iso).getTime() - Date.now() >= CHANGE_CUTOFF_HOURS * 60 * 60 * 1000;
}

/** 105 -> "1h 45min", 60 -> "1h", 45 -> "45 min" */
export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours}h ${rest}min` : `${hours}h`;
}

/** When a job starting at slot ("HH:00") finishes: ("09:00", 150) -> "11:30am" */
export function formatEndTime(slot: string, durationMinutes: number) {
  const total = Number(slot.slice(0, 2)) * 60 + durationMinutes;
  const hour = Math.floor(total / 60);
  const minutes = total % 60;
  const suffix = hour < 12 ? "am" : "pm";
  return `${hour % 12 || 12}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}${suffix}`;
}
