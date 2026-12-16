
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, Calendar, MapPin, DollarSign, Palette, Users } from "lucide-react";
import PaymentMethodsSelector from "./pricing/PaymentMethodsSelector";
import type { PricingData } from "./EventPricingStep";
import type { TicketFeaturesConfig } from "./TicketFeatures";

interface EventReviewStepProps {
  eventData: any;
  ticketDesign: any;
  ticketFeatures: TicketFeaturesConfig;
  pricingData: PricingData;
}

const EventReviewStep = ({ 
  eventData, 
  ticketDesign, 
  ticketFeatures,
  pricingData, 
}: EventReviewStepProps) => {
  return (
    <div className="space-y-6">
      <Card className="border-slate-200 dark:border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Review Your Event
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Event Information */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Event Details
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Title:</span>
                <p className="font-medium">{eventData.title}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Category:</span>
                <p className="font-medium capitalize">{eventData.category}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Date:</span>
                <p className="font-medium">{new Date(eventData.date).toLocaleString()}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Location:</span>
                <p className="font-medium">{eventData.location}</p>
              </div>
            </div>
            <div className="mt-3">
              <span className="text-muted-foreground text-sm">Description:</span>
              <p className="text-sm mt-1">{eventData.description}</p>
            </div>
          </div>

          <Separator />

          {/* Pricing Information */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Pricing & Payments
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Currency:</span>
                <p className="font-medium">{pricingData.currency}</p>
              </div>
              {pricingData.price && <p>General admission · {pricingData.generalQuantity} × {pricingData.price}
                {pricingData.generalSaleStartsAt && ' · Opens ' + new Date(pricingData.generalSaleStartsAt).toLocaleString()}
                {pricingData.generalSaleEndsAt && ' · Closes ' + new Date(pricingData.generalSaleEndsAt).toLocaleString()}</p>}
              {pricingData.ticketTiers.map(tier => <p key={tier.id}>{tier.name} · {tier.quantity} × {tier.price}
                {tier.saleStartsAt && ' · Opens ' + new Date(tier.saleStartsAt).toLocaleString()}
                {tier.saleEndsAt && ' · Closes ' + new Date(tier.saleEndsAt).toLocaleString()}</p>)}
              {pricingData.earlyBirdPrice && <p>Early Bird · {pricingData.earlyBirdQuantity} × {pricingData.earlyBirdPrice} until {new Date(pricingData.earlyBirdDeadline).toLocaleString()}</p>}
            </div>
            <div className="mt-3"><PaymentMethodsSelector /></div>
          </div>
          <Separator />

          {ticketFeatures.hasTimelock && (
            <p>Transfers and resale unlock {ticketFeatures.timelockHours} hours after each acquisition.</p>
          )}
          {/* Purchase limits */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Purchase Limit
            </h3>
            <div className="text-sm">
              <span className="text-muted-foreground">Maximum per attendee account:</span>
              <p className="font-medium" data-testid="review-account-ticket-limit">
                {ticketFeatures.hasCapacityLimit
                  ? `${ticketFeatures.capacityLimit} ticket${ticketFeatures.capacityLimit === 1 ? "" : "s"}`
                  : "Unlimited"}
              </p>
            </div>
          </div>

          <Separator />

          {/* Ticket Design */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Ticket Design
            </h3>
            <div className="text-sm">
              <span className="text-muted-foreground">Template:</span>
              <p className="font-medium">{ticketDesign.templateName || ticketDesign.customLayout || 'Standard ticket'}</p>
              {ticketDesign.backgroundImage && (
                <p className="text-muted-foreground text-xs mt-1">Custom background image applied</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  );
};

export default EventReviewStep;
