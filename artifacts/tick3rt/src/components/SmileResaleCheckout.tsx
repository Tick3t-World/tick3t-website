import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/contexts/AuthContext";

const path = "/payments/smilepay/resale";

export interface ResaleSelection {
  id: string;
  eventTitle: string;
  resalePrice: number;
  currency: string;
  offerId?: string;
}

interface Checkout {
  paymentId: string;
  listingId: string;
  offerId: string | null;
  eventTitle: string;
  status: "pending" | "completed" | "failed" | "reconciliation_required";
  amount: string;
  currency: string;
  redirectUrl: string | null;
}

export default function SmileResaleCheckout({ userId, selected, onChanged }: {
  userId: string;
  selected?: ResaleSelection;
  onChanged: () => void;
}) {
  const [params] = useSearchParams();
  const returnedId = params.get("resaleCheckout");
  const [last, setLast] = useState<Checkout>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ scope: string; key: string } | undefined>(undefined);
  const active = useQuery({
    queryKey: ["smile-resale-checkouts", userId],
    queryFn: () => api<{ checkouts: Checkout[] }>(path),
    retry: false,
  });
  const returned = useQuery({
    queryKey: ["smile-resale-return", userId, returnedId],
    queryFn: () => api<Checkout>(path + "/" + encodeURIComponent(returnedId!) + "/check", {}),
    enabled: !!returnedId,
    retry: false,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (returned.data) {
      setLast(returned.data);
      void active.refetch();
      onChanged();
    }
  }, [returned.data, active.refetch, onChanged]);

  const checkouts = (active.data?.checkouts ?? []).filter(item => item.paymentId !== last?.paymentId);
  if (last) checkouts.unshift(last);
  const activeSelection = checkouts.some(item => item.listingId === selected?.id && (item.offerId ?? undefined) === selected?.offerId &&
    ["pending", "reconciliation_required", "completed"].includes(item.status));

  async function execute(operation: () => Promise<Checkout>, openHosted = false) {
    setBusy(true);
    setError("");
    try {
      const checkout = await operation();
      setLast(checkout);
      if (checkout.status === "failed") attempt.current = undefined;
      await active.refetch();
      onChanged();
      if (openHosted && checkout.redirectUrl) window.location.assign(checkout.redirectUrl);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Checkout could not be updated.");
      void active.refetch();
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  if (!selected && !checkouts.length && !returnedId && !error) return null;

  return <Card aria-label="Sandbox resale checkout"><CardContent className="space-y-4 p-4">
    <h2 className="font-semibold">Smile&Pay sandbox resale</h2>
    {(returned.isError || error) && <p role="alert" className="text-sm">{error || "Could not verify this payment."}</p>}
    {returnedId && returned.isError && <Button variant="outline" onClick={() => void returned.refetch()}>Retry verification</Button>}
    {selected && !activeSelection && <div className="space-y-2">
      <p className="text-sm">{selected.eventTitle} · {selected.currency} {selected.resalePrice.toFixed(2)}</p>
      <Button disabled={busy} onClick={() => {
        const scope = selected.offerId ?? selected.id;
        if (attempt.current?.scope !== scope) attempt.current = { scope, key: crypto.randomUUID() };
        void execute(() => api<Checkout>(path, {
          listingId: selected.id, offerId: selected.offerId, priceMinor: Math.round(selected.resalePrice * 100), checkoutKey: attempt.current!.key,
        }), true);
      }}>Pay in sandbox</Button>
    </div>}
    {checkouts.map(checkout => <div key={checkout.paymentId} className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">{checkout.eventTitle} · {checkout.currency} {checkout.amount}</p>
      {checkout.status === "completed" && <Button asChild variant="link"><Link to="/vault">View ticket in Vault</Link></Button>}
      {checkout.status === "failed" && <p className="text-sm">Payment failed or was cancelled.</p>}
      {checkout.status === "reconciliation_required" && <p className="text-sm">Payment verified. Ticket transfer requires review.</p>}
      {checkout.status === "pending" && <div className="flex flex-wrap gap-2">
        {checkout.redirectUrl && <Button asChild variant="outline"><a href={checkout.redirectUrl}>Open Smile&Pay</a></Button>}
        <Button variant="outline" disabled={busy} onClick={() => void execute(() => api(
          path + "/" + encodeURIComponent(checkout.paymentId) + "/check", {},
        ))}>Check payment</Button>
      </div>}
    </div>)}
  </CardContent></Card>;
}
