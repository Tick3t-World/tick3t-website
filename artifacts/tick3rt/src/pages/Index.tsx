
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/contexts/AuthContext";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import CategoryBrowser from "@/components/CategoryBrowser";
import FeaturedEvents from "@/components/FeaturedEvents";
import Footer from "@/components/Footer";
import DraftEventBanner from "@/components/DraftEventBanner";
import { useAuth } from "@/contexts/AuthContext";

type Place = { id: string; city: string; country: string };
type ExternalEvent = { id: string; title: string; url: string; when: string; venue: string; image: string | null; startsAt: string };
function ExternalDiscovery() {
  const [selected, setSelected] = useState("");
  const places = useQuery({ queryKey: ["external-discovery-places"], queryFn: () => api<{places: Place[]}>("/discovery/places"), staleTime: 600000, retry: false });
  const rows = places.data?.places ?? [];
  const place = rows.find(p => p.id === selected) ?? rows[0];
  const feed = useQuery({ queryKey: ["external-discovery-events", place?.id], enabled: !!place, retry: false, staleTime: 600000, queryFn: () => api<{status: "ready" | "unavailable"; events: ExternalEvent[]}>("/discovery/external-events?place=" + encodeURIComponent(place!.id)) });
  if (!place) return null;
  const events = (feed.data?.events ?? []).filter(e => Date.parse(e.startsAt) > Date.now());
  return <section className="container mx-auto px-4 py-8">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h2 className="text-xl font-bold">What's happening nearby</h2>
      <select aria-label="Discovery location" className="rounded-md border bg-background p-2 text-sm" value={place.id} onChange={e => setSelected(e.target.value)}>
        {rows.map(p => <option key={p.id} value={p.id}>{p.city}, {p.country}</option>)}
      </select>
    </div>
    {feed.isLoading ? <p role="status">Loading local events…</p> : feed.isError || feed.data?.status === "unavailable" ? <p role="status">Local discovery is temporarily unavailable. <button className="underline" onClick={() => feed.refetch()}>Retry</button></p> : !events.length ? <p className="text-muted-foreground">No upcoming external events found for this location.</p> : <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {events.map(e => <a key={e.id} href={e.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg border bg-card">
        {e.image && <img loading="lazy" src={e.image} alt="" className="aspect-video w-full object-cover" />}
        <div className="p-3"><p className="text-xs text-muted-foreground">External listing</p><h3 className="font-semibold line-clamp-2">{e.title}</h3><p className="text-xs text-muted-foreground mt-1">{e.when} · {e.venue}</p><p className="text-sm text-primary mt-2">View on AllEvents ↗</p></div>
      </a>)}
    </div>}
    <p className="mt-3 text-xs text-muted-foreground">Data from <a href="https://allevents.in" target="_blank" rel="noopener noreferrer" className="underline">AllEvents</a>. Tickets are not sold by Tick3t for these listings.</p>
  </section>;
}

const Index = () => {
  const { isOrganizer } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      {isOrganizer && (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <DraftEventBanner />
        </div>
      )}
      <Hero />
      <nav aria-label="Explore Tick3t" className="container mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3 px-4 pt-6">
        {[
          { title: "Make plans", label: "Discover events", to: "/events" },
          { title: "Give an experience", label: "Gift cards & vouchers", to: "/marketplace/gift-cards-vouchers" },
          { title: "Bring people together", label: "Become an organizer", to: isOrganizer ? "/organizer-dashboard" : "/upgrade-to-organizer" },
        ].map(item => <Link key={item.to} to={item.to} className="group flex items-center justify-between rounded-lg border border-border bg-card p-4 hover:border-primary transition-colors">
          <div><p className="text-lg font-semibold">{item.title}</p><p className="text-sm text-muted-foreground">{item.label}</p></div><span aria-hidden="true" className="text-primary text-lg">↗</span>
        </Link>)}
      </nav>
      <CategoryBrowser />
      <ExternalDiscovery />
      <FeaturedEvents />
      <Footer />
    </div>
  );
};

export default Index;
