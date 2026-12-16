import { LiveCelebration as PartyPopper } from "../components/Tick3tIcons";

import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "@/components/Header";
import GiftCheckoutPreview from "@/components/GiftCheckoutPreview";
import Footer from "@/components/Footer";
import SocialShareButton from "@/components/SocialShareButton";
import AttendeeShareModal from "@/components/AttendeeShareModal";
import FollowButton from "@/components/FollowButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, MapPin, Users, Clock, Heart, Minus, Plus, ChevronLeft, Shield, Ticket, MessageCircle, CheckCircle, ShoppingBag, Share2, ListOrdered } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { api, useAuth } from "@/contexts/AuthContext";
import { useAccountList } from "@/contexts/useAccountList";
import { useWaitlist } from "@/contexts/WaitlistContext";
import SmileTicketCheckout from "@/components/SmileTicketCheckout";
import { claimFreeTickets, getPurchasedTicketStatus } from "@/lib/ticketPurchases";
import { getPublishedEvent, type PublishedEventRecord } from "@/lib/publishedEvents";

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState<PublishedEventRecord | null>(null);
  const [status, setStatus] = useState<"loading" | "missing" | "error">("loading");
  useEffect(() => {
    let active = true;
    setStatus("loading");
    if (id) getPublishedEvent(id).then(value => {
      if (!active) return;
      setEvent(value);
      if (!value) setStatus("missing");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [id]);
  if (event?.id === id && event) return <EventDetails key={event.id} publishedEvent={event} />;
  return <><Header /><main className="container py-16" aria-live="polite">
    <p>{status === "error" ? "This event could not be loaded." : status === "missing" || !id ? "Event not found." : "Loading event…"}</p>
    <Link to="/events">Browse events</Link>
  </main><Footer /></>;
}

const EventDetails = ({ publishedEvent }: { publishedEvent: PublishedEventRecord }) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { entries, join, leave, state: waitlist } = useWaitlist();
  const id = publishedEvent.id;
  const [serverEvent, setPublishedEvent] = useState(publishedEvent);
  const [serverAvailable, setServerAvailable] = useState<number | null>(null);
  const event = { ...serverEvent, available: serverAvailable ?? serverEvent.available };
  const waitlistEntry = entries[id];
  const [waitlistCount, setWaitlistCount] = useState(event.waitlistCount);
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const resaleAvailable = event.resaleAvailable ?? 0;
  const resaleFromPrice = event.resaleFromPrice ?? 0;

  const [quantity, setQuantity] = useState(1);
  const [selectedTier, setSelectedTier] = useState("general");
  const saved = useAccountList<string>(user?.id, "/users/me/saved-events", value => typeof value === "string");
  const liked = saved.rows.includes(id);
  const toggleSaved = async () => {
    if (!user) { navigate("/auth"); return; }
    try {
      await saved.change(() => api(`/users/me/saved-events/${encodeURIComponent(id)}`, undefined, liked ? "DELETE" : "PUT"));
    } catch {
      toast({ title: "Could not update saved events", variant: "destructive" });
    }
  };
  const [isAttending, setIsAttending] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [purchasedQuantity, setPurchasedQuantity] = useState(0);
  const [lastPurchaseQuantity, setLastPurchaseQuantity] = useState(0);
  const [isBuying, setIsBuying] = useState(false);
  const claimKey = useRef<{ request: string; key: string } | undefined>(undefined);

  const tiers = (event.ticketTiers ?? []).map(tier => ({
    id: tier.id,
    name: tier.name,
    price: tier.price,
    perks: tier.description ? [tier.description] : [],
    available: tier.available,
  }));
  const selectedTierData = tiers.find(tier => tier.id === selectedTier) ?? tiers[0];

  const accountLimit = Number.isInteger(event.purchaseLimitPerAccount) && event.purchaseLimitPerAccount! > 0
    ? event.purchaseLimitPerAccount!
    : null;
  const remainingAccountAllowance = accountLimit === null
    ? null
    : Math.max(0, accountLimit - purchasedQuantity);
  const maxPurchaseQuantity = Math.min(
    10,
    selectedTierData?.available ?? event.available,
    remainingAccountAllowance ?? 10,
  );
  const hasReachedAccountLimit = remainingAccountAllowance === 0;

  useEffect(() => {
    let active = true;
    setPurchasedQuantity(0);
    if (user && id) {
      void getPurchasedTicketStatus(id)
        .then((status) => {
          if (!active) return;
          setPurchasedQuantity(status.purchasedQuantity);
          setServerAvailable(status.available);
        })
        .catch(() => {
          if (active) setPurchasedQuantity(0);
        });
    }
    return () => {
      active = false;
    };
  }, [id, user?.id]);

  useEffect(() => {
    setQuantity(1);
  }, [id, user?.id]);

  useEffect(() => {
    if (event.ticketTiers?.length && !event.ticketTiers.some((tier) => tier.id === selectedTier)) {
      setSelectedTier(event.ticketTiers[0].id);
    }
  }, [event.ticketTiers, selectedTier]);

  useEffect(() => {
    if (maxPurchaseQuantity > 0 && quantity > maxPurchaseQuantity) {
      setQuantity(maxPurchaseQuantity);
    }
  }, [maxPurchaseQuantity, quantity]);

  const handleJoinWaitlist = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }
    setWaitlistBusy(true);
    try {
      if (waitlistEntry) {
        await leave(id);
      } else {
        const entry = await join(id);
        toast({ title: `You joined the waitlist at position ${entry.position}` });
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Could not update your waitlist", description: error instanceof Error ? error.message : undefined });
    } finally {
      setWaitlistCount(undefined);
      void getPublishedEvent(id).then(updated => setWaitlistCount(updated?.waitlistCount)).catch(() => {});
      setWaitlistBusy(false);
    }
  };

  const totalPrice = (selectedTierData?.price ?? 0) * quantity;
  const issuedPercent = event.total > 0 ? Math.min(100, event.attendees / event.total * 100) : 0;

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`🎉 Check out ${event.title} on ${event.date} at ${event.location}! Get tickets: ${window.location.href}`)}`;

  const handleBuy = async () => {
    if (!user) {
      toast({
        title: "Sign in to get tickets",
        description: "Ticket limits are linked to your Tick3t account.",
      });
      navigate("/auth");
      return;
    }

    if (remainingAccountAllowance !== null && quantity > remainingAccountAllowance) {
      toast({
        variant: "destructive",
        title: "Ticket limit reached",
        description: remainingAccountAllowance === 0
          ? `This event allows ${accountLimit} ticket${accountLimit === 1 ? "" : "s"} per account.`
          : `You can purchase ${remainingAccountAllowance} more ticket${remainingAccountAllowance === 1 ? "" : "s"} for this event.`,
      });
      return;
    }

    setIsBuying(true);
    try {
      if (!selectedTierData) return;
      const request = `${selectedTierData.id}:${quantity}`;
      if (claimKey.current?.request !== request) claimKey.current = { request, key: crypto.randomUUID() };
      await claimFreeTickets(id, selectedTierData.id, quantity, claimKey.current.key);
      claimKey.current = undefined;
      const status = await getPurchasedTicketStatus(id);
      setPurchasedQuantity(status.purchasedQuantity);
      setServerAvailable(status.available);
      setPublishedEvent((current) => current.ticketTiers
        ? {
            ...current,
            available: status.available,
            ticketTiers: current.ticketTiers.map((tier) =>
              tier.id === selectedTierData.id
                ? { ...tier, available: Math.max(0, tier.available - quantity) }
                : tier
            ),
          }
        : current);
    } catch (error) {
      const errorData =
        typeof error === "object" &&
        error !== null &&
        "data" in error &&
        typeof error.data === "object" &&
        error.data !== null
          ? error.data as Record<string, unknown>
          : null;
      if (typeof errorData?.purchasedQuantity === "number") {
        setPurchasedQuantity(errorData.purchasedQuantity);
      }
      if (typeof errorData?.available === "number") {
        setServerAvailable(errorData.available);
      }
      toast({
        variant: "destructive",
        title:
          typeof errorData?.accountLimit === "number"
            ? "Ticket limit reached"
            : "Could not reserve tickets",
        description:
          typeof errorData?.error === "string"
            ? errorData.error
            : error instanceof Error
              ? error.message
              : "Please try again.",
      });
      return;
    } finally {
      setIsBuying(false);
    }
    setLastPurchaseQuantity(quantity);
    setIsAttending(true);
    setShowShareModal(true);
    toast({
      title: "🎉 Tickets reserved!",
      description: `${quantity}x ${selectedTierData.name} — $${totalPrice.toFixed(2)}`,
    });
  };

  const nextRelease = event.nextSaleAt ? new Date(event.nextSaleAt).toLocaleString() : null;
  if (!selectedTierData || event.saleStatus === "scheduled" || event.saleStatus === "closed") {
    return <><Header /><main className="container max-w-2xl py-12 space-y-5">
      {event.image && <img src={event.image} alt="" className="w-full rounded-xl object-cover max-h-72" />}
      <h1 className="text-3xl font-semibold">{event.title}</h1>
      <p>{[event.date, event.time, event.location].filter(Boolean).join(" · ")}</p>
      <p>{event.description}</p>
      <p className="font-medium">{nextRelease ? "Ticket sales open " + nextRelease : "Ticket sales are closed."}</p>
      <div className="flex gap-3 flex-wrap">
        <Button onClick={() => window.location.reload()}>Refresh availability</Button>
        {resaleAvailable > 0 && <Button onClick={() => navigate("/marketplace?event=" + id)}>Browse resale</Button>}
        <FollowButton organizerId={event.organizerId} />
        <Button variant="outline" disabled={saved.state.status === "loading"} onClick={saved.state.status === "error" ? saved.state.retry : () => void toggleSaved()}>
          {saved.state.status === "error" ? "Retry saved events" : saved.state.status === "loading" ? "Checking…" : liked ? "Saved" : "Save"}
        </Button>
      </div>
      <Link to="/events">Browse events</Link>
    </main><Footer /></>;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <AttendeeShareModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        eventTitle={event.title}
        eventDate={event.date}
        eventLocation={event.location}
        eventImage={event.image}
        tierName={selectedTierData.name}
        quantity={lastPurchaseQuantity || quantity}
        totalPrice={selectedTierData.price * (lastPurchaseQuantity || quantity)}
      />

      <main>
        {/* Hero image */}
        <div className="relative h-[50vh] min-h-[320px] overflow-hidden">
          {event.image ? <img src={event.image} alt={event.title} className="w-full h-full object-cover" /> : <div aria-hidden="true" className="w-full h-full bg-gradient-to-br from-primary to-slate-900" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute top-4 left-4">
            <Link to="/events">
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/20">
                <ChevronLeft className="h-4 w-4 mr-1" /> Back
              </Button>
            </Link>
          </div>
          <div className="absolute bottom-6 left-6 right-6 max-w-4xl">
            <div className="flex items-center gap-2 mb-3">
              <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm">{event.category}</Badge>
              {event.available * 10 <= (event.activeCapacity ?? event.total) * 3 && event.available > 0 && (
                <Badge className="bg-red-500/90 text-white">Almost sold out</Badge>
              )}
            </div>
            <h1 className="text-3xl md:text-5xl font-bold text-white mb-2 tracking-tight">{event.title}</h1>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-white/80">
                <span>by {event.organizer}</span>
                {event.isVerifiedOrganizer && (
                  <Badge className="bg-green-500/90 text-white border-0 text-[10px] gap-0.5">
                    <CheckCircle className="h-3 w-3" />
                    Verified
                  </Badge>
                )}
              </div>
              <FollowButton organizerId={event.organizerId} variant="pill" />
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Left — Details */}
            <div className="lg:col-span-3 space-y-6">
              {/* Quick info row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { icon: Calendar, label: event.date, sub: event.time },
                  { icon: MapPin, label: event.location, sub: "Miami, FL" },
                  { icon: Users, label: `${event.attendees.toLocaleString()} going`, sub: "Join them" },
                  { icon: Clock, label: "6 hours", sub: "Duration" },
                ].map((item, i) => (
                  <Card key={i} className="border-border/50">
                    <CardContent className="p-4 flex items-start gap-3">
                      <item.icon className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium text-sm leading-tight">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.sub}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* About */}
              <div>
                <h2 className="text-xl font-semibold mb-3">About this event</h2>
                <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
                  {event.description.split('\n').filter(Boolean).map((p, i) => (
                    <p key={i} className="mb-3 leading-relaxed">{p}</p>
                  ))}
                </div>
              </div>

              {/* What's included */}
              <div>
                <h2 className="text-xl font-semibold mb-3">What's included</h2>
                <div className="flex flex-wrap gap-2">
                  {event.amenities.map((a) => (
                    <Badge key={a} variant="secondary" className="text-sm py-1 px-3">{a}</Badge>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                {event.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                ))}
              </div>
            </div>

            {/* Right — Purchase card */}
            <div className="lg:col-span-2">
              <Card className="sticky top-20 border-border shadow-lg">
                <CardContent className="p-6 space-y-5">
                  {/* Attending banner — shown after purchase */}
                  {isAttending && (
                    <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-primary/10 to-violet-500/10 border border-primary/20 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <PartyPopper className="h-5 w-5 text-primary" />
                        <div>
                          <p className="text-sm font-semibold leading-tight">You're going! 🎉</p>
                          <p className="text-xs text-muted-foreground">
                             {lastPurchaseQuantity || quantity}× {selectedTierData.name}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 border-primary/30 text-primary hover:bg-primary/10 text-xs"
                        onClick={() => setShowShareModal(true)}
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        Share
                      </Button>
                    </div>
                  )}

                  {nextRelease && <p className="text-sm">More tickets open {nextRelease}</p>}
                  {/* Tier selection */}
                  <div className="space-y-2">
                    <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Select Ticket</h3>
                    {tiers.map((tier) => (
                      <button
                        key={tier.id}
                        onClick={() => setSelectedTier(tier.id)}
                        disabled={tier.available === 0}
                        className={`w-full text-left p-3 rounded-lg border transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                          selectedTier === tier.id
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-sm">{tier.name}</span>
                          <span className="font-bold">
                            {event.currency === "USD" ? "$" : `${event.currency ?? "USD"} `}
                            {tier.price.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{tier.perks.join(" · ")}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {tier.available === 0 ? "Sold out" : `${tier.available} remaining`}
                        </p>
                      </button>
                    ))}
                  </div>

                  {selectedTierData && selectedTierData.price > 0 && <GiftCheckoutPreview eventId={event.id} ticketTierId={selectedTierData.id} quantity={quantity} onRedeemed={() => {
                    void getPublishedEvent(id).then(updated => {
                      if (updated) {
                        setPublishedEvent(updated);
                        setServerAvailable(updated.available);
                      }
                    }).catch(() => {});
                    void getPurchasedTicketStatus(id).then(status => setPurchasedQuantity(status.purchasedQuantity)).catch(() => {});
                  }} />}
                  {/* Quantity */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Quantity</span>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        aria-label="Decrease ticket quantity"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="font-bold w-6 text-center" data-testid="ticket-quantity">{quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        aria-label="Increase ticket quantity"
                        onClick={() => setQuantity(Math.min(maxPurchaseQuantity, quantity + 1))}
                        disabled={maxPurchaseQuantity === 0 || quantity >= maxPurchaseQuantity}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  {accountLimit !== null && (
                    <div
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        hasReachedAccountLimit
                          ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          : "border-primary/20 bg-primary/5 text-muted-foreground"
                      }`}
                      role={hasReachedAccountLimit ? "alert" : undefined}
                    >
                      {hasReachedAccountLimit
                        ? `You have reached this event's ${accountLimit}-ticket account limit · 0 remaining for you.`
                        : `${accountLimit} ticket${accountLimit === 1 ? "" : "s"} per account · ${remainingAccountAllowance} remaining for you`}
                    </div>
                  )}

                  <div className="border-t border-border" />

                  {/* Total */}
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Total</span>
                    <span className="text-2xl font-bold">${totalPrice.toFixed(2)}</span>
                  </div>

                  <SmileTicketCheckout
                    eventId={event.id}
                    tierId={selectedTierData.id}
                    quantity={quantity}
                    canBuy={maxPurchaseQuantity > 0}
                    paidTier={selectedTierData.price > 0}
                  />

                  {/* Buy / Waitlist CTA */}
                  {event.available === 0 ? (
                    resaleAvailable > 0 ? (
                      /* ── Resale available (takes priority) ── */
                      <Button
                        className="w-full h-12 text-base font-semibold bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:opacity-90"
                        onClick={() => navigate(`/marketplace?event=${event.id}`)}
                      >
                        <ShoppingBag className="h-4 w-4 mr-2" />
                        Browse Resale ({resaleAvailable} available)
                      </Button>
                    ) : waitlist.status !== "ready" ? (
                      <Button disabled={waitlist.status === "loading"} onClick={waitlist.retry}>
                        {waitlist.status === "loading" ? "Checking waitlist…" : "Retry waitlist"}
                      </Button>
                    ) : waitlistEntry ? (
                      /* ── Already on waitlist — confirmation state ── */
                      <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-2 text-center">
                        <CheckCircle className="h-6 w-6 text-primary mx-auto" />
                        <p className="font-semibold text-sm">
                          You're #{waitlistEntry.position} on the waitlist
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {waitlistCount != null && `${waitlistCount.toLocaleString()} people on the waitlist.`}
                        </p>
                        <button
                          disabled={waitlistBusy} onClick={() => void handleJoinWaitlist()}
                          className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
                        >
                          Leave waitlist
                        </button>
                      </div>
                    ) : (
                      /* ── No resale, not on waitlist ── */
                      <Button
                        className="w-full h-12 text-base font-semibold gap-2 bg-amber-500 hover:bg-amber-600 text-white border-0"
                        disabled={waitlistBusy} onClick={() => void handleJoinWaitlist()}
                      >
                        <ListOrdered className="h-4 w-4" />
                        Join the waitlist{waitlistCount && waitlistCount > 0 ? ` · ${waitlistCount.toLocaleString()} waiting` : ""}
                      </Button>
                    )
                  ) : selectedTierData.price === 0 && (
                    /* ── Tickets available ── */
                    <Button
                      className="w-full h-12 text-base font-semibold"
                      onClick={handleBuy}
                      disabled={hasReachedAccountLimit || isBuying}
                    >
                      <Ticket className="h-4 w-4 mr-2" />
                      {hasReachedAccountLimit
                        ? "Account ticket limit reached"
                        : isBuying
                          ? "Reserving tickets…"
                          : "Get Tickets"}
                    </Button>
                  )}

                  {event.available === 0 && resaleAvailable > 0 && (
                    <p className="text-[11px] text-center text-muted-foreground -mt-1">
                      Verified fan resale · from ${resaleFromPrice}
                    </p>
                  )}

                  {/* Trust badge */}
                  <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-green-500/10 border border-green-500/20">
                    <Shield className="h-4 w-4 text-green-600" />
                    <span className="text-xs text-green-700 dark:text-green-400 font-medium">Tick3t checkout</span>
                  </div>

                  {/* Actions row */}
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" disabled={saved.state.status === "loading"} onClick={saved.state.status === "error" ? saved.state.retry : () => void toggleSaved()}>
                      <Heart className={`h-4 w-4 mr-1 ${liked ? "fill-red-500 text-red-500" : ""}`} />
                      {saved.state.status === "error" ? "Retry saved events" : saved.state.status === "loading" ? "Checking…" : liked ? "Saved" : "Save"}
                    </Button>
                    {isAttending ? (
                      <Button
                        className="flex-1 bg-gradient-to-r from-primary to-violet-600 text-white hover:opacity-90 border-0"
                        onClick={() => setShowShareModal(true)}
                      >
                        <Share2 className="h-4 w-4 mr-1" />
                        Tell friends
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="flex-1 bg-green-500/10 border-green-500/30 hover:bg-green-500/20 text-green-700 dark:text-green-400"
                        onClick={() => window.open(whatsappShareUrl, "_blank")}
                      >
                        <MessageCircle className="h-4 w-4 mr-1" />
                        WhatsApp
                      </Button>
                    )}
                  </div>

                  {/* Full share — only show when not yet attending */}
                  {!isAttending && (
                    <SocialShareButton
                      eventTitle={event.title}
                      eventDate={event.date}
                      eventLocation={event.location}
                      ticketsLeft={event.available}
                      price={selectedTierData.price}
                    />
                  )}

                  {/* Availability bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{event.attendees} issued</span>
                      <span>{event.available} remaining</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${issuedPercent}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                    <Shield className="h-3 w-3" />
                    <span>Server-issued ticket for Vouch check-in</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
