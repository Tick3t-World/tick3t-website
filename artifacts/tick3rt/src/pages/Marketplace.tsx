import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SmileResaleCheckout from "@/components/SmileResaleCheckout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type Listing = {
  id: string; eventId: string; eventTitle: string; eventDate: string; eventTime: string;
  eventLocation: string; eventCity: string | null; eventCategory: string; eventImage: string | null;
  tierName: string | null; resalePrice: number; seller: string | null; sellerId: string;
  sellerVerified: boolean; currency: string; sandboxResaleEligible?: boolean;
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
  const [buyTarget, setBuyTarget] = useState<Listing>();
  const [offer, setOffer] = useState<Listing>();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["ticket-marketplace"], queryFn: getListings });
  const { data: availability } = useQuery({
    queryKey: ["smilepay-availability"], queryFn: () => api<{ sandbox: boolean }>("/payments/smilepay/availability"),
    staleTime: 60000,
  });
  const refreshListings = useCallback(() => void refetch(), [refetch]);
  const sandboxPanel = useRef<HTMLDivElement>(null);

  function selectForPurchase(row: Listing) {
    setBuyTarget(row);
    sandboxPanel.current?.scrollIntoView({ block: "start" });
  }

  const rows = useMemo(() => (data ?? []).filter(row => !event || row.eventId === event), [data, event]);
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
    } catch (error) {
      toast({ title: "Could not send offer", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setBusy(false);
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
          <SmileResaleCheckout key={user.id} userId={user.id} selected={buyTarget} onChanged={refreshListings} />
        </div>}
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
                {user?.id === row.sellerId ? <Button asChild variant="outline"><Link to="/vault">Manage listing</Link></Button> : user ? (
                  <Button variant="outline" onClick={() => { setOffer(row); setAmount(""); setNote(""); }}>Make an offer</Button>
                ) : <Button asChild variant="outline"><Link to="/auth">Sign in to make an offer</Link></Button>}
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
