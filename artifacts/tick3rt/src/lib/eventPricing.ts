export type TicketOptions = { currencies: string[]; free: boolean; hosted: "smilepay_sandbox" | null };

type Pricing = {
  price: string;
  currency?: string;
  generalQuantity?: string;
  generalSaleStartsAt?: string;
  generalSaleEndsAt?: string;
  earlyBirdQuantity?: string;
  earlyBirdPrice?: string;
  earlyBirdDeadline?: string;
  ticketTiers?: { name: string; description: string; price: string; quantity: string; saleStartsAt?: string; saleEndsAt?: string }[];
};

type Tier = {
  name: string; description?: string; price: number; totalSupply: number; currency: string;
  tierType?: "early_bird"; saleStartsAt?: string; saleEndsAt?: string;
};

function amount(value: string) {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(value.trim())) throw new Error("Enter a ticket price with up to two decimals. Enter 0 for free tickets.");
  return Number(value);
}

function quantity(value?: string) {
  const count = Number(value);
  if (!Number.isSafeInteger(count) || count < 1) throw new Error("Enter a positive whole number of tickets for each tier.");
  return count;
}

export function buildTicketTiers(input: Pricing, date: string): Tier[] {
  const currency = input.currency || "USD";
  function windowFor(open?: string, close?: string) {
    const starts = open ? Date.parse(open) : Date.now();
    const ends = Date.parse(close || date);
    if (!(ends > Math.max(starts, Date.now()) && ends <= Date.parse(date))) {
      throw new Error("Ticket sales must close after opening and no later than the event start.");
    }
    return {
      ...(open && { saleStartsAt: new Date(starts).toISOString() }),
      ...(close && { saleEndsAt: new Date(ends).toISOString() }),
    };
  }
  const tiers: Tier[] = (input.ticketTiers ?? []).map(tier => {
    if (!tier.name.trim()) throw new Error("Give each ticket type a name.");
    return { name: tier.name.trim(), description: tier.description.trim(), price: amount(tier.price),
      totalSupply: quantity(tier.quantity), ...windowFor(tier.saleStartsAt, tier.saleEndsAt), currency };
  });
  if (input.price || input.generalQuantity || input.generalSaleStartsAt || input.generalSaleEndsAt || !tiers.length) {
    tiers.unshift({ name: "General Admission", price: amount(input.price), totalSupply: quantity(input.generalQuantity), ...windowFor(input.generalSaleStartsAt, input.generalSaleEndsAt), currency });
  }
  if (input.earlyBirdPrice || input.earlyBirdQuantity || input.earlyBirdDeadline) {
    const deadline = Date.parse(input.earlyBirdDeadline || "");
    if (!(deadline > Date.now() && deadline < Date.parse(date))) throw new Error("Choose a future early-bird deadline before the event.");
    tiers.push({ name: "Early Bird", tierType: "early_bird", price: amount(input.earlyBirdPrice || ""),
      totalSupply: quantity(input.earlyBirdQuantity), currency, saleEndsAt: new Date(deadline).toISOString() });
  }
  const capacity = tiers.reduce((sum, t) => sum + t.totalSupply, 0);
  if (tiers.length > 50 || capacity > 2147483647) throw new Error("Reduce the ticket quantity or number of ticket types.");
  return tiers;
}

export function checkTicketOptions(tiers: Tier[], options: TicketOptions) {
  if (tiers.some(tier => !options.currencies.includes(tier.currency))) throw new Error("Choose an available checkout currency.");
  if (tiers.some(tier => tier.price === 0) && !options.free) throw new Error("Free registration is unavailable.");
  if (tiers.some(tier => tier.price > 0) && options.hosted !== "smilepay_sandbox") {
    throw new Error("Paid checkout is unavailable. Save your draft and try again when checkout is enabled.");
  }
}
