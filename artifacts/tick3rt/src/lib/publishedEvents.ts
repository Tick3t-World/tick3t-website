import type { TicketFeaturesConfig } from "@/components/TicketFeatures";
import { api } from "@/contexts/AuthContext";
import {
  type PublishedEvent,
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
  featured?: boolean;
  locationCity?: string | null;
  waitlistCount?: number;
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
export const categoryLabels: Record<string, string> = {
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

function normalizeEvent(event: CentralEvent): PublishedEventRecord {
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

export async function publishEvent(eventData: PublishableEventData): Promise<PublishedEventRecord> {
  const currency = eventData.currency || "USD";
  const tiers: { name: string; description?: string; price: number; totalSupply: number; currency: string }[] = eventData.ticketTiers?.length
    ? eventData.ticketTiers.map(tier => ({
        name: tier.name.trim(),
        description: tier.description.trim(),
        price: Number(tier.price),
        totalSupply: Number(tier.quantity),
        currency,
      }))
    : [{
        name: "General Admission",
        price: Number(eventData.price),
        totalSupply: Number(eventData.totalTickets || eventData.generationConfig?.limitedQuantity),
        currency,
      }];
  const categoryByName: Record<string, string> = {
    music: "music", concert: "music", festival: "music", theater: "arts", exhibition: "arts", networking: "business", conference: "business", workshop: "education", sports: "sports", art: "arts", arts: "arts", technology: "tech",
    tech: "tech", food: "food", business: "business", education: "education", charity: "charity",
  };
  const event = await api<CentralEvent>("/events/publish", {
    title: eventData.title.trim(),
    description: eventData.description.trim(),
    category: categoryByName[eventData.category] ?? "other",
    startsAt: new Date(eventData.date).toISOString(),
    venueName: eventData.location.trim(),
    coverImageUrl: eventData.ticketDesign?.backgroundImage || undefined,
    totalCapacity: tiers.reduce((total, tier) => total + tier.totalSupply, 0),
    tiers,
    settings: eventData.ticketFeatures.hasCapacityLimit
      ? { purchaseLimitPerAccount: eventData.ticketFeatures.capacityLimit }
      : {},
  });
  return normalizeEvent(event);
}

export async function getPublishedEvents(): Promise<PublishedEventRecord[]> {
  const events: PublishedEventRecord[] = [];
  for (let page = 1; ; page++) {
    const response = await api<{
      events: CentralEvent[];
      pagination: { totalPages: number };
    }>(`/events?limit=100&page=${page}`);
    events.push(...response.events.map(normalizeEvent));
    if (page >= response.pagination.totalPages) return events;
  }
}

export async function getPublishedEvent(eventId: string): Promise<PublishedEventRecord | null> {
  try {
    const event = await api<CentralEvent>("/events/" + encodeURIComponent(eventId));
    return normalizeEvent(event);
  } catch (error) {
    if (error instanceof Error && "status" in error && error.status === 404) return null;
    throw error;
  }
}

export function eventCardDetails(event: PublishedEventRecord) {
  return {
    ...event,
    date: [event.date, event.time].filter(Boolean).join(" • "),
    price: event.ticketTiers?.length
      ? new Intl.NumberFormat(undefined, { style: "currency", currency: event.currency }).format(event.price)
      : "Tickets unavailable",
  };
}
