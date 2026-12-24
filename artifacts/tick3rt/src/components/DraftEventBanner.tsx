import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { HistoryIcon, ArrowRight, X } from "lucide-react";
import { useOrganizerDraft } from "./CreateEventSteps";

export default function DraftEventBanner() {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(false);
  const { data } = useOrganizerDraft();
  const draft = data?.draft;
  if (!draft || dismissed) return null;
  const draftTitle = draft.eventData.title;
  const handleDismiss = () => setDismissed(true);

  const handleContinue = () => {
    navigate("/create-event");
  };

  return (
    <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 dark:border-blue-800 shadow-sm">
      <CardContent className="flex items-center gap-3 py-4 px-5">
        <div className="flex-shrink-0 w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
          <HistoryIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">
            Continue your draft event
          </p>
          <p className="text-xs text-blue-700 dark:text-blue-300 truncate">
            {draftTitle
              ? `"${draftTitle}" — your progress is saved`
              : "Your event draft is saved to your Tick3t account"}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            size="sm"
            onClick={handleContinue}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 px-3"
          >
            Continue
            <ArrowRight className="h-3 w-3 ml-1" />
          </Button>
          <button
            onClick={handleDismiss}
            aria-label="Dismiss banner"
            className="text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-200 transition-colors p-1 rounded"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
