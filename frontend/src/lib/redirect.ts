/** The ?next= path to return to after login, limited to this site. */
export function nextPath(fallback = "/my-bookings") {
  if (typeof window === "undefined") return fallback;
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
