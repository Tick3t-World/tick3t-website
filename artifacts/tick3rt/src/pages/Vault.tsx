import { listingDeadline, useListingClock } from "@/hooks/useListingClock";
import { GiftPass as Gift } from "../components/Tick3tIcons";
import { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import GiftCards from "./GiftCards";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { VaultToolbar } from "@/components/vault/VaultToolbar";
import OrganizerVault from "@/components/vault/OrganizerVault";
import { Calendar, MapPin, Clock, Wallet, DollarSign, Tag, ArrowUpRight, Shield, ExternalLink, TrendingUp, Banknote, Download, Archive, Music, BadgeCheck, GraduationCap, Award, AtSign } from "lucide-react";

type VaultCategory = "concert" | "membership" | "course" | "giftcard" | "badge" | "username";

const CATEGORY_META: Record<VaultCategory, { label: string; short: string; icon: any; accent: string }> = {
  concert:    { label: "Concert Tickets",    short: "Tickets",     icon: Music,         accent: "from-violet-600 to-pink-500" },
  membership: { label: "Membership Passes",  short: "Memberships", icon: BadgeCheck,    accent: "from-amber-500 to-orange-600" },
  course:     { label: "Course Credentials", short: "Credentials", icon: GraduationCap, accent: "from-emerald-500 to-teal-600" },
  giftcard:   { label: "Gift Cards",         short: "Gift Cards",  icon: Gift,          accent: "from-rose-500 to-red-600" },
  badge:      { label: "Attendance Badges",  short: "Badges",      icon: Award,         accent: "from-cyan-500 to-blue-600" },
  username:   { label: "Usernames",          short: "Usernames",   icon: AtSign,        accent: "from-fuchsia-500 to-purple-600" },
};

type PayoutReceipt = {
  id: string; amount: string; currency: string; status: string; requestedAt: string; requestKey: string | null;
};
type PayoutBalance = { requestKey: string; available: number; earned: number; pending: number; currency: string };

function PayoutHistory({ rows }: { rows: PayoutReceipt[] }) {
  return <section className="space-y-2">
    <h2 className="font-semibold">Recent payout requests</h2>
    {!rows.length && <p className="text-sm text-muted-foreground">No payout requests yet.</p>}
    <ul className="divide-y">
      {rows.slice(0, 5).map(row => <li key={row.id} className="flex items-center justify-between gap-2 py-3">
        <div>
          <p className="font-medium">{row.currency} {row.amount}</p>
          <p className="text-xs text-muted-foreground">{new Date(row.requestedAt).toLocaleString()} · #{row.id.slice(-8)}</p>
        </div>
        <Badge variant="outline" className="capitalize">{row.status}</Badge>
      </li>)}
    </ul>
  </section>;
}

const Vault = () => {
  const { isOrganizer, user } = useAuth();
  const [params,setParams]=useSearchParams();
  const giftsOpen=params.get("section")==="gifts";
  const payoutsOpen=params.get("section")==="payouts";
  const { toast } = useToast();

  const [admissionQr, setAdmissionQr] = useState<{ userId: string; ticketId: string; dataUrl: string; appleWalletAvailable?: boolean; googleWalletAvailable?: boolean }>();
  const [walletBusy, setWalletBusy] = useState(false);
  const [vaultSearch, setVaultSearch] = useState("");
  const [vaultStatus, setVaultStatus] = useState<"all" | "valid" | "used">("all");
  const [vaultSort, setVaultSort] = useState<"date-desc" | "date-asc" | "price-desc" | "price-asc" | "name">("date-desc");
  const [vaultLayout, setVaultLayout] = useState<"grid" | "list">("grid");
  const [vaultCategory, setVaultCategory] = useState<"all" | VaultCategory>("all");

  type ServerTicket = {
    ticketArtworkPath?: string | null;
    organizerName?: string | null;
    id: string; eventImage?: string | null; eventTitle: string | null; eventDate: string | null; eventTime: string | null;
    eventLocation: string | null; eventStartsAt: string | null; tierName: string | null;
    status: string; category: VaultCategory; purchasePrice: number | null; currency: string | null;
    transferUnlockAt?: string | null; vaultStatus?: string;
    ticketCode: string; listing: { expiresAt?: string | null; id: string; askingPrice: number; status: string } | null;
  };
  const [owned, setOwned] = useState<{ userId: string; tickets: ServerTicket[] } | null>(null);
  const [balance, setBalance] = useState<(PayoutBalance & { userId: string; payouts: PayoutReceipt[] }) | null>(null);
  const payoutBusy = useRef(false);
  const [requestingPayout, setRequestingPayout] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!user || giftsOpen || (isOrganizer && !payoutsOpen)) return;
    let active = true;
    const userId = user.id;
    setLoadError(false);
    async function load() {
      const tickets: ServerTicket[] = [];
      for (let page = 1; ; page++) {
        const result = await api<{ tickets: ServerTicket[]; pagination: { totalPages: number } }>(`/tickets/vault?limit=100&page=${page}`);
        if (!active) return;
        tickets.push(...result.tickets);
        if (page >= result.pagination.totalPages) break;
      }
      setOwned({ userId, tickets });
    }
    if (!payoutsOpen) load().catch(() => { if (active) setLoadError(true); });
    api<{ balance: PayoutBalance; payouts: PayoutReceipt[] }>("/account/payouts")
      .then(({ balance: value, payouts }) => {
        if (!/^[a-f0-9]{64}$/.test(value.requestKey) || value.currency !== "USD" ||
            ![value.available, value.earned, value.pending].every(Number.isFinite) || !Array.isArray(payouts)) {
          throw new Error("Invalid payout information");
        }
        if (active) setBalance({ ...value, userId, payouts });
      })
      .catch(() => { if (active) { setBalance(null); setLoadError(true); } });
    return () => { active = false; };
  }, [user?.id, giftsOpen, isOrganizer, payoutsOpen, revision]);

  const now = useListingClock((owned?.tickets ?? []).map(t => ({
    eventStartsAt: t.eventStartsAt, expiresAt: t.listing?.status === "active" ? t.listing.expiresAt : null,
  })));
  useEffect(() => {
    if (!user || giftsOpen || (isOrganizer && !payoutsOpen)) return;
    const refresh = () => { if (!document.hidden) setRevision(r => r + 1); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [user?.id, giftsOpen, payoutsOpen, isOrganizer]);

  const myTickets = (owned && owned.userId === user?.id ? owned.tickets : []).map(ticket => ({
    id: ticket.id,
    title: ticket.eventTitle ?? "",
    ticketArtworkPath: ticket.ticketArtworkPath,
    eventImage: ticket.eventImage,
    date: ticket.eventDate ?? "",
    time: ticket.eventTime ?? "",
    location: ticket.eventLocation ?? "",
    tier: ticket.tierName ?? "",
    organizer: ticket.organizerName ?? "",
    status: ticket.vaultStatus === "cancelled" ? "cancelled" : ticket.status,
    transferUnlockAt: ticket.transferUnlockAt,
    category: ticket.category,
    bgGradient: CATEGORY_META[ticket.category].accent,
    ticketNumber: ticket.ticketCode ?? "",
    sortDate: ticket.eventStartsAt ?? "",
    price: ticket.purchasePrice ?? 0,
    currency: ticket.currency ?? "USD",
    beforeStart: listingDeadline(ticket) > now,
    listing: ticket.listing?.status === "active" &&
      listingDeadline({ ...ticket.listing, eventStartsAt: ticket.eventStartsAt }) <= now ? null : ticket.listing,
    subtitle: undefined as string | undefined,
    meta: undefined as string | undefined,
  }));
  const resaleListings = myTickets.flatMap(ticket => ticket.listing && ["active", "reserved"].includes(ticket.listing.status) ? [{
    id: ticket.listing.id, title: ticket.title, date: ticket.date, location: ticket.location,
    originalPrice: ticket.price, askingPrice: Number(ticket.listing.askingPrice), status: ticket.listing.status === "reserved" ? "reserved" : "listed",
  }] : []);
  const accountBalance = balance && balance.userId === user?.id ? balance : null;
  const resaleStats = {
    totalEarnings: accountBalance?.earned,
    available: accountBalance?.available,
    activeListing: resaleListings.filter(row => row.status === "listed").length,
  };

  const handleListForResale = async (ticketId: string) => {
    const unlockAt = myTickets.find(ticket => ticket.id === ticketId)?.transferUnlockAt;
    if (unlockAt && Date.parse(unlockAt) > Date.now()) {
      toast({ title: "Ticket cooldown", description: "Resale unlocks on " + new Date(unlockAt).toLocaleString() });
      return;
    }
    const value = window.prompt("Enter your USD asking price");
    if (value === null) return;
    const askingPrice = Number(value);
    if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim()) || askingPrice <= 0 || askingPrice > 99999999.99) {
      toast({ title: "Enter a positive USD price with up to two decimal places", variant: "destructive" });
      return;
    }
    try {
      const preview = await api<{ platformFeeAmount: number; recipientAmount: number; currency: string; askingPrice: number }>(
        "/marketplace/resale-preview", { askingPrice },
      );
      if (preview.currency !== "USD" || preview.askingPrice !== askingPrice) throw new Error("Fee preview unavailable");
      if (!window.confirm(`List at $${askingPrice.toFixed(2)} USD?\nPlatform fee $${preview.platformFeeAmount.toFixed(2)}\nEstimated proceeds if sold at this price $${preview.recipientAmount.toFixed(2)}`)) return;
      await api("/marketplace/listings", { ticketId, askingPrice });
      setRevision(current => current + 1);
      toast({ title: "Ticket listed on the marketplace" });
    } catch (error) {
      toast({ title: "Could not list the ticket", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    }
  };

  const cancelListing = async (listingId: string) => {
    try {
      await api(`/marketplace/${encodeURIComponent(listingId)}`, undefined, "DELETE");
      setRevision(current => current + 1);
      toast({ title: "Listing removed" });
    } catch (error) {
      toast({ title: "Could not remove the listing", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    }
  };

  const handleWithdraw = async () => {
    if (payoutBusy.current || !accountBalance || accountBalance.available <= 0) return;
    const notes = window.prompt("Request a bank payout of USD " + accountBalance.available.toFixed(2) + ". Enter your bank account details.");
    if (!notes?.trim()) return;
    if (notes.trim().length < 5 || notes.trim().length > 500) {
      toast({ title: "Enter bank details between 5 and 500 characters", variant: "destructive" });
      return;
    }
    payoutBusy.current = true;
    setRequestingPayout(true);
    try {
      const receipt = await api<PayoutReceipt>("/account/payouts", {
        requestKey: accountBalance.requestKey, amount: accountBalance.available, method: "bank_transfer", notes: notes.trim(),
      });
      if (receipt.requestKey !== accountBalance.requestKey) throw new Error("Unconfirmed request");
      toast({ title: "Payout request " + receipt.status, description: "Receipt #" + receipt.id.slice(-8) });
    } catch {
      toast({ title: "Payout request could not be confirmed", description: "Check recent requests and your balance before trying again.", variant: "destructive" });
    } finally {
      setBalance(null);
      setRevision(current => current + 1);
      payoutBusy.current = false;
      setRequestingPayout(false);
    }
  };

  const showQr = async (ticketId: string) => {
    if (!user) return;
    try {
      const result = await api<{ dataUrl: string; appleWalletAvailable?: boolean; googleWalletAvailable?: boolean }>(`/tickets/${encodeURIComponent(ticketId)}/qr`);
      setAdmissionQr({ userId: user.id, ticketId, ...result });
    } catch {
      toast({ title: "Admission QR could not be loaded", variant: "destructive" });
    }
  };

  async function addToWallet(provider: "apple" | "google") {
    if (!user || admissionQr?.userId !== user.id || walletBusy) return;
    setWalletBusy(true);
    try {
      const pass = await api<{ url: string }>(`/tickets/${encodeURIComponent(admissionQr.ticketId)}/wallet/${provider}`, {});
      if (provider === "google" && !pass.url.startsWith("https://pay.google.com/gp/v/save/")) {
        throw new Error("Invalid Google Wallet link.");
      }
      window.location.assign(pass.url);
    } catch (error) {
      toast({ title: "Could not open wallet pass", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setWalletBusy(false);
    }
  }

  const visibleVaultTickets = [...myTickets]
    .filter((t) => vaultCategory === "all" || t.category === vaultCategory)
    .filter((t) => vaultStatus === "all" || t.status === vaultStatus)
    .filter((t) => {
      const query = vaultSearch.trim().toLowerCase();
      if (!query) return true;
      return [t.title, t.location, t.organizer, t.ticketNumber, t.tier]
        .some((v) => v.toLowerCase().includes(query));
    })
    .sort((a, b) => {
      switch (vaultSort) {
        case "date-asc":   return a.sortDate.localeCompare(b.sortDate);
        case "price-desc": return b.price - a.price;
        case "price-asc":  return a.price - b.price;
        case "name":       return a.title.localeCompare(b.title);
        default:           return b.sortDate.localeCompare(a.sortDate);
      }
    });

  if (giftsOpen) {
    return <div className="min-h-screen bg-background"><Header/><main className="container mx-auto px-4 sm:px-6 py-6 space-y-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Vault · My gifts</h1><p className="text-sm text-muted-foreground">Your gift cards, vouchers and gift activity.</p></div><Button variant="outline" onClick={()=>setParams({})}>Back to Vault</Button><Button asChild variant="outline"><Link to="/marketplace/gift-cards-vouchers">Explore gifts</Link></Button></div><GiftCards embeddedWallet/></main><Footer/></div>;
  }
  if (payoutsOpen) {
    return <div className="min-h-screen bg-background"><Header />
      <main className="container mx-auto space-y-4 px-4 py-8">
        <h1 className="text-2xl font-bold">Payout requests</h1>
        {loadError && <p role="alert">Payout balance could not be loaded. <Button variant="outline" size="sm" onClick={() => setRevision(r => r + 1)}>Retry</Button></p>}
        {accountBalance && <>
          <p>{accountBalance.currency} {accountBalance.available.toFixed(2)} available</p>
          {accountBalance.pending != null && <p>{accountBalance.currency} {accountBalance.pending.toFixed(2)} pending</p>}
          <Button disabled={requestingPayout || accountBalance.available <= 0} onClick={() => void handleWithdraw()}>Request bank payout</Button>
          <PayoutHistory rows={accountBalance.payouts} />
        </>}
        <Button asChild variant="outline"><Link to="/vault">Back to Vault</Link></Button>
      </main><Footer />
    </div>;
  }
  if (isOrganizer) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Button asChild variant="outline" className="mb-4"><Link to="/vault?section=gifts">My gifts</Link></Button><OrganizerVault />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      {loadError && <p role="alert" className="container py-3">Some Vault information could not be loaded. <Button variant="outline" size="sm" onClick={() => setRevision(r => r + 1)}>Retry</Button></p>}

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Page heading */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Archive className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Vault</h1>
            <p className="text-sm text-muted-foreground">Your tickets, passes, credentials & resale listings</p>
          </div>
        </div>

        {/* Stat strip */}
        <div className="mb-6 rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm overflow-hidden">
          <div className="grid grid-cols-4 divide-x divide-border/60">
            {[
              { icon: Archive,    value: owned?.userId === user?.id ? myTickets.length.toString() : "—",          label: "Items",   iconBg: "bg-violet-500/10", color: "text-violet-500" },
              { icon: DollarSign, value: resaleStats.totalEarnings == null ? "—" : `$${resaleStats.totalEarnings.toFixed(2)}`,       label: "Earned",  iconBg: "bg-emerald-500/10", color: "text-emerald-500" },
              { icon: TrendingUp, value: resaleStats.available == null ? "—" : `$${resaleStats.available.toFixed(2)}`,       label: "Available", iconBg: "bg-orange-500/10", color: "text-orange-500" },
              { icon: Tag,        value: owned?.userId === user?.id ? resaleStats.activeListing.toString() : "—",  label: "Listed",  iconBg: "bg-blue-500/10",   color: "text-blue-500"   },
            ].map((s) => (
              <div key={s.label} className="flex flex-col items-center justify-center gap-2 p-5">
                <div className={`flex h-9 w-9 items-center justify-center rounded-full ${s.iconBg}`}>
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                </div>
                <div className="text-xl sm:text-2xl font-bold tracking-tight">{s.value}</div>
                <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-muted-foreground text-center">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        <Button asChild variant="outline" className="mb-4"><Link to="/vault?section=gifts"><Gift className="mr-2 h-4 w-4"/>My gifts</Link></Button>
        <Tabs defaultValue="tickets" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 h-10">
            <TabsTrigger value="tickets" className="gap-1.5">
              <Archive className="h-3.5 w-3.5" /> Vault
            </TabsTrigger>
            <TabsTrigger value="resale">Resale</TabsTrigger>
          </TabsList>

          {/* ── Vault tab ── */}
          <TabsContent value="tickets" className="space-y-6">
            <VaultToolbar
              search={vaultSearch}
              onSearchChange={setVaultSearch}
              category={vaultCategory}
              onCategoryChange={(category)=>category==="giftcard"?setParams({section:"gifts"}):setVaultCategory(category)}
              status={vaultStatus}
              onStatusChange={setVaultStatus}
              sort={vaultSort}
              onSortChange={setVaultSort}
              layout={vaultLayout}
              onLayoutChange={setVaultLayout}
              tickets={myTickets}
            />

            {(() => {
              if (visibleVaultTickets.length === 0) {
                return (
                  <Card className="border-dashed border-2">
                    <CardContent className="p-12 text-center">
                      <div className="text-5xl mb-4">🎫</div>
                      <h3 className="font-semibold text-lg mb-2">
                        {myTickets.length === 0 ? "Your vault is empty" : "No matching tickets"}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        {myTickets.length === 0
                          ? "Browse events and grab your first ticket!"
                          : "Try adjusting your search or filters."}
                      </p>
                      {myTickets.length === 0 && (
                        <Button asChild><Link to="/events">Browse Events</Link></Button>
                      )}
                    </CardContent>
                  </Card>
                );
              }

              return (
                <div
                  key={vaultLayout}
                  className={vaultLayout === "grid" ? "grid grid-cols-2 md:grid-cols-2 gap-3 md:gap-6" : "flex flex-col gap-3"}
                >
                  {visibleVaultTickets.map((ticket) => {
                    const catMeta = CATEGORY_META[ticket.category];
                    const CatIcon = catMeta.icon;
                    const isTransferable = ticket.beforeStart && ticket.category !== "course" && ticket.category !== "badge" && !["active", "reserved"].includes(ticket.listing?.status ?? "");
                    const isConcert = ticket.category === "concert";

                    return (
                      <div
                        key={ticket.id}
                        className={
                          vaultLayout === "list"
                            ? "group relative rounded-2xl border border-border/60 bg-card/70 backdrop-blur-sm overflow-hidden shadow-sm hover:shadow-md hover:border-border transition-all"
                            : "group"
                        }
                      >
                        {ticket.ticketArtworkPath && (
                          <img src={"/api" + ticket.ticketArtworkPath} alt="Organizer ticket artwork"
                            loading="lazy" className="w-full aspect-[7/3] object-contain rounded-xl"
                            onError={event => { event.currentTarget.hidden = true; }} />
                        )}
                        {vaultLayout === "list" ? (
                          <>
                            <div className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${ticket.bgGradient}`} />
                            <div className="p-4 pl-5 flex items-start gap-3">
                              <div className={`shrink-0 h-12 w-12 rounded-xl bg-gradient-to-br ${ticket.bgGradient} flex items-center justify-center text-white shadow-sm`}>
                                <CatIcon className="h-5 w-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2 mb-1.5">
                                  <div className="min-w-0">
                                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground truncate">
                                      {ticket.organizer}
                                    </p>
                                    <h3 className="font-semibold leading-snug truncate">{ticket.title}</h3>
                                  </div>
                                  <Badge variant={ticket.status === "valid" ? "default" : "secondary"} className="shrink-0 text-[10px]">
                                    {ticket.status === "valid" ? "Valid" : ticket.status}
                                  </Badge>
                                </div>
                                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                  <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {ticket.date}</span>
                                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {ticket.time}</span>
                                  <span className="inline-flex items-center gap-1 min-w-0"><MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{ticket.location}</span></span>
                                </div>
                                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                                  <span><span className="text-muted-foreground">Tier</span> <strong>{ticket.tier}</strong></span>
                                  <span><span className="text-muted-foreground">Price</span> <strong>{ticket.currency} {ticket.price.toFixed(2)}</strong></span>
                                  <span><span className="text-muted-foreground">No.</span> <strong className="font-mono text-[11px]">{ticket.ticketNumber}</strong></span>
                                </div>
                              </div>
                            </div>
                            {ticket.status === "valid" && (
                              <div className="px-4 pb-4 flex gap-2">
                                {isTransferable && (
                                  <Button variant="outline" size="sm" className="flex-1 h-8 text-xs" onClick={() => handleListForResale(ticket.id)}>
                                    <ArrowUpRight className="h-3 w-3 mr-1" />
                                    {ticket.category === "concert" ? "List for Resale" : ticket.category === "username" ? "List for Sale" : "Transfer / Sell"}
                                  </Button>
                                )}
                                <Button variant="outline" size="sm" className={`h-8 text-xs ${isTransferable ? "" : "flex-1"}`} onClick={() => void showQr(ticket.id)}>
                                  <Download className="h-3 w-3 mr-1" /> Show QR
                                </Button>
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div className={`relative rounded-2xl overflow-hidden bg-gradient-to-br ${ticket.bgGradient} text-white shadow-lg hover:shadow-xl transition-all duration-300`}>
                              {ticket.eventImage && <img alt="" src={ticket.eventImage} className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" />}
                              <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-16 hidden sm:flex flex-col justify-center">
                                <div className="border-l-2 border-dashed border-white/30 h-full" />
                              </div>
                              <div className="p-3 sm:p-5 sm:pr-20 relative">
                                <div className="flex items-center justify-between mb-2 sm:mb-3 gap-1">
                                  <span className="text-[9px] sm:text-[10px] font-medium tracking-wider uppercase opacity-80 truncate">
                                    {ticket.organizer}
                                  </span>
                                  <Badge className={`text-[9px] sm:text-[10px] shrink-0 ${ticket.status === "valid" ? "bg-white/20 text-white border-white/30" : "bg-black/20 text-white/70 border-white/20"}`}>
                                    {ticket.status === "valid" ? "✓" : ticket.status}
                                  </Badge>
                                </div>
                                <h3 className="text-sm sm:text-lg font-bold mb-2 sm:mb-3 leading-tight line-clamp-2">{ticket.title}</h3>
                                <div className="flex flex-col sm:grid sm:grid-cols-2 gap-1 sm:gap-2 mb-2 sm:mb-3 text-[11px] sm:text-xs">
                                  <div className="flex items-center gap-1.5 opacity-90 min-w-0">
                                    <Calendar className="h-3 w-3 shrink-0" />
                                    <span className="truncate">{ticket.date}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 opacity-90 min-w-0">
                                    <Clock className="h-3 w-3 shrink-0" />
                                    <span className="truncate">{ticket.time}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 opacity-90 sm:col-span-2 min-w-0">
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    <span className="truncate">{ticket.location}</span>
                                  </div>
                                </div>
                                <div className="flex items-end justify-between pt-2 border-t border-white/20 gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[9px] sm:text-[10px] opacity-60 uppercase tracking-wider">{isConcert ? "Tier" : catMeta.short}</p>
                                    <p className="text-xs sm:text-sm font-bold truncate">{ticket.tier}</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-[9px] sm:text-[10px] opacity-60 uppercase tracking-wider">{ticket.category === "giftcard" ? "Value" : ticket.price === 0 ? "Status" : "Price"}</p>
                                    <p className="text-xs sm:text-sm font-bold">{ticket.price === 0 ? "Owned" : `${ticket.currency} ${ticket.price.toFixed(2)}`}</p>
                                  </div>
                                </div>
                              </div>
                              <div className="absolute right-0 top-0 bottom-0 w-16 hidden sm:flex flex-col items-center justify-center bg-white/10 backdrop-blur-sm">

                              </div>
                            </div>
                            {ticket.status === "valid" && (
                              <div className="flex gap-2 mt-2">
                                {isTransferable && (
                                  <Button variant="outline" size="sm" className="flex-1 h-8 text-xs" onClick={() => handleListForResale(ticket.id)}>
                                    <ArrowUpRight className="h-3 w-3 mr-1" />
                                    {ticket.category === "concert" ? "Resell" : ticket.category === "username" ? "Sell" : "Transfer"}
                                  </Button>
                                )}
                                <Button variant="outline" size="sm" className={`h-8 text-xs ${isTransferable ? "" : "flex-1"}`} onClick={() => void showQr(ticket.id)}>
                                  <Download className="h-3 w-3 mr-1" /> Show QR
                                </Button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </TabsContent>

          {/* ── Resale tab ── */}
          <TabsContent value="resale" className="space-y-6">
            {/* Withdraw */}
            {accountBalance?.pending != null && <p className="text-sm text-muted-foreground">
              {accountBalance.currency} {accountBalance.pending.toFixed(2)} pending payout
            </p>}
            {resaleStats.available != null && resaleStats.available > 0 && (
              <Card className="border-green-200 dark:border-green-900 bg-green-50/50 dark:bg-green-950/20">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">Ready to withdraw</p>
                    <p className="text-xs text-muted-foreground">${resaleStats.available.toFixed(2)} available for payout</p>
                  </div>
                  <Button size="sm" disabled={requestingPayout} onClick={handleWithdraw} className="bg-green-600 hover:bg-green-700">
                    <Wallet className="h-3 w-3 mr-1" /> Withdraw
                  </Button>
                </CardContent>
              </Card>
            )}

            {accountBalance && <PayoutHistory rows={accountBalance.payouts} />}
            {/* Listings */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-sm">Your Listings</h2>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/marketplace"><ExternalLink className="h-3 w-3 mr-1" /> Marketplace</Link>
                </Button>
              </div>
              {resaleListings.map((listing) => (
                <Card key={listing.id} className="border-border/50 mb-3">
                  <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-sm">{listing.title}</h3>
                        <Badge className={`text-[10px] ${listing.status === "reserved" ? "bg-blue-100 text-blue-700 border-blue-200" : "bg-amber-100 text-amber-700 border-amber-200"}`}>
                          {listing.status === "reserved" ? "Reserved" : "Listed"}
                        </Badge>
                      </div>
                      <div className="flex gap-3 text-xs text-muted-foreground">
                        <span>{listing.date}</span>
                        <span>{listing.location}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground line-through">${listing.originalPrice}</p>
                        <p className="font-bold text-sm">${listing.askingPrice}</p>
                      </div>
                      {listing.status === "listed" && (
                        <Button variant="destructive" size="sm" className="h-8 text-xs" onClick={() => void cancelListing(listing.id)}>Remove</Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="bg-muted/50 border-border/50">
              <CardContent className="p-4 flex items-start gap-3">
                <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Secure Resale</p>
                  <p className="text-xs text-muted-foreground">
                    Tick3t verifies payment before transferring a resale ticket and updates its admission QR for the new owner.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={!!admissionQr && admissionQr.userId === user?.id} onOpenChange={open => { if (!open) setAdmissionQr(undefined); }}>
        <DialogContent>
          <DialogTitle>Admission QR</DialogTitle>
          {admissionQr?.userId === user?.id && <img className="mx-auto w-56" src={admissionQr?.dataUrl} alt="Ticket admission QR code" />}
          {admissionQr?.userId === user?.id && admissionQr?.appleWalletAvailable &&
            <Button disabled={walletBusy} onClick={() => void addToWallet("apple")}>Add to Apple Wallet</Button>}
          {admissionQr?.userId === user?.id && admissionQr?.googleWalletAvailable &&
            <Button disabled={walletBusy} onClick={() => void addToWallet("google")}>Add to Google Wallet</Button>}
        </DialogContent>
      </Dialog>
      <Footer />
    </div>
  );
};

export default Vault;
