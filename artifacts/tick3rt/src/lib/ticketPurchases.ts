import { api } from "@/contexts/AuthContext";

export type EventPurchaseStatus = { purchasedQuantity: number; available: number };
export type Checkout = { paymentId: string; redirectUrl?: string };

export function getPurchasedTicketStatus(eventId: string) {
  return api<EventPurchaseStatus>(`/events/${encodeURIComponent(eventId)}/purchase-status`);
}

export function claimFreeTickets(eventId: string, ticketTierId: string, quantity: number, checkoutKey: string) {
  return api<{ tickets: string[] }>(`/events/${encodeURIComponent(eventId)}/claim`, { ticketTierId, quantity, checkoutKey });
}
