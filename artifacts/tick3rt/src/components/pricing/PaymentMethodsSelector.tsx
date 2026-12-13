import { useQuery } from "@tanstack/react-query";
import { api } from "@/contexts/AuthContext";
import type { TicketOptions } from "@/lib/eventPricing";
import { Button } from "@/components/ui/button";

export default function PaymentMethodsSelector() {
  const options = useQuery({
    queryKey: ["ticket-options"],
    queryFn: () => api<TicketOptions>("/payments/ticket-options"),
    retry: 1,
  });
  if (options.isPending) return <p role="status">Checking payment availability…</p>;
  if (options.isError) return <p role="alert">Payment options unavailable. <Button type="button" variant="link" onClick={() => void options.refetch()}>Retry</Button></p>;
  return (
    <div className="space-y-1 text-sm" role="status">
      <p className="font-medium">Checkout · {options.data.currencies.join(", ")}</p>
      {options.data.free && <p>Free tickets can be claimed without payment.</p>}
      <p>{options.data.hosted === "smilepay_sandbox"
        ? "Paid tickets use Smile&Pay sandbox checkout. No live payments are processed."
        : "Paid checkout is unavailable. You can save paid events as drafts."}</p>
    </div>
  );
}
