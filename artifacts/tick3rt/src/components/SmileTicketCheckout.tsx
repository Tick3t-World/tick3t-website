import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { api, useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

interface Checkout {
  paymentId: string;
  status: "pending" | "completed" | "failed";
  redirectUrl: string | null;
}

const path = "/payments/smilepay";

export default function SmileTicketCheckout(props: {
  eventId: string; tierId: string; quantity: number; canBuy: boolean; paidTier: boolean;
}) {
  const { user } = useAuth();
  const availability = useQuery({
    queryKey: ["smilepay-availability"],
    queryFn: () => api<{ sandbox: boolean }>(path + "/availability"),
    staleTime: 60_000,
  });

  if (!availability.data?.sandbox) {
    return props.paidTier ? <p className="text-sm text-muted-foreground">Paid checkout is currently unavailable.</p> : null;
  }
  if (!user) {
    return props.paidTier && props.canBuy ? <Button asChild className="w-full"><Link to="/auth">Sign in for sandbox checkout</Link></Button> : null;
  }

  return <AccountCheckout key={user.id + ":" + props.eventId} {...props} userId={user.id} />;
}

function AccountCheckout({ eventId, tierId, quantity, canBuy, paidTier, userId }: {
  eventId: string; tierId: string; quantity: number; canBuy: boolean; paidTier: boolean; userId: string;
}) {
  const [params] = useSearchParams();
  const returnedId = params.get("checkout");
  const [status, setStatus] = useState<Checkout>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const checkoutKey = useRef<{ input: string; key: string } | null>(null);
  const pending = useQuery({
    queryKey: ["smilepay-pending", userId, eventId, returnedId],
    queryFn: async () => {
      if (returnedId) return api<Checkout>(path + "/tickets/" + encodeURIComponent(returnedId) + "/check", {});
      const data = await api<{ checkout: Checkout | null }>(path + "/tickets/event/" + encodeURIComponent(eventId));
      return data.checkout;
    },
    retry: false,
  });
  const checkout = status ?? pending.data;

  async function run(action: () => Promise<Checkout>, showPayment: boolean) {
    setBusy(true);
    setError("");
    try {
      const next = await action();
      setStatus(next);
      if (next.status === "failed") checkoutKey.current = null;
      if (showPayment && next.redirectUrl) window.location.assign(next.redirectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout could not be loaded.");
      await pending.refetch();
    } finally {
      setBusy(false);
    }
  }

  function start() {
    const input = tierId + ":" + quantity;
    if (checkoutKey.current?.input !== input) checkoutKey.current = { input, key: crypto.randomUUID() };
    void run(() => api(path + "/tickets", { eventId, ticketTierId: tierId, quantity, checkoutKey: checkoutKey.current!.key }), true);
  }

  if (!paidTier && !checkout) return null;

  return <div className="space-y-2 rounded-lg border p-3">
    <p className="text-sm font-medium">Smile&Pay sandbox checkout</p>
    {error && <p role="alert" className="text-sm">{error}</p>}
    {pending.isPending && !checkout && <p className="text-sm">Checking existing checkout…</p>}
    {pending.isError && !checkout && <Button variant="outline" disabled={busy} onClick={() => void pending.refetch()}>Retry status check</Button>}
    {checkout?.status === "pending" && <>
      <p className="text-sm">Waiting for Smile&Pay to confirm the payment.</p>
      {checkout.redirectUrl && <Button asChild variant="outline"><a href={checkout.redirectUrl}>Open Smile&Pay</a></Button>}
      <Button variant="outline" disabled={busy} onClick={() => void run(() => api(path + "/tickets/" + encodeURIComponent(checkout.paymentId) + "/check", {}), false)}>Check payment</Button>
    </>}
    {checkout?.status === "completed" && <Button asChild><Link to="/vault">See issued tickets in Vault</Link></Button>}
    {checkout?.status === "failed" && <p className="text-sm">Payment failed or was cancelled.</p>}
    {paidTier && canBuy && (!checkout || checkout.status === "failed") && !pending.isPending && !pending.isError && (
      <Button className="w-full" disabled={busy} onClick={start}>{busy ? "Preparing checkout…" : "Pay in the sandbox"}</Button>
    )}
  </div>;
}
