import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const interestPath = "/organizers/me/pro-interest";
type Interest = { interested: boolean };

export default function UpgradeToOrganizer() {
  const navigate = useNavigate();
  const { upgradeToOrganizer, user, isOrganizer, isLoading } = useAuth();
  const { toast } = useToast();
  const [businessName, setBusinessName] = useState("");
  const [busy, setBusy] = useState<"apply" | "interest" | null>(null);
  const cache = useQueryClient();
  const interestKey = ["organizer-pro-interest", user?.id];
  const interest = useQuery({
    queryKey: interestKey,
    queryFn: () => api<Interest>(interestPath),
    enabled: !!user,
  });
  const { data: counts } = useQuery({
    queryKey: ["upcoming-counts"],
    queryFn: () => api<{ events: number; organizers: number }>("/events/upcoming-counts"),
    staleTime: 60_000,
  });

  async function apply(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !user || businessName.trim().length < 2) return;
    setBusy("apply");
    try {
      await upgradeToOrganizer(businessName);
      toast({ title: "Application submitted", description: "Organiser verification is pending." });
      navigate("/organizer-dashboard");
    } catch (error) {
      toast({ title: "Could not complete setup", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  }

  async function toggleInterest() {
    if (!user || busy || !interest.data) return;
    setBusy("interest");
    try {
      await cache.cancelQueries({ queryKey: interestKey });
      const result = await api<Interest>(interestPath, { interested: !interest.data.interested }, "PUT");
      cache.setQueryData(interestKey, result);
      toast({ title: result.interested ? "You’re on the Pro waitlist" : "You’ve left the Pro waitlist" });
    } catch {
      toast({ title: "Could not update your waitlist preference", variant: "destructive" });
      void interest.refetch();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-4">Organise events with Tick3t</h1>
          <p className="text-muted-foreground">Create events, manage ticket tiers and track attendance from your dashboard.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border-primary/40">
            <CardHeader><CardTitle>Organiser account</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? <p>Checking your account…</p> : isOrganizer ? (
                <Button asChild><Link to="/organizer-dashboard">Open dashboard</Link></Button>
              ) : user ? (
                <form className="space-y-4" onSubmit={apply}>
                  <Label htmlFor="business-name">Business or organiser name</Label>
                  <Input id="business-name" autoComplete="organization" required minLength={2} maxLength={120}
                    value={businessName} onChange={event => setBusinessName(event.target.value)} />
                  <p className="text-sm text-muted-foreground">Your application will be submitted for verification.</p>
                  <Button disabled={!!busy || businessName.trim().length < 2} type="submit">
                    {busy === "apply" ? "Submitting…" : "Apply as an organiser"}
                  </Button>
                </form>
              ) : <Button asChild><Link to="/auth">Sign in to apply</Link></Button>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Organiser Pro waitlist</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Register your interest in Pro. Joining the waitlist is free and does not start a subscription.</p>
              {isLoading ? null : !user ? <Button variant="outline" asChild><Link to="/auth">Sign in to join</Link></Button>
                : interest.isError ? <Button variant="outline" onClick={() => void interest.refetch()}>Retry loading waitlist status</Button>
                : <Button variant="outline" disabled={!!busy || !interest.data} onClick={toggleInterest}>
                  {busy === "interest" ? "Saving…" : !interest.data ? "Checking status…" : interest.data.interested ? "Leave waitlist" : "Join waitlist"}
                </Button>}
            </CardContent>
          </Card>
        </div>
        {counts && counts.events > 0 && (
          <p className="text-center mt-10 text-sm text-muted-foreground">
            {counts.events.toLocaleString()} upcoming {counts.events === 1 ? "event" : "events"} from{" "}
            {counts.organizers.toLocaleString()} {counts.organizers === 1 ? "organiser" : "organisers"}
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}
