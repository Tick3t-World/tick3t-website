import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { api, merchantArtworkUpload, useAuth } from "@/contexts/AuthContext";
import { useFollow } from "@/contexts/FollowContext";
import PartyAnimals from "@/components/PartyAnimals";
import { useWaitlist } from "@/contexts/WaitlistContext";
import { useToast } from "@/hooks/use-toast";
import FollowButton from "@/components/FollowButton";
import ProfileBanner from "@/components/profile/ProfileBanner";
import {
  Calendar, BadgeCheck, Users, ListOrdered, MapPin,
  ChevronRight, Ticket, Instagram, Twitter,
} from "lucide-react";

const UserDashboard = () => {
  const { user } = useAuth();
  const { organizers, state: follows } = useFollow();
  const { state: waitlist, entries: waitlistEntries, leave: leaveWaitlist } = useWaitlist();
  const { toast } = useToast();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name ?? "");
  const [savedName, setSavedName] = useState<{ userId: string; name: string }>();
  const [savingName, setSavingName] = useState(false);
  const [bannerUrl, setBannerUrl] = useState("");
  const [selectedOrganizerId, setSelectedOrganizerId] = useState<string | null>(null);
  const followedOrganizers = organizers.map(org => ({ ...org, name: org.name || "Organizer" }));
  const selectedOrganizer = followedOrganizers.find(org => org.id === selectedOrganizerId);

  const displayName = savedName && savedName.userId === user?.id ? savedName.name : user?.name ?? "Guest";
  const initials = displayName.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);
  useEffect(() => {
    setBannerUrl("");
    if (!user) return;
    let active = true;
    api<{ profile?: { bannerUrl?: string | null } }>("/users/me").then(account => {
      if (active) setBannerUrl(account.profile?.bannerUrl ?? "");
    }).catch(() => {});
    return () => { active = false; };
  }, [user?.id]);

  const handleBannerChange = async (_nextBannerUrl: string, file?: File) => {
    if (!user) return false;
    try {
      if (file) {
        const { bannerUrl } = await merchantArtworkUpload<{ bannerUrl: string }>("/users/me/banner", file);
        setBannerUrl(bannerUrl);
      } else {
        await api("/users/me", { bannerUrl: null }, "PATCH");
        setBannerUrl("");
      }
      return true;
    } catch {
      toast({ title: "Could not save your profile banner", variant: "destructive" });
      return false;
    }
  };

  const editProfile = async () => {
    if (!user) return;
    if (!editing) {
      setEditName(displayName);
      setEditing(true);
      return;
    }
    const displayNameInput = editName.trim();
    setSavingName(true);
    try {
      const saved = await api<{ displayName: string }>("/users/me", { displayName: displayNameInput }, "PATCH");
      setSavedName({ userId: user.id, name: saved.displayName });
      setEditing(false);
    } catch {
      toast({ title: "Could not save your display name", variant: "destructive" });
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* ── Profile header ─────────────────────────────────────────── */}
        <div className="mb-8 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
          <ProfileBanner
            bannerUrl={bannerUrl}
            editable={editing && Boolean(user?.id)}
            onBannerChange={handleBannerChange}
            inputId={`attendee-profile-banner-${user?.id || "guest"}`}
            className="w-full"
            style={{ height: "clamp(112px, 22vw, 160px)" }}
            fallback={
              <>
                <div className="absolute inset-0 bg-gradient-to-br from-primary/85 via-violet-500/80 to-fuchsia-500/75" />
                <div
                  className="absolute inset-0 opacity-15"
                  style={{
                    backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                  }}
                />
              </>
            }
          />

          <div className="px-5 pb-5">
            <div className="flex items-end justify-between gap-4 -mt-9 mb-3">
              <div className="w-[72px] h-[72px] rounded-full ring-4 ring-card flex items-center justify-center bg-primary/10 shadow-sm">
                <span className="text-2xl font-black text-primary">{initials}</span>
              </div>

              <button
                type="button"
                disabled={savingName} onClick={() => void editProfile()}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  editing
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:border-foreground/40"
                }`}
              >
                {editing ? "Save" : "Edit"}
              </button>
            </div>

            <div className="min-w-0">
              {editing ? (
                <div className="space-y-2 max-w-xs">
                  <Input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    placeholder="Display name"
                    className="h-8 text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Add a banner to personalise your profile.
                  </p>
                </div>
              ) : (
                <>
                  <h1 className="text-xl font-black tracking-tight leading-tight">{displayName}</h1>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                  <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                      🎟 Attendee
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── Following – story rings ─────────────────────────────────── */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-primary" />
              Following
            </h2>
            {followedOrganizers.length > 0 && (
              <span className="text-xs text-muted-foreground">
                {followedOrganizers.length} organiser{followedOrganizers.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          {follows.status === "loading" ? <p>Checking following…</p> : follows.status === "error" ? <Button variant="outline" onClick={follows.retry}>Retry following</Button> : followedOrganizers.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
              {followedOrganizers.map((org) => {
                const color = (org as any).color ?? "hsl(var(--primary))";
                const abbr = org.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => setSelectedOrganizerId(org.id)}
                    className="flex flex-col items-center gap-1.5 shrink-0 group"
                    aria-label={`View ${org.name}`}
                  >
                    <div
                      className="w-14 h-14 rounded-full flex items-center justify-center transition-transform group-hover:scale-105"
                      style={{ backgroundColor: color + "22", outline: `2.5px solid ${color}55`, outlineOffset: "3px" }}
                    >
                      <span className="text-sm font-black" style={{ color }}>{abbr}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <p className="text-[11px] font-medium text-center leading-tight max-w-[60px] truncate">{org.name.split(" ")[0]}</p>
                      {org.verified && <BadgeCheck className="h-3 w-3 text-primary shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-border/70 bg-muted/20 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Users className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Build your event feed</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Follow organisers to see their latest events and updates here.
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="shrink-0">
                <Link to="/events">Browse events</Link>
              </Button>
            </div>
          )}
        </div>

        <Dialog open={!!selectedOrganizer} onOpenChange={(open) => !open && setSelectedOrganizerId(null)}>
          <DialogContent className="sm:max-w-lg overflow-hidden p-0">
            {selectedOrganizer && (
              <>
                <div className="h-28 bg-gradient-to-br from-primary/80 via-violet-500/70 to-fuchsia-500/70" />
                <div className="px-6 pb-6">
                  <div className="-mt-9 mb-4 flex items-end justify-between gap-4">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-background bg-primary/10 text-xl font-black text-primary">
                      {selectedOrganizer.name.split(" ").map((word) => word[0]).join("").slice(0, 2)}
                    </div>
                    <FollowButton organizerId={selectedOrganizer.id} />
                  </div>
                  <DialogHeader className="text-left">
                    <DialogTitle className="flex items-center gap-1.5">
                      {selectedOrganizer.name}
                      {selectedOrganizer.verified && <BadgeCheck className="h-4 w-4 text-primary" />}
                    </DialogTitle>
                    <DialogDescription>
                      Organizer profile
                    </DialogDescription>
                  </DialogHeader>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                      <p className="text-xl font-bold">{selectedOrganizer.followerCount.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Followers</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        <PartyAnimals />

        {/* ── Waitlist ───────────────────────────────────────────────── */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <ListOrdered className="h-3.5 w-3.5 text-amber-500" />
              Waitlist
              {Object.keys(waitlistEntries).length > 0 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-white">
                  {Object.keys(waitlistEntries).length}
                </span>
              )}
            </h2>
            {Object.keys(waitlistEntries).length > 0 && (
              <span className="text-xs text-muted-foreground">
                {Object.keys(waitlistEntries).length} event{Object.keys(waitlistEntries).length !== 1 ? "s" : ""}
              </span>
            )}
          </div>

          {waitlist.status === "loading" ? <p>Checking waitlists…</p> : waitlist.status === "error" ? <Button variant="outline" onClick={waitlist.retry}>Retry waitlists</Button> : Object.keys(waitlistEntries).length === 0 ? (
            <div className="rounded-xl border border-border/60 border-dashed p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mx-auto mb-3">
                <ListOrdered className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="font-semibold text-sm">No waitlists yet</p>
              <p className="text-xs text-muted-foreground mt-1 mb-4 max-w-xs mx-auto">
                When an event sells out, join the waitlist for a chance at tickets.
              </p>
              <Link to="/events">
                <Button variant="outline" size="sm" className="gap-2">
                  <Calendar className="h-3.5 w-3.5" />
                  Browse events
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {Object.entries(waitlistEntries).map(([eventId, entry]) => (
                <Card key={eventId} className="border-border/60 overflow-hidden">
                  <CardContent className="p-0">
                    <div className="flex items-stretch">
                      {entry.eventImage && (
                        <div className="w-16 shrink-0 overflow-hidden">
                          <img src={entry.eventImage} alt={entry.eventTitle} className="h-full w-full object-cover" />
                        </div>
                      )}
                      <div className="flex-1 p-3 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm leading-snug truncate">{entry.eventTitle}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{entry.eventDate} · {entry.eventLocation}</p>
                          </div>
                          <Badge className="shrink-0 bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border-0 text-[10px]">
                            #{entry.position}
                          </Badge>
                        </div>
                        <div className="mt-2 flex items-center justify-between">

                          <button
                            onClick={() => {
                              void leaveWaitlist(eventId).then(() => {
                                toast({ title: "Left waitlist" });
                              }).catch(() => toast({ title: "Could not leave waitlist", variant: "destructive" }));
                            }}
                            className="text-xs text-destructive underline underline-offset-2 hover:opacity-80 transition-opacity"
                          >
                            Leave
                          </button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

            </div>
          )}
        </div>

      </main>

      <Footer />
    </div>
  );
};

export default UserDashboard;
