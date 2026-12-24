import { useEffect, useState } from "react";

type Window = { expiresAt?: string | null; eventStartsAt?: string | null };

export function listingDeadline(row: Window) {
  return Math.min(row.expiresAt ? Date.parse(row.expiresAt) : Infinity,
    row.eventStartsAt ? Date.parse(row.eventStartsAt) : Infinity);
}

// Reconcile on the nearest known deadline even if the marketplace request fails.
export function useListingClock(rows: Window[]) {
  const [now, setNow] = useState(Date.now);
  const deadline = rows.reduce((next, row) => {
    const end = listingDeadline(row);
    return end > now ? Math.min(next, end) : next;
  }, Infinity);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = Number.isFinite(deadline)
      ? window.setTimeout(tick, Math.max(1, Math.min(deadline - Date.now() + 1, 2147483647))) : undefined;
    window.addEventListener("focus", tick);
    return () => { window.clearTimeout(timer); window.removeEventListener("focus", tick); };
  }, [deadline, now]);
  return Math.max(now, Date.now());
}
