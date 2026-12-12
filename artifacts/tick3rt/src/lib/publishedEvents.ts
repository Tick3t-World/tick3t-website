import type { TicketFeaturesConfig } from "@/components/TicketFeatures";
import { api } from "@/contexts/AuthContext";
import {
  createEvent,
  type PublishedEvent,
  type PublishedEventInput,
} from "@workspace/api-client-react";

export type PublishedEventRecord = Omit<PublishedEvent, "ticketTiers"> & {
  ticketTiers?: Array<{
    id: string;
    name: string;
    description: string;
    price: number;
    quantity: number;
    available: number;
  }>;
  resaleAvailable?: number;
  resaleFromPrice?: number;
};

type CentralEvent = Omit<PublishedEventRecord, "ticketTiers" | "organizer" | "category" | "location" | "image" | "fullAddress" | "description" | "currency"> & {
  startsAt: string;
  organizer: string | null;
  category: string | null;
  location: string | null;
  image: string | null;
  fullAddress: string | null;
  description: string | null;
  ticketTiers: Array<{
    id: string;
    name: string;
    description?: string | null;
    price: string | number;
    currency: string;
    totalSupply: number;
    remainingSupply: number;
  }>;
};
const categoryLabels: Record<string, string> = {
  music: "Music Festival",
  arts: "Art & Culture",
  tech: "Tech & Networking",
  sports: "Sports",
  food: "Food & Drink",
  business: "Business",
  education: "Education",
  charity: "Charity",
  other: "Other",
};
const defaultImage = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&h=600&fit=crop";

function normalizeEvent(event: PublishedEventRecord | CentralEvent): PublishedEventRecord {
  if (!("startsAt" in event)) return event;
  return {
    ...event,
    organizer: event.organizer ?? "",
    category: categoryLabels[event.category ?? "other"] ?? event.category ?? "Other",
    location: event.location ?? "",
    fullAddress: event.fullAddress ?? "",
    description: event.description ?? "",
    image: event.image ?? defaultImage,
    currency: event.ticketTiers[0]?.currency ?? "USD",
    ticketTiers: event.ticketTiers.map(tier => ({
      id: tier.id,
      name: tier.name,
      description: tier.description ?? "",
      price: Number(tier.price),
      quantity: tier.totalSupply,
      available: tier.remainingSupply,
    })),
  };
}

export interface PublishableEventData {
  title: string;
  date: string;
  location: string;
  description: string;
  price: string;
  totalTickets: string;
  category: string;
  currency?: string;
  ticketTiers?: Array<{
    id: string;
    name: string;
    description: string;
    price: string;
    quantity: string;
  }>;
  ticketDesign?: {
    backgroundImage?: string;
  };
  generationConfig?: {
    limitedQuantity?: number;
  };
  ticketFeatures: TicketFeaturesConfig;
}

function formatPublishedDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { date: "Date to be announced", time: "Time to be announced" };

  return {
    date: parsed.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
    time: parsed.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

export async function publishEvent(
  eventData: PublishableEventData,
): Promise<PublishedEventRecord> {
  const { date, time } = formatPublishedDate(eventData.date);
  const configuredTotal = Number.parseInt(eventData.totalTickets, 10);
  const fallbackTotal = eventData.generationConfig?.limitedQuantity ?? 100;
  const total = Number.isInteger(configuredTotal) && configuredTotal > 0 ? configuredTotal : fallbackTotal;
  const configuredPrice = Number.parseFloat(eventData.price);
  const purchaseLimit = eventData.ticketFeatures.hasCapacityLimit
    ? Math.max(1, Math.trunc(eventData.ticketFeatures.capacityLimit))
    : undefined;
  const ticketTiers = (eventData.ticketTiers ?? []).map((tier) => ({
    id: tier.id,
    name: tier.name.trim(),
    description: tier.description.trim(),
    price: Number.parseFloat(tier.price),
    quantity: Number.parseInt(tier.quantity, 10),
  }));

  const input: PublishedEventInput = {
    title: eventData.title.trim() || "Untitled event",
    date,
    time,
    location: eventData.location.trim() || "Location to be announced",
    fullAddress: eventData.location.trim() || "Location to be announced",
    description: eventData.description.trim() || "More event details are coming soon.",
    image: eventData.ticketDesign?.backgroundImage || defaultImage,
    category: eventData.category || "Event",
    total,
    tags: [],
    amenities: ["Secure digital ticket", "Vouch check-in"],
    price: Number.isFinite(configuredPrice) && configuredPrice >= 0 ? configuredPrice : 0,
    currency: eventData.currency || "USD",
    purchaseLimitPerAccount: purchaseLimit,
    ticketTiers: ticketTiers.length > 0 ? ticketTiers : undefined,
  };

  return createEvent(input);
}

export async function getPublishedEvents(): Promise<PublishedEventRecord[]> {
  const events: PublishedEventRecord[] = [];
  for (let page = 1; ; page++) {
    const response = await api<PublishedEventRecord[] | {
      events: CentralEvent[];
      pagination: { totalPages: number };
    }>(`/events?limit=100&page=${page}`);
    if (Array.isArray(response)) return response;
    events.push(...response.events.map(normalizeEvent));
    if (page >= response.pagination.totalPages) return events;
  }
}

export async function getPublishedEvent(
  eventId: string,
): Promise<PublishedEventRecord | null> {
  try {
    const event = await api<PublishedEventRecord | CentralEvent>("/events/" + encodeURIComponent(eventId));
    return normalizeEvent(event);
  } catch {
    return null;
  }
}
