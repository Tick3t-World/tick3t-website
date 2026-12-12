import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, useAuth } from "@/contexts/AuthContext";

export interface WaitlistEntry {
  eventId: string;
  position: number;
  joinedAt: number;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventImage?: string;
}

interface WaitlistActions {
  entries: Record<string, WaitlistEntry>;
  join: (eventId: string) => Promise<WaitlistEntry>;
  leave: (eventId: string) => Promise<void>;
}

const WaitlistContext = createContext<WaitlistActions | null>(null);

export function WaitlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <AccountWaitlist key={user?.id ?? "guest"} signedIn={!!user}>{children}</AccountWaitlist>;
}

function AccountWaitlist({ children, signedIn }: { children: ReactNode; signedIn: boolean }) {
  const [entries, setEntries] = useState<Record<string, WaitlistEntry>>({});
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    api<WaitlistEntry[]>("/events/waitlist").then(rows => {
      if (active) setEntries(current => ({ ...Object.fromEntries(rows.map(row => [row.eventId, row])), ...current }));
    }).catch(() => {});
    return () => { active = false; };
  }, [signedIn]);

  async function join(eventId: string) {
    const entry = await api<WaitlistEntry>(`/events/${encodeURIComponent(eventId)}/waitlist/member`, {});
    setEntries(current => ({ ...current, [eventId]: entry }));
    return entry;
  }

  async function leave(eventId: string) {
    await api(`/events/${encodeURIComponent(eventId)}/waitlist/member`, undefined, "DELETE");
    setEntries(current => {
      const next = { ...current };
      delete next[eventId];
      return next;
    });
  }

  return <WaitlistContext.Provider value={{ entries, join, leave }}>{children}</WaitlistContext.Provider>;
}

export function useWaitlist() {
  const value = useContext(WaitlistContext);
  if (!value) throw new Error("WaitlistProvider is required");
  return value;
}
