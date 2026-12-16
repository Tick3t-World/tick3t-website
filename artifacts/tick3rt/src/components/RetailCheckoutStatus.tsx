import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

type Status = { status: string; fulfillmentStatus: string; amountMinor: number; currency: string; checkoutAvailable?: boolean; redirectUrl?: string };

export default function RetailCheckoutStatus({ paymentId, userId }: { paymentId: string; userId: string }) {
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState(false);
  const path = "/gifts/retail-checkout/" + encodeURIComponent(paymentId);
  const order = useQuery({
    queryKey: ["retail-checkout-status", userId, paymentId],
    queryFn: () => api<Status>(path + "/status"),
    retry: false,
    gcTime: 0,
  });

  async function check() {
    setChecking(true);
    setCheckError(false);
    try {
      if (order.data?.checkoutAvailable && order.data.fulfillmentStatus !== "issued") await api(path + "/check", {});
    } catch {
      setCheckError(true);
    } finally {
      await order.refetch();
      setChecking(false);
    }
  }

  return <section className="space-y-2">
    {order.data?.redirectUrl && <Button asChild><a href={order.data.redirectUrl}>Open Smile&Pay sandbox</a></Button>}
    <Button variant="outline" disabled={order.isFetching || checking} onClick={() => void check()}>Refresh order status</Button>
    {(order.isError || checkError) && <p role="alert">Payment status could not be confirmed.</p>}
    {order.data && <p role="status">{order.data.currency} {(order.data.amountMinor / 100).toFixed(2)} · {order.data.status} · {order.data.fulfillmentStatus.replace(/_/g, " ")}</p>}
  </section>;
}
