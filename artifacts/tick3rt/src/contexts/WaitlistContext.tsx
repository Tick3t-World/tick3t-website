import { createContext, useContext, type ReactNode } from "react";
import { useAccountList, type ListState } from "./useAccountList";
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
  state: ListState;
  entries: Record<string, WaitlistEntry>;
  join: (eventId: string) => Promise<WaitlistEntry>;
  leave: (eventId: string) => Promise<void>;
}

const WaitlistContext = createContext<WaitlistActions | null>(null);

export function WaitlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <AccountWaitlist key={user?.id ?? "guest"} account={user?.id}>{children}</AccountWaitlist>;
}

function AccountWaitlist({ children, account }: { children: ReactNode; account?: string }) {
  const { rows, state, change } = useAccountList<WaitlistEntry>(
    account, "/events/waitlist", row => !!row.eventId,
  );
  const entries = Object.fromEntries(rows.map(row => [row.eventId, row]));
  function join(eventId: string) {
    return change(() => api<WaitlistEntry>(`/events/${encodeURIComponent(eventId)}/waitlist/member`, {}));
  }
  function leave(eventId: string) {
    return change(() => api<void>(`/events/${encodeURIComponent(eventId)}/waitlist/member`, undefined, "DELETE"));
  }
  return <WaitlistContext.Provider value={{ state, entries, join, leave }}>{children}</WaitlistContext.Provider>;
}

export function useWaitlist() {
  const value = useContext(WaitlistContext);
  if (!value) throw new Error("WaitlistProvider is required");
  return value;
}
