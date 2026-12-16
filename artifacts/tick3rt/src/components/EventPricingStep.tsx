
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { DollarSign, Calendar, Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import CurrencySelector from "./pricing/CurrencySelector";
import PaymentMethodsSelector from "./pricing/PaymentMethodsSelector";

export interface EditableTicketTier {
  id: string;
  name: string;
  description: string;
  price: string;
  quantity: string;
  saleStartsAt?: string;
  saleEndsAt?: string;
}

export interface PricingData {
  currency: string;
  price: string;
  earlyBirdPrice: string;
  earlyBirdDeadline: string;
  generalQuantity: string;
  generalSaleStartsAt?: string;
  generalSaleEndsAt?: string;
  earlyBirdQuantity: string;
  ticketTiers: EditableTicketTier[];
}

interface EventPricingStepProps {
  pricingData: PricingData;
  onPricingChange: (data: PricingData) => void;
}

const EventPricingStep = ({ pricingData, onPricingChange }: EventPricingStepProps) => {
  const handleChange = (field: keyof PricingData, value: string | string[]) => {
    onPricingChange({
      ...pricingData,
      [field]: value
    });
  };

  const currencies = [
    { code: 'USD', symbol: '$' },
    { code: 'EUR', symbol: '€' },
    { code: 'GBP', symbol: '£' },
    { code: 'CAD', symbol: 'C$' },
    { code: 'AUD', symbol: 'A$' }
  ];

  const getCurrencySymbol = (code: string) => {
    return currencies.find(c => c.code === code)?.symbol || '$';
  };

  const updateTier = (index: number, field: keyof EditableTicketTier, value: string) => {
    const ticketTiers = pricingData.ticketTiers.map((tier, tierIndex) =>
      tierIndex === index ? { ...tier, [field]: value } : tier
    );
    onPricingChange({ ...pricingData, ticketTiers });
  };

  const moveTier = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= pricingData.ticketTiers.length) return;
    const ticketTiers = [...pricingData.ticketTiers];
    [ticketTiers[index], ticketTiers[nextIndex]] = [ticketTiers[nextIndex], ticketTiers[index]];
    onPricingChange({ ...pricingData, ticketTiers });
  };

  return (
    <Card className="border-slate-200 dark:border-slate-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-green-500" />
          Pricing & Payment Options
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <CurrencySelector 
            value={pricingData.currency}
            onChange={(value) => handleChange('currency', value)}
          />
          
          <div className="space-y-2">
            <Label htmlFor="price" className="text-sm font-medium">General admission price</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                {getCurrencySymbol(pricingData.currency || 'USD')}
              </span>
              <Input
                id="price"
                type="number"
                placeholder="Enter 0 for free admission" min="0"
                value={pricingData.price}
                onChange={(e) => handleChange('price', e.target.value)}
                className="h-11 pl-8"
                step="0.01"
              />
            </div>
          </div>
        </div>

        <Label htmlFor="generalQuantity">General admission quantity</Label>
        <Input id="generalQuantity" type="number" min="1" step="1" value={pricingData.generalQuantity}
          onChange={event => handleChange("generalQuantity", event.target.value)} />
        <p className="text-sm text-muted-foreground">For custom ticket types only, leave general admission blank. Each quantity adds to event capacity.</p>
        <p className="text-sm text-muted-foreground">Sale dates use your local time ({Intl.DateTimeFormat().resolvedOptions().timeZone}). Leave them blank to sell from publication until the event starts.</p>
        <div className="grid gap-3 md:grid-cols-2">
          {(["generalSaleStartsAt", "generalSaleEndsAt"] as const).map(field => (
            <div key={field} className="space-y-1">
              <Label htmlFor={field}>General admission {field === "generalSaleStartsAt" ? "opens" : "closes"}</Label>
              <Input id={field} type="datetime-local" value={pricingData[field] ?? ""}
                onChange={e => handleChange(field, e.target.value)} />
            </div>
          ))}
        </div>
        <div className="space-y-3 border-t pt-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Additional ticket types</h3>
              <p className="text-sm text-muted-foreground">Add VIP, VVIP, or other limited ticket options.</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onPricingChange({
                ...pricingData,
                ticketTiers: [
                  ...pricingData.ticketTiers,
                  { id: crypto.randomUUID(), name: "", description: "", price: "", quantity: "" },
                ],
              })}
            >
              <Plus className="mr-1 h-4 w-4" /> Add type
            </Button>
          </div>
          {pricingData.ticketTiers.map((tier, index) => (
            <div key={tier.id} className="rounded-lg border p-4 space-y-3" data-testid="ticket-tier-editor">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor={`tier-name-${tier.id}`}>Name *</Label>
                  <Input id={`tier-name-${tier.id}`} value={tier.name} placeholder="VIP" onChange={(e) => updateTier(index, "name", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`tier-description-${tier.id}`}>Description</Label>
                  <Input id={`tier-description-${tier.id}`} value={tier.description} placeholder="Priority entry and lounge access" onChange={(e) => updateTier(index, "description", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`tier-price-${tier.id}`}>Price *</Label>
                  <Input id={`tier-price-${tier.id}`} type="number" min="0" step="0.01" value={tier.price} onChange={(e) => updateTier(index, "price", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`tier-quantity-${tier.id}`}>Quantity *</Label>
                  <Input id={`tier-quantity-${tier.id}`} type="number" min="1" step="1" value={tier.quantity} onChange={(e) => updateTier(index, "quantity", e.target.value)} />
                </div>
                {(["saleStartsAt", "saleEndsAt"] as const).map(field => (
                  <div key={field} className="space-y-1">
                    <Label htmlFor={field + tier.id}>{field === "saleStartsAt" ? "Sales open" : "Sales close"}</Label>
                    <Input id={field + tier.id} type="datetime-local" value={tier[field] ?? ""}
                      onChange={e => updateTier(index, field, e.target.value)} />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label="Move ticket type up" disabled={index === 0} onClick={() => moveTier(index, -1)}><ArrowUp className="h-4 w-4" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Move ticket type down" disabled={index === pricingData.ticketTiers.length - 1} onClick={() => moveTier(index, 1)}><ArrowDown className="h-4 w-4" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Remove ticket type" onClick={() => onPricingChange({ ...pricingData, ticketTiers: pricingData.ticketTiers.filter((_, tierIndex) => tierIndex !== index) })}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="earlyBirdPrice" className="text-sm font-medium flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Early Bird Price (Optional)
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                {getCurrencySymbol(pricingData.currency || 'USD')}
              </span>
              <Input
                id="earlyBirdPrice"
                type="number"
                placeholder="79.00"
                value={pricingData.earlyBirdPrice}
                onChange={(e) => handleChange('earlyBirdPrice', e.target.value)}
                className="h-11 pl-8"
                step="0.01"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="earlyBirdDeadline" className="text-sm font-medium">Early Bird Deadline</Label>
            <Input
              id="earlyBirdDeadline"
              type="datetime-local"
              value={pricingData.earlyBirdDeadline}
              onChange={(e) => handleChange('earlyBirdDeadline', e.target.value)}
              className="h-11"
            />
          </div>
        </div>

        <Label htmlFor="earlyBirdQuantity">Early-bird quantity</Label>
        <Input id="earlyBirdQuantity" type="number" min="1" step="1" value={pricingData.earlyBirdQuantity}
          onChange={event => handleChange("earlyBirdQuantity", event.target.value)} />
        <p className="text-sm text-muted-foreground">Early-bird tickets are a separate allocation. Unsold tickets expire at the deadline and do not move to general admission.</p>
        <PaymentMethodsSelector />

        <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 p-4 rounded-lg">
          <div className="text-sm">
            <div className="mb-2 flex items-center gap-2 font-medium">
              <DollarSign className="h-4 w-4 text-green-600 dark:text-green-400" />
              Ticket inventory
            </div>
            <div className="space-y-1 text-muted-foreground">
              {pricingData.price && <div>General admission · {pricingData.generalQuantity} × {pricingData.currency} {pricingData.price}</div>}
              {pricingData.earlyBirdPrice && (
                <div>Early bird: {getCurrencySymbol(pricingData.currency || 'USD')}{pricingData.earlyBirdPrice}</div>
              )}
              {pricingData.ticketTiers.map((tier) => (
                <div key={tier.id}>{tier.name || "Unnamed type"}: {getCurrencySymbol(pricingData.currency || 'USD')}{tier.price || "0.00"} · {tier.quantity || "0"} tickets</div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EventPricingStep;
