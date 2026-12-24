import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

import { Badge } from "@/components/ui/badge";
import { Clock, Users } from "lucide-react";
import Tick3tMark from "./Tick3tMark";

export interface TicketFeaturesConfig {
  hasQrCode: boolean;
  hasTransferProtection: boolean;
  hasTimelock: boolean;
  timelockHours: number;
  hasLocationVerification: boolean;
  hasCapacityLimit: boolean;
  capacityLimit: number;
  hasRoyalties: boolean;
  royaltyPercentage: number;
  hasBonusRewards: boolean;
  hasEarlyAccess: boolean;
  earlyAccessHours: number;
}

interface TicketFeaturesProps {
  features: TicketFeaturesConfig;
  onFeaturesChange: (features: TicketFeaturesConfig) => void;
}

const TicketFeatures = ({ features, onFeaturesChange }: TicketFeaturesProps) => {
  const updateFeature = (key: keyof TicketFeaturesConfig, value: any) => {
    onFeaturesChange({ ...features, [key]: value });
  };

  return (
    <Card className="border-slate-200 dark:border-slate-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Tick3tMark className="h-5 w-5" />
          Ticket Features & Security
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Time Lock */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-500" />
                <Label htmlFor="timelock">Transfer Time Lock</Label>
              </div>
              <Switch
                id="timelock"
                checked={features.hasTimelock}
                onCheckedChange={(checked) => updateFeature('hasTimelock', checked)}
              />
            </div>
            {features.hasTimelock && (
              <div className="space-y-2">
                <Input
                  type="number"
                  min="1" step="1" placeholder="Hours"
                  value={features.timelockHours}
                  onChange={(e) => updateFeature('timelockHours', Number(e.target.value))}
                  className="h-8"
                />
                <Badge variant="secondary" className="bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {features.timelockHours}h cooldown before transfers
                  </span>
                </Badge>
              </div>
            )}
          </div>

          {/* Per-account purchase limit */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-500" />
                <Label htmlFor="capacity-limit">Tickets per account</Label>
              </div>
              <Switch
                id="capacity-limit"
                aria-label="Limit tickets per account"
                checked={features.hasCapacityLimit}
                onCheckedChange={(checked) => updateFeature('hasCapacityLimit', checked)}
              />
            </div>
            {features.hasCapacityLimit && (
              <div className="space-y-2">
                <Input
                  id="account-ticket-limit"
                  type="number"
                  min="1"
                  step="1"
                  aria-label="Maximum tickets per account"
                  placeholder="Maximum tickets per account"
                  value={features.capacityLimit}
                  onChange={(e) => {
                    const value = Number.parseInt(e.target.value, 10);
                    updateFeature('capacityLimit', Number.isInteger(value) && value > 0 ? value : 1);
                  }}
                  className="h-8"
                />
                <p className="text-xs text-muted-foreground">
                  Applies across all purchases made by the same Tick3t account for this event.
                </p>
                <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    Max {features.capacityLimit} ticket{features.capacityLimit === 1 ? "" : "s"} per account
                  </span>
                </Badge>
              </div>
            )}
          </div>

        </div>
        <p className="text-sm text-muted-foreground">
          Tick3t checks ownership and signs each admission code. Transfer cooldowns apply to gifts and resale listings
          after each acquisition and cannot be changed after publication.
        </p>
      </CardContent>
    </Card>
  );
};

export default TicketFeatures;
