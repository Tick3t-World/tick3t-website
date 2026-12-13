import { listingDeadline, useListingClock } from "@/hooks/useListingClock";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SmileResaleCheckout, { type ResaleSelection } from "@/components/SmileResaleCheckout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type Listing = {
  expiresAt?: string | null; eventStartsAt?: string | null; createdAt?: string;
  id: string; eventId: string; eventTitle: string; eventDate: string; eventTime: string;
  eventLocation: string; eventCity: string | null; eventCategory: string; eventImage: string | null;
  tierName: string | null; resalePrice: number; seller: string | null; sellerId: string;
  sellerVerified: boolean; currency: string; sandboxResaleEligible?: boolean;
};

type Offer = {
  id: string; listingId: string; eventTitle: string; amount: string; currency: string; note: string | null;
  direction: "sent" | "received"; status: string;
  canAccept: boolean; canReject: boolean; canRelease: boolean; canPay: boolean;
};

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);

async function getListings() {
  const listings: Listing[] = [];
  for (let page = 1; ; page++) {
    const result = await api<{ listings: Listing[]; pagination: { totalPages: number } }>(`/marketplace?limit=100&page=${page}`);
    listings.push(...result.listings);
    if (page >= result.pagination.totalPages) return listings;
  }
}

export default function Marketplace() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [params] = useSearchParams();
  const event = params.get("event");
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [layout, setLayout] = useState("grid");
  const [buyTarget, setBuyTarget] = useState<ResaleSelection>();
  const [responding, setResponding] = useState(false);
  const [offer, setOffer] = useState<Listing>();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["ticket-marketplace"], queryFn: getListings, refetchInterval: 30_000, refetchOnWindowFocus: "always" });
  const { data: availability } = useQuery({
    queryKey: ["smilepay-availability"], queryFn: () => api<{ sandbox: boolean }>("/payments/smilepay/availability"),
    staleTime: 60000,
  });
  const { data: offerData, isError: offersError, refetch: refetchOffers } = useQuery({
    queryKey: ["marketplace-offers", user?.id],
    queryFn: () => api<{ offers: Offer[] }>("/marketplace/offers/mine"),
    enabled: !!user,
    refetchInterval: 30_000,
  });
  const refreshMarketplace = useCallback(() => {
    void refetch();
    void refetchOffers();
  }, [refetch, refetchOffers]);
  useEffect(() => {
    setBuyTarget(undefined);
    setOffer(undefined);
  }, [user?.id]);
  const sandboxPanel = useRef<HTMLDivElement>(null);

  function selectForPurchase(row: ResaleSelection) {
    setBuyTarget(row);
    sandboxPanel.current?.scrollIntoView({ block: "start" });
  }

  const now = useListingClock(data ?? []);
  const rows = useMemo(() => (data ?? []).filter(row =>
    listingDeadline(row) > now && (!event || row.eventId === event)), [data, event, now]);
  useEffect(() => {
    if (offer && !busy && !rows.some(row => row.id === offer.id && row.createdAt === offer.createdAt)) {
      setOffer(undefined);
      toast({ title: "This listing is no longer available." });
    }
    if (buyTarget && !buyTarget.offerId && !rows.some(row =>
      row.id === buyTarget.id && row.resalePrice === buyTarget.resalePrice)) setBuyTarget(undefined);
  }, [rows, offer, busy, buyTarget, toast]);
  const categories = [...new Set(rows.map(row => row.eventCategory).filter(Boolean))];
  const locations = [...new Set(rows.map(row => row.eventCity || row.eventLocation).filter(Boolean))];
  const filtered = rows.filter(row =>
    [row.eventTitle, row.eventLocation, row.seller].some(value => value?.toLowerCase().includes(search.trim().toLowerCase())) &&
    (!category || row.eventCategory === category) &&
    (!location || (row.eventCity || row.eventLocation) === location),
  );

  async function submitOffer(event: React.FormEvent) {
    event.preventDefault();
    if (!offer) return;
    setBusy(true);
    try {
      await api(`/marketplace/${encodeURIComponent(offer.id)}/offer`, { offerAmount: Number(amount), note: note.trim() || undefined });
      toast({ title: "Offer sent" });
      setOffer(undefined);
      void refetchOffers();
    } catch (error) {
      toast({ title: "Could not send offer", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  async function respond(row: Offer, action: "accept" | "reject" | "release") {
    setResponding(true);
    try {
      const id = encodeURIComponent(row.id);
      if (action === "reject") {
        await api(`/marketplace/${encodeURIComponent(row.listingId)}/offers/${id}`, { action }, "PATCH");
      } else {
        await api(`/payments/smilepay/offers/${id}/${action}`, {});
      }
    } catch (error) {
      toast({ title: "Could not update offer", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      refreshMarketplace();
      setResponding(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold tracking-tight">Ticket marketplace</h1>
          <Button asChild variant="outline"><Link to="/marketplace/gift-cards-vouchers">Gift cards and vouchers</Link></Button>
        </div>
        {user && availability?.sandbox && <div ref={sandboxPanel}>
          <SmileResaleCheckout key={user.id} userId={user.id} selected={buyTarget?.offerId && !offerData?.offers.some(row => row.id === buyTarget.offerId && row.canPay) ? undefined : buyTarget} onChanged={refreshMarketplace} />
        </div>}
        {user && (offersError || !!offerData?.offers.length) && (
          <Card><CardContent className="space-y-3 p-4">
            <details>
              <summary className="cursor-pointer font-semibold">My offers</summary>
              {offersError && <p role="alert">Could not load offers. <Button variant="link" onClick={() => void refetchOffers()}>Retry</Button></p>}
              <ul className="mt-3 max-h-96 space-y-3 overflow-y-auto">
                {offerData?.offers.map(row => <li key={row.id} className="space-y-2 rounded-md border p-3">
                  <p className="font-medium">{row.eventTitle} · {money(Number(row.amount), row.currency)}</p>
                  <p className="text-sm capitalize text-muted-foreground">{row.direction} · {row.status.replaceAll("_", " ")}</p>
                  {row.note && <p className="break-words text-sm">{row.note}</p>}
                  <div className="flex flex-wrap gap-2">
                    {availability?.sandbox && row.canAccept && <Button disabled={responding} onClick={() => void respond(row, "accept")}>Accept offer</Button>}
                    {row.canReject && <Button variant="outline" disabled={responding} onClick={() => void respond(row, "reject")}>Reject offer</Button>}
                    {row.canRelease && <Button variant="outline" disabled={responding} onClick={() => void respond(row, "release")}>Release reservation</Button>}
                    {availability?.sandbox && row.canPay && <Button onClick={() => selectForPurchase({
                      id: row.listingId, eventTitle: row.eventTitle, currency: row.currency, resalePrice: Number(row.amount), offerId: row.id,
                    })}>Review accepted offer</Button>}
                  </div>
                </li>)}
              </ul>
            </details>
          </CardContent></Card>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Input className="max-w-sm" type="search" aria-label="Search listings" placeholder="Search events, venues or sellers" value={search} onChange={e => setSearch(e.target.value)} />
          <select className="rounded-md border bg-background p-2 text-sm" aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
          <select className="rounded-md border bg-background p-2 text-sm" aria-label="Location" value={location} onChange={e => setLocation(e.target.value)}>
            <option value="">All locations</option>
            {locations.map(value => <option key={value}>{value}</option>)}
          </select>
          <Button variant="outline" onClick={() => setLayout(layout === "grid" ? "list" : "grid")}>{layout === "grid" ? "List view" : "Grid view"}</Button>
        </div>
        {isPending && <p>Loading listings…</p>}
        {isError && <p role="alert">Listings could not be loaded. <Button variant="link" onClick={() => void refetch()}>Retry</Button></p>}
        {!isPending && !isError && !filtered.length && <p>{rows.length ? "No listings match these filters." : "No resale tickets are listed."}</p>}
        <div className={layout === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-4"}>
          {filtered.map(row => (
            <Card key={row.id} className="overflow-hidden">
              {layout === "grid" && row.eventImage && <img src={row.eventImage} alt="" className="h-36 w-full object-cover" />}
              <CardContent className="space-y-3 p-4">
                <Link to={`/event/${row.eventId}`} className="font-semibold hover:underline">{row.eventTitle}</Link>
                <p className="text-sm text-muted-foreground">{[row.tierName, row.eventDate, row.eventLocation].filter(Boolean).join(" · ")}</p>
                <p className="font-semibold">{money(row.resalePrice, row.currency)}</p>
                {row.seller && <p className="text-sm text-muted-foreground">Listed by {row.seller}{row.sellerVerified ? " · Verified organizer" : ""}</p>}
                {user?.id === row.sellerId ? <Button asChild variant="outline"><Link to="/vault">Manage listing</Link></Button> : availability?.sandbox && row.sandboxResaleEligible && (user ? (
                  <Button variant="outline" onClick={() => { setOffer(row); setAmount(""); setNote(""); }}>Make an offer</Button>
                ) : <Button asChild variant="outline"><Link to="/auth">Sign in to make an offer</Link></Button>)}
                {availability?.sandbox && row.sandboxResaleEligible && row.sellerId !== user?.id && (user
                  ? <Button onClick={() => selectForPurchase(row)}>Buy in sandbox</Button>
                  : <Button asChild><Link to="/auth">Sign in to buy</Link></Button>)}
                {!availability?.sandbox && <p className="text-xs text-muted-foreground">Paid checkout is currently unavailable.</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <Dialog open={!!offer} onOpenChange={open => { if (!open && !busy) setOffer(undefined); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Make an offer</DialogTitle>
            <DialogDescription>{offer?.eventTitle}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitOffer} className="space-y-3">
            <Label htmlFor="offer-amount">Your offer ({offer?.currency})</Label>
            <Input id="offer-amount" type="number" required min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} />
            <Label htmlFor="offer-note">Note to seller</Label>
            <Input id="offer-note" maxLength={300} value={note} onChange={e => setNote(e.target.value)} />
            <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send offer"}</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Footer />
    </div>
  );
}
