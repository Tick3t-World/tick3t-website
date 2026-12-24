import { buildTicketTiers, checkTicketOptions, type TicketOptions } from "./eventPricing";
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
  saleStatus?: "open" | "closed" | "scheduled" | "sold_out";
  nextSaleAt?: string | null;
  activeCapacity?: number;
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

function normalizeEvent(event: CentralEvent): PublishedEventRecord {
  return {
    ...event,
    organizer: event.organizer ?? "",
    category: categoryLabels[event.category ?? "other"] ?? "Other",
    location: event.location ?? "",
    fullAddress: event.fullAddress ?? "",
    description: event.description ?? "",
    image: event.image ?? "",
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
  generalQuantity?: string;
  generalSaleStartsAt?: string;
  generalSaleEndsAt?: string;
  earlyBirdPrice?: string;
  earlyBirdDeadline?: string;
  earlyBirdQuantity?: string;
  category: string;
  currency?: string;
  ticketTiers?: Array<{
    id: string;
    name: string;
    description: string;
    price: string;
    quantity: string;
    saleStartsAt?: string;
    saleEndsAt?: string;
  }>;
  ticketArtwork?: string;
  ticketDesign?: {
    backgroundImage?: string;
  };
  generationConfig?: {
    limitedQuantity?: number;
  };
  ticketFeatures: TicketFeaturesConfig;
}

export async function publishEvent(eventData: PublishableEventData): Promise<PublishedEventRecord> {
  if (eventData.ticketFeatures.hasTimelock && (!Number.isSafeInteger(eventData.ticketFeatures.timelockHours) ||
      eventData.ticketFeatures.timelockHours < 1)) throw new Error("Enter a positive whole number of hours for the transfer cooldown.");
  const tiers = buildTicketTiers(eventData, eventData.date);
  const options = await api<TicketOptions>("/payments/ticket-options");
  checkTicketOptions(tiers, options);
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
    ticketDesign: eventData.ticketArtwork ? { artwork: eventData.ticketArtwork, design: eventData.ticketDesign } : undefined,
    coverImageUrl: eventData.ticketDesign?.backgroundImage || undefined,
    totalCapacity: tiers.reduce((total, tier) => total + tier.totalSupply, 0),
    tiers,
    settings: {
      ...(eventData.ticketFeatures.hasCapacityLimit && { purchaseLimitPerAccount: eventData.ticketFeatures.capacityLimit }),
      ...(eventData.ticketFeatures.hasTimelock && { transferCooldownHours: eventData.ticketFeatures.timelockHours }),
    },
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
    price: event.saleStatus === "scheduled" ? "Sales scheduled" : event.saleStatus === "closed" ? "Sales closed" : event.ticketTiers?.length
      ? new Intl.NumberFormat(undefined, { style: "currency", currency: event.currency }).format(event.price)
      : "Tickets unavailable",
  };
}
