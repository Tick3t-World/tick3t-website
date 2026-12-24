import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearCheckoutKey, durableCheckoutKey, existingCheckoutKey } from "@/components/retailCheckoutKey";

type Selection = { eventId: string; ticketTierId: string; quantity: number; onRedeemed: () => void };
type Quote = { currency: string; subtotalMinor: number; discountMinor: number; giftAppliedMinor: number; remainingDueMinor: number; checkoutAvailable: boolean };
type Receipt = { paymentId: string; tickets: string[] };
type HostedReceipt = Receipt & { status: "pending" | "completed" | "failed"; redirectUrl: string | null };
const ticketsPath = "/payments/smilepay/tickets";
type Wallet = { received: { id: string; design: string; currency: string; scope?: string; balanceMinor: number; revokedAt?: string; expiresAt?: string }[] };

export default function GiftCheckoutPreview(props: Selection) {
  const { user } = useAuth();
  return user && <Checkout key={user.id} userId={user.id} {...props} />;
}

function Checkout({ eventId, ticketTierId, quantity, onRedeemed, userId }: Selection & { userId: string }) {
  const queries = useQueryClient();
  const scope = "ticket-gift:" + eventId;
  const partialScope = "partial-" + scope;
  const [open, setOpen] = useState(false);
  const [giftId, setGiftId] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ key: string; quote: Quote }>();
  const [receipt, setReceipt] = useState<Receipt>();
  const [hosted, setHosted] = useState<HostedReceipt>();
  const lock = useRef(false);

  const input = { eventId, ticketTierId, quantity, giftId: giftId || undefined, voucherCode: voucherCode.trim() || undefined };
  const key = JSON.stringify(input);
  const quote = result?.key === key ? result.quote : undefined;
  const wallet = useQuery({
    queryKey: ["checkout-gifts", userId], queryFn: () => api<Wallet>("/gifts/wallet"), enabled: open, retry: false,
  });
  const saved = useQuery({
    queryKey: ["covered-checkout-key", userId, scope], queryFn: () => existingCheckoutKey(userId, scope), enabled: open,
  });

  const savedPartial = useQuery({
    queryKey: ["partial-checkout-key", userId, partialScope],
    queryFn: () => existingCheckoutKey(userId, partialScope), enabled: open,
  });

  async function run(operation: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await operation();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Checkout could not be confirmed.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function finish(completed: Receipt, completedScope = scope) {
    setReceipt(completed);
    setResult(undefined);
    await clearCheckoutKey(userId, completedScope).catch(() => {});
    void saved.refetch();
    void wallet.refetch();
    void queries.invalidateQueries({ queryKey: ["gift-wallet", userId] });
    onRedeemed();
  }

  function preview() {
    setResult(undefined);
    void run(async () => {
      const quote = await api<Quote>("/gifts/checkout/preview", input);
      setResult({ key, quote });
    });
  }

  const checkHosted = (id: string) => api<HostedReceipt>(ticketsPath + "/" + encodeURIComponent(id) + "/check", {});

  async function showHosted(order: HostedReceipt, openPayment = false) {
    setHosted(order);
    void queries.invalidateQueries({ queryKey: ["smilepay-pending", userId, eventId] });
    if (openPayment && order.redirectUrl) {
      window.location.assign(order.redirectUrl);
      return;
    }
    if (order.status === "completed") await finish(order, partialScope);
    if (order.status === "failed") {
      await clearCheckoutKey(userId, partialScope).catch(() => {});
      setResult(undefined);
      void wallet.refetch();
      void queries.invalidateQueries({ queryKey: ["gift-wallet", userId] });
    }
    void savedPartial.refetch();
  }

  function recoverPartial() {
    void run(async () => {
      const requestKey = await existingCheckoutKey(userId, partialScope);
      if (!requestKey) return;
      const path = ticketsPath + "/event/" + encodeURIComponent(eventId) + "/attempt/" + encodeURIComponent(requestKey);
      const { checkout } = await api<{ checkout: HostedReceipt | null }>(path);
      if (!checkout) throw new Error("No payment attempt was found. Review your quote before retrying.");
      setHosted(checkout);
      await showHosted(checkout.status === "pending" ? await checkHosted(checkout.paymentId) : checkout);
    });
  }

  function redeem() {
    if (!quote?.checkoutAvailable || hosted?.status === "pending") return;
    const { subtotalMinor, discountMinor, giftAppliedMinor } = quote;
    void run(async () => {
      if (quote.remainingDueMinor > 0) {
        const checkoutKey = await durableCheckoutKey(userId, partialScope);
        const { giftId, voucherCode, ...selection } = input;
        try {
          await showHosted(await api<HostedReceipt>(ticketsPath, {
            ...selection, checkoutKey,
            adjustments: { giftId, voucherCode, expected: { subtotalMinor, discountMinor, giftAppliedMinor } },
          }), true);
        } finally {
          void savedPartial.refetch();
        }
        return;
      }
      const requestKey = await durableCheckoutKey(userId, scope);
      try {
        await finish(await api<Receipt>("/gifts/checkout/redeem", {
          ...input, requestKey, expected: { subtotalMinor, discountMinor, giftAppliedMinor },
        }));
      } finally {
        void saved.refetch();
      }
    });
  }

  function recover() {
    void run(async () => {
      const requestKey = await existingCheckoutKey(userId, scope);
      if (!requestKey) return;
      const { checkout } = await api<{ checkout: Receipt | null }>("/gifts/checkout/" + encodeURIComponent(requestKey) + "/status");
      if (!checkout) throw new Error("No completed redemption was found. Review your quote before retrying.");
      await finish(checkout);
    });
  }

  return <section className="rounded-xl border p-3 space-y-3">
    <Button variant="outline" className="w-full" aria-expanded={open} onClick={() => setOpen(!open)}>Gift cards &amp; vouchers</Button>
    {open && <>
      <Label htmlFor="checkout-gift">Gift card</Label>
      <select id="checkout-gift" disabled={busy} className="w-full rounded-md border bg-background p-2" value={giftId} onChange={e => setGiftId(e.target.value)}>
        <option value="">No gift card</option>
        {wallet.data?.received.filter(g => g.scope !== "multi_store" && g.balanceMinor > 0 && !g.revokedAt &&
          (!g.expiresAt || new Date(g.expiresAt) > new Date())).map(g =>
          <option key={g.id} value={g.id}>{g.design} · {g.currency} {(g.balanceMinor / 100).toFixed(2)}</option>)}
      </select>
      {wallet.isPending && <p>Loading gift cards…</p>}
      {wallet.isError && <Button variant="outline" onClick={() => void wallet.refetch()}>Retry wallet</Button>}
      <Label htmlFor="checkout-voucher">Promotional voucher</Label>
      <Input id="checkout-voucher" disabled={busy} value={voucherCode} onChange={e => setVoucherCode(e.target.value)} maxLength={128} autoComplete="off"/>
      <Button disabled={busy || (!giftId && voucherCode.trim().length < 4)} onClick={preview}>Review savings</Button>
      {quote && <div className="space-y-2" aria-live="polite">
        <dl className="space-y-2">{[["Subtotal", quote.subtotalMinor], ["Voucher discount", quote.discountMinor], ["Gift card applied", quote.giftAppliedMinor], ["Remaining payable", quote.remainingDueMinor]].map(([label, value]) =>
          <div key={label} className="flex justify-between gap-2"><dt>{label}</dt><dd>{quote.currency} {(Number(value) / 100).toFixed(2)}</dd></div>)}</dl>
        {quote.checkoutAvailable
          ? <Button disabled={busy || hosted?.status === "pending"} onClick={redeem}>
            {quote.remainingDueMinor > 0 ? "Pay remaining balance in sandbox" : "Redeem and get tickets in sandbox"}
          </Button>
          : <p className="text-sm text-muted-foreground">Redemption is currently unavailable.</p>}
      </div>}
      {hosted?.status === "pending" && <>
        <p role="status">Waiting for payment confirmation. Your tickets and savings are reserved.</p>
        {hosted.redirectUrl && <Button variant="outline" asChild><a href={hosted.redirectUrl}>Open Smile&Pay</a></Button>}
        <Button variant="outline" disabled={busy} onClick={() => void run(async () => showHosted(await checkHosted(hosted.paymentId)))}>Check payment</Button>
      </>}
      {hosted?.status === "failed" && <p role="status">Payment ended. Reserved savings were released.</p>}
      {savedPartial.data && hosted?.status !== "pending" && <Button variant="outline" disabled={busy} onClick={recoverPartial}>Check previous balance payment</Button>}
      {saved.data && <Button variant="outline" disabled={busy} onClick={recover}>Check previous redemption</Button>}
      {busy && <p role="status">Updating checkout…</p>}
      {error && <p role="alert">{error}</p>}
      {receipt && <p role="status">Tickets issued. <Link className="underline" to="/vault">View in Vault</Link></p>}
    </>}
  </section>;
}
