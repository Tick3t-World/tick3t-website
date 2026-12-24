import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VOUCH_PLAY_STORE_URL } from "@/lib/vouch";

export interface TicketGenerationConfig {
  method: 'batch' | 'realtime' | 'limited';
  batchSize?: number;
  realtimeBuffer?: number;
  limitedQuantity?: number;
  vouchIntegration: {
    enabled: boolean;
    validatorWallets: string[];
    multiSigRequired: boolean;
    biometricAuth: boolean;
    qrCodeValidation: boolean;
    offlineValidation: boolean;
  };
  blockchainSecurity: {
    smartContractValidation: boolean;
    merkleTreeProof: boolean;
    timestampValidation: boolean;
    walletSignatureRequired: boolean;
  };
}

export default function TicketGenerationMethods() {
  return (
    <Card>
      <CardHeader><CardTitle>Ticket issuance and admission</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p>Each ticket type has a fixed quantity. Set those quantities in Pricing &amp; Payments.</p>
        <p>Tick3t issues a ticket after a successful free claim or confirmed checkout.
          The attendee can open the admission code in their Vault.</p>
        <p>Use Vouch to scan admission codes at the venue. Offline scanning requires a downloaded event manifest.</p>
        <a className="inline-block font-medium text-primary underline" href={VOUCH_PLAY_STORE_URL}
          target="_blank" rel="noopener noreferrer">Get Vouch on Google Play</a>
      </CardContent>
    </Card>
  );
}
