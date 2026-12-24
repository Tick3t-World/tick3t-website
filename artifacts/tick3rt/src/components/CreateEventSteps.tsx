
import TicketLivePreview from "./TicketLivePreview";
import { captureTicketArtwork } from "@/lib/ticketArtwork";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, ArrowRight, ArrowLeft, RotateCcw, X, HistoryIcon } from "lucide-react";
import EventBasicInfo from "./EventBasicInfo";
import TicketDesignStep from "./TicketDesignStep";
import TicketGenerationMethods, { TicketGenerationConfig } from "./TicketGenerationMethods";
import TicketFeatures, { TicketFeaturesConfig } from "./TicketFeatures";
import EventPricingStep, { type PricingData } from "./EventPricingStep";
import EventReviewStep from "./EventReviewStep";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import type { PublishableEventData } from "@/lib/publishedEvents";

export interface EventData {
  title: string;
  date: string;
  location: string;
  description: string;
  price: string;
  totalTickets: string;
  category: string;
}

interface CreateEventStepsProps {
  onComplete: (eventData: PublishableEventData) => Promise<boolean>;
}

interface EventDraft {
  currentStep: number;
  eventData: EventData;
  ticketDesign: Record<string, unknown>;
  generationConfig: TicketGenerationConfig;
  ticketFeatures: TicketFeaturesConfig;
  pricingData: PricingData;
}

const DEFAULT_EVENT_DATA: EventData = {
  title: "",
  date: "",
  location: "",
  description: "",
  price: "",
  totalTickets: "",
  category: ""
};

const DEFAULT_GENERATION_CONFIG: TicketGenerationConfig = {
  method: 'realtime',
  vouchIntegration: {
    enabled: true,
    validatorWallets: [],
    multiSigRequired: false,
    biometricAuth: false,
    qrCodeValidation: true,
    offlineValidation: false
  },
  blockchainSecurity: {
    smartContractValidation: false,
    merkleTreeProof: false,
    timestampValidation: true,
    walletSignatureRequired: false
  }
};

const DEFAULT_TICKET_FEATURES: TicketFeaturesConfig = {
  hasQrCode: true,
  hasTransferProtection: true,
  hasTimelock: false,
  timelockHours: 24,
  hasLocationVerification: false,
  hasCapacityLimit: false,
  capacityLimit: 1,
  hasRoyalties: false,
  royaltyPercentage: 2.5,
  hasBonusRewards: false,
  hasEarlyAccess: false,
  earlyAccessHours: 2
};

const DEFAULT_PRICING_DATA: PricingData = {
  currency: 'USD',
  price: '',
  earlyBirdPrice: '',
  earlyBirdDeadline: '',
  generalQuantity: '',
  earlyBirdQuantity: '',
  ticketTiers: [],
};

export function useOrganizerDraft() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["organizer-event-draft", user?.id],
    queryFn: () => api<{ draft: EventDraft | null }>("/organizers/me/event-draft"),
    enabled: !!user?.isOrganizer,
    staleTime: 0,
  });
}

function CreateEventSteps(props: CreateEventStepsProps) {
  const { user } = useAuth();
  const draft = useOrganizerDraft();
  if (draft.isPending) return <p>Loading event draft…</p>;
  if (draft.isError) return <p role="alert">Could not load the event draft. <Button variant="link" onClick={() => void draft.refetch()}>Retry</Button></p>;
  return <EventWizard {...props} key={user?.id} initialDraft={draft.data.draft} />;
}

const EventWizard = ({ onComplete, initialDraft }: CreateEventStepsProps & { initialDraft: EventDraft | null }) => {
  const { toast } = useToast();
  const [submitting, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const saving = submitting || uploading;
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialDraft));
  const [currentStep, setCurrentStep] = useState<number>(() => initialDraft?.currentStep ?? 1);

  const [eventData, setEventData] = useState<EventData>(() => initialDraft?.eventData ?? DEFAULT_EVENT_DATA);

  const [ticketDesign, setTicketDesign] = useState<any>(() => initialDraft?.ticketDesign ?? {});

  const [generationConfig, setGenerationConfig] = useState<TicketGenerationConfig>(
    () => initialDraft?.generationConfig ?? DEFAULT_GENERATION_CONFIG,
  );

  const [ticketFeatures, setTicketFeatures] = useState<TicketFeaturesConfig>(
    () => initialDraft?.ticketFeatures ?? DEFAULT_TICKET_FEATURES,
  );

  const [pricingData, setPricingData] = useState<PricingData>(() => ({
    ...DEFAULT_PRICING_DATA,
    ...Object.fromEntries(Object.entries(initialDraft?.pricingData ?? {}).filter(([key]) => key !== "acceptedPayments")),
    generalQuantity: initialDraft?.pricingData?.generalQuantity ?? (initialDraft?.eventData.totalTickets || (initialDraft?.generationConfig?.limitedQuantity ? String(initialDraft.generationConfig.limitedQuantity) : '')),
    ticketTiers: initialDraft?.pricingData?.ticketTiers ?? [],
  }));

  const [showRestoredBanner, setShowRestoredBanner] = useState(Boolean(initialDraft));
  const currentDraft = { currentStep, eventData, ticketDesign, generationConfig, ticketFeatures, pricingData };
  const changed = JSON.stringify(currentDraft) !== savedSnapshot && (currentStep > 1 || !!eventData.title || !!eventData.description);

  useEffect(() => {
    if (!changed) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [changed]);

  async function saveDraft(step = currentStep) {
    const draft = { ...currentDraft, currentStep: step };
    setSaving(true);
    try {
      await api("/organizers/me/event-draft", draft, "PUT");
      setSavedSnapshot(JSON.stringify(draft));
      setCurrentStep(step);
      return true;
    } catch (error) {
      toast({ title: "Could not save the event draft", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
      return false;
    } finally {
      setSaving(false);
    }
  }

  const handleStartOver = async () => {
    setSaving(true);
    try {
      await api("/organizers/me/event-draft", undefined, "DELETE");
      setCurrentStep(1);
      setEventData(DEFAULT_EVENT_DATA);
      setTicketDesign({});
      setGenerationConfig(DEFAULT_GENERATION_CONFIG);
      setTicketFeatures(DEFAULT_TICKET_FEATURES);
      setPricingData(DEFAULT_PRICING_DATA);
      setShowRestoredBanner(false);
    } catch {
      toast({ title: "Could not clear the event draft", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const steps = [
    { id: 1, title: "Event Details", description: "Basic event information" },
    { id: 2, title: "Ticket Design", description: "Create stunning ticket designs" },
    { id: 3, title: "Ticket Issuance", description: "How admission works" },
    { id: 4, title: "Ticket Limits", description: "Set purchase and transfer rules" },
    { id: 5, title: "Pricing & Payments", description: "Set pricing and payment options" },
    { id: 6, title: "Review & Publish", description: "Final review and launch" }
  ];

  const nextStep = () => { if (currentStep < steps.length) void saveDraft(currentStep + 1); };
  const prevStep = () => { if (currentStep > 1) void saveDraft(currentStep - 1); };

  const artworkRef = useRef<HTMLDivElement>(null);
  const handleComplete = async () => {
    const finalEventData = {
      ...eventData,
      ...pricingData,
      ticketDesign,
      generationConfig,
      ticketFeatures,
    };
    setSaving(true);
    try {
      if (!eventData.title.trim() || !eventData.location.trim() || !Number.isFinite(Date.parse(eventData.date))) {
        throw new Error("Enter the event title, location and date in Event Details.");
      }
      if (ticketDesign.layers?.some((layer: { type: string; content: string }) =>
        layer.type === "text" && layer.content?.trim() === "New Text")) {
        throw new Error("Edit or remove the default text layer in Ticket Design.");
      }
      const ticketArtwork = artworkRef.current ? await captureTicketArtwork(artworkRef.current) : undefined;
      await onComplete({ ...finalEventData, ticketArtwork });
    } catch (error) {
      toast({ title: "Could not publish event", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally { setSaving(false); }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <EventBasicInfo 
            eventData={eventData}
            onEventDataChange={setEventData}
          />
        );
      case 2:
        return (
          <TicketDesignStep 
            eventData={eventData}
            design={ticketDesign}
            uploading={uploading}
            setUploading={setUploading}
            onDesignChange={setTicketDesign}
          />
        );
      case 3:
        return (
          <TicketGenerationMethods />
        );
      case 4:
        return (
          <TicketFeatures
            features={ticketFeatures}
            onFeaturesChange={setTicketFeatures}
          />
        );
      case 5:
        return (
          <EventPricingStep 
            pricingData={pricingData}
            onPricingChange={setPricingData}
          />
        );
      case 6:
        return (
          <>
          {(ticketDesign.templateId || ticketDesign.customLayout || ticketDesign.layers?.length) && (
            <div ref={artworkRef} className="mx-auto mb-6 max-w-lg">
              <h3 className="font-semibold mb-2">Ticket artwork</h3>
              <TicketLivePreview design={{ ...ticketDesign, animationEffect: "none" }}
                eventTitle={eventData.title} eventDate={eventData.date} eventLocation={eventData.location}
                className="pointer-events-none" />
              <p className="text-sm text-muted-foreground">Buyers see this static design separately from their admission QR code.</p>
            </div>
          )}
          <EventReviewStep
            eventData={eventData}
            ticketDesign={ticketDesign}
            ticketFeatures={ticketFeatures}
            pricingData={pricingData}
          />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4 sm:space-y-8 px-2 sm:px-0">
      {/* Draft-restored banner */}
      {showRestoredBanner && (
        <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300">
          <HistoryIcon className="h-4 w-4 shrink-0" />
          <p className="flex-1 text-sm">
            <span className="font-medium">Draft restored.</span> We saved your progress from your last session — pick up right where you left off.
          </p>
          <button
            onClick={() => setShowRestoredBanner(false)}
            aria-label="Dismiss"
            className="shrink-0 rounded p-0.5 hover:bg-blue-100 dark:hover:bg-blue-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Progress Steps - Mobile Responsive */}
      <Card className="border-slate-200 dark:border-slate-700">
        <CardContent className="p-3 sm:p-6">
          {/* Mobile Progress - Simplified */}
          <div className="block sm:hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Step {currentStep} of {steps.length}</span>
              <span className="text-xs text-muted-foreground">{Math.round((currentStep / steps.length) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-3">
              <div 
                className="bg-blue-500 h-2 rounded-full transition-all duration-300" 
                style={{ width: `${(currentStep / steps.length) * 100}%` }}
              />
            </div>
            <div className="text-center">
              <h3 className="font-medium text-sm">{steps[currentStep - 1].title}</h3>
              <p className="text-xs text-muted-foreground">{steps[currentStep - 1].description}</p>
            </div>
          </div>

          {/* Desktop Progress - Full */}
          <div className="hidden sm:flex w-full min-w-0 items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex min-w-0 flex-1 items-center">
                <div className="flex min-w-0 flex-1 items-center">
                  <div className={`flex shrink-0 items-center justify-center w-8 h-8 lg:w-10 lg:h-10 rounded-full border-2 transition-all duration-300 ${
                    currentStep > step.id 
                      ? 'bg-green-500 border-green-500 text-white' 
                      : currentStep === step.id
                      ? 'bg-blue-500 border-blue-500 text-white'
                      : 'border-gray-300 dark:border-gray-600 text-gray-400'
                  }`}>
                    {currentStep > step.id ? (
                      <CheckCircle className="h-4 w-4 lg:h-5 lg:w-5" />
                    ) : (
                      <span className="text-xs lg:text-sm font-medium">{step.id}</span>
                    )}
                  </div>
                  <div className="ml-2 lg:ml-3 min-w-0 text-left">
                    <p className={`text-xs lg:text-sm font-medium ${
                      currentStep >= step.id ? 'text-foreground' : 'text-muted-foreground'
                    } truncate`}>
                      {step.title}
                    </p>
                    <p className="hidden truncate text-xs text-muted-foreground lg:block">{step.description}</p>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <ArrowRight className="mx-2 h-3 w-3 shrink-0 text-gray-400 lg:mx-4 lg:h-4 lg:w-4" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Step Content */}
      <div className="min-h-96">
        {renderStepContent()}
      </div>

      {/* Navigation */}
      <div className="flex justify-between items-center px-2 sm:px-0">
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            onClick={prevStep}
            disabled={saving || currentStep === 1}
            className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm"
            size="sm"
          >
            <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Previous</span>
            <span className="sm:hidden">Prev</span>
          </Button>

          <Button variant="outline" size="sm" disabled={saving} onClick={() => void saveDraft().then(ok => {
            if (ok) toast({ title: "Event draft saved" });
          })}>Save draft</Button>

          <Button
            variant="ghost"
            disabled={saving} onClick={() => void handleStartOver()}
            className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-muted-foreground hover:text-destructive"
            size="sm"
            aria-label="Start over"
          >
            <RotateCcw className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Start over</span>
          </Button>
        </div>
        
        {currentStep < steps.length ? (
          <Button 
            onClick={nextStep} disabled={saving}
            className="flex items-center gap-1 sm:gap-2 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-xs sm:text-sm"
            size="sm"
          >
            <span className="hidden sm:inline">Next</span>
            <span className="sm:hidden">Next</span>
            <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
        ) : (
          <Button 
            onClick={handleComplete} disabled={saving}
            className="flex items-center gap-1 sm:gap-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-xs sm:text-sm"
            size="sm"
          >
            <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Publish Event</span>
            <span className="sm:hidden">Publish</span>
          </Button>
        )}
      </div>
    </div>
  );
};

export default CreateEventSteps;
