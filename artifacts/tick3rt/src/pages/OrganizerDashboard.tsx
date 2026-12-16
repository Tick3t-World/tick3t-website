import RevenuePayouts, { type Revenue } from "@/components/organizer/RevenuePayouts";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DraftEventBanner from "@/components/DraftEventBanner";
import VoucherManagement from "@/components/organizer/VoucherManagement";
import { VOUCH_PLAY_STORE_URL } from "@/lib/vouch";
import { loadOrganizerEvents } from "@/lib/organizerEvents";
import { useToast } from "@/hooks/use-toast";

type Attendee = { id: string; ticketCode: string; status: string; owner?: { email: string; profile?: { displayName: string } }; ticketTier?: { name: string } };
type EventReport = {
  summary: { totalRevenue: number; ticketsValidated: number; attendanceRate: string };
  ticketsByTier: { tierId: string; tierName: string; saleStatus: string; nextSaleAt?: string | null; saleEndsAt?: string | null; totalSupply: number; remainingSupply: number }[];
};
export default function OrganizerDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") || "overview");
  const [eventId, setEventId] = useState(params.get("event") || "");
  const [attendeePage, setAttendeePage] = useState(1);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const key = ["organizer-events", user?.id];
  const inventory = useQuery({ queryKey: key, queryFn: loadOrganizerEvents, enabled: !!user });
  const events = inventory.data ?? [];
  const selection = events.some(event => event.id === eventId) ? eventId : events[0]?.id;
  const attendees = useQuery({
    queryKey: ["attendees", user?.id, selection, attendeePage],
    queryFn: () => api<{ attendees: Attendee[]; checkedIn: number; pagination: { totalPages: number } }>(`/events/${encodeURIComponent(selection!)}/attendees?page=${attendeePage}`),
    enabled: !!selection && tab === "attendees",
  });
  const report = useQuery({
    queryKey: ["event-analytics", user?.id, selection],
    queryFn: () => api<EventReport>(`/events/${encodeURIComponent(selection!)}/analytics`),
    enabled: !!selection && tab === "analytics",
  });
  const revenue = useQuery({
    queryKey: ["organizer-revenue", user?.id],
    queryFn: () => api<Revenue>("/organizers/me/revenue"),
    enabled: !!user && tab === "revenue",
  });
  const profile = useQuery({
    queryKey: ["organizer-profile", user?.id],
    queryFn: () => api<{ businessName?: string; contactPhone?: string }>("/organizers/me/profile"),
    enabled: !!user && tab === "settings",
  });

  async function changeStatus(id: string, operation: "publish" | "cancel") {
    if (operation === "cancel" && !window.confirm("Cancel this event?")) return;
    setSaving(true);
    try {
      await api(`/events/${encodeURIComponent(id)}/${operation}`, {});
      await queryClient.invalidateQueries({ queryKey: key });
    } catch (error) {
      toast({ title: "Could not update the event", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  const chooseEvent = selection ? (
    <label className="flex items-center gap-3 text-sm">Event
      <select className="rounded-md border bg-background p-2" value={selection} onChange={event => {
        setEventId(event.target.value);
        setAttendeePage(1);
      }}>
        {events.map(event => <option key={event.id} value={event.id}>{event.title}</option>)}
      </select>
    </label>
  ) : <p>No events available.</p>;

  return <div className="min-h-screen bg-background">
    <Header />
    <main className="container mx-auto space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Organizer dashboard</h1>
        <Button asChild><Link to="/create-event">Create event</Link></Button>
      </div>
      <DraftEventBanner />
      {inventory.isError && <p role="alert">Organizer events could not be loaded.</p>}
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start">
          {["overview", "events", "attendees", "revenue", "analytics", "vouchers", "settings"].map(value =>
            <TabsTrigger key={value} value={value} className="capitalize">{value}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="overview">
          <Card><CardHeader><CardTitle>Event overview</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {inventory.isPending ? <p>Loading events…</p> : inventory.data && <>
                <p>{events.length} events · {events.filter(event => event.status === "published").length} published</p>
                <p>{events.reduce((total, event) => total + event.attendees, 0)} current tickets</p>
                <p>{events.reduce((total, event) => total + event.waitlistCount, 0)} waitlist entries</p>
              </>}
              <Button asChild variant="outline"><a href={VOUCH_PLAY_STORE_URL} target="_blank" rel="noreferrer">Get the Vouch check-in app</a></Button>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="events" className="space-y-3">
          {inventory.isPending && <p>Loading events…</p>}
          {inventory.data && !events.length && <p>You have no events yet.</p>}
          {events.map(event => <Card key={event.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div><h2 className="font-semibold">{event.title}</h2>
              <p className="text-sm text-muted-foreground">{new Date(event.startsAt).toLocaleString()} · {event.status} · {event.attendees} tickets · {event.waitlistCount} waiting</p>
            </div>
            <div className="flex gap-2">
              {event.status === "draft" && <Button disabled={saving} onClick={() => void changeStatus(event.id, "publish")}>Publish</Button>}
              {event.status === "published" && <>
                <Button asChild variant="outline"><Link to={`/event/${event.id}`}>View event</Link></Button>
                <Button variant="outline" disabled={saving} onClick={() => void changeStatus(event.id, "cancel")}>Cancel event</Button>
              </>}
            </div>
          </CardContent></Card>)}
        </TabsContent>
        <TabsContent value="attendees" className="space-y-4">
          {chooseEvent}
          {selection && attendees.isPending && <p>Loading attendees…</p>}
          {attendees.isError && <p role="alert">Attendees could not be loaded.</p>}
          {attendees.data && <>
            <p>{attendees.data.checkedIn} checked in</p>
            {!attendees.data.attendees.length && <p>No attendee tickets yet.</p>}
            <ul className="divide-y rounded-lg border px-4">
              {attendees.data.attendees.map(row => <li key={row.id} className="flex justify-between gap-3 py-3 text-sm">
                {row.owner?.profile?.displayName || row.owner?.email || row.ticketCode}
                <span>{row.ticketTier?.name} · {row.status}</span>
              </li>)}
            </ul>
            {attendees.data.pagination.totalPages > 1 && <div className="flex gap-2">
              <Button variant="outline" disabled={attendeePage === 1} onClick={() => setAttendeePage(page => page - 1)}>Previous</Button>
              <Button variant="outline" disabled={attendeePage === attendees.data.pagination.totalPages} onClick={() => setAttendeePage(page => page + 1)}>Next</Button>
            </div>}
          </>}
        </TabsContent>
        <TabsContent value="analytics" className="space-y-4">
          {chooseEvent}
          {selection && report.isPending && <p>Loading analytics…</p>}
          {report.isError && <p role="alert">Event analytics could not be loaded.</p>}
          {report.data && <>
            <p>{report.data.summary.ticketsValidated} tickets checked in</p>
            <p>Gross ticket payments credited to you · USD {report.data.summary.totalRevenue.toFixed(2)}</p>
            <ul className="divide-y rounded-lg border px-4">
              {report.data.ticketsByTier.map(tier => <li className="py-3" key={tier.tierId}>{tier.tierName} · {tier.remainingSupply} of {tier.totalSupply} remaining
                <p className="text-sm text-muted-foreground">
                  {tier.nextSaleAt ? "Opens " + new Date(tier.nextSaleAt).toLocaleString()
                    : tier.saleStatus === "open" ? "On sale" : tier.saleStatus === "sold_out" ? "Sold out" : "Closed"}
                  {tier.saleEndsAt && " · Sales end " + new Date(tier.saleEndsAt).toLocaleString()}
                </p></li>)}
            </ul>
          </>}
        </TabsContent>
        <TabsContent value="revenue" className="space-y-4">
          {revenue.isPending && <p>Loading payouts…</p>}
          {revenue.isError && <p role="alert">Payouts could not be loaded. <Button variant="outline" onClick={() => void revenue.refetch()}>Retry</Button></p>}
          {!revenue.isError && revenue.data && <RevenuePayouts {...revenue.data} />}
        </TabsContent>
        <TabsContent value="vouchers"><VoucherManagement /></TabsContent>
        <TabsContent value="settings">
          {profile.isError && <p role="alert">Organizer profile could not be loaded.</p>}
          {profile.data && <form className="max-w-sm space-y-3" onSubmit={async event => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            setSaving(true);
            try {
              await api("/organizers/me/profile", { businessName: values.get("businessName"), contactPhone: values.get("contactPhone") }, "PUT");
              await profile.refetch();
              toast({ title: "Organizer profile saved" });
            } catch {
              toast({ title: "Could not save the organizer profile", variant: "destructive" });
            } finally {
              setSaving(false);
            }
          }}>
            <Label htmlFor="businessName">Business name</Label>
            <Input id="businessName" name="businessName" defaultValue={profile.data.businessName} required minLength={2} maxLength={120} />
            <Label htmlFor="contactPhone">Contact phone</Label>
            <Input id="contactPhone" name="contactPhone" type="tel" defaultValue={profile.data.contactPhone} maxLength={20} />
            <Button type="submit" disabled={saving}>Save settings</Button>
          </form>}
        </TabsContent>
      </Tabs>
    </main>
    <Footer />
  </div>;
}
