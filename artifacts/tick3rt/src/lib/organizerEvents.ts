import { api } from "@/contexts/AuthContext";

export interface OrganizerEvent {
  id: string;
  title: string;
  startsAt: string;
  location: string | null;
  status: string;
  total: number;
  attendees: number;
  waitlistCount: number;
  ticketTiers: { id: string; name: string; totalSupply: number; remainingSupply: number; currency: string; price: string }[];
}

export async function loadOrganizerEvents() {
  const events: OrganizerEvent[] = [];
  for (let page = 1; ; page++) {
    const data = await api<{ events: OrganizerEvent[]; totalPages: number }>(`/organizers/me/events?page=${page}`);
    events.push(...data.events);
    if (page >= data.totalPages) return events;
  }
}
