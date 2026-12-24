import { StageSpotlight as Sparkles } from "../components/Tick3tIcons";
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EventCard from "@/components/EventCard";
import FollowButton from "@/components/FollowButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Calendar, MapPin, Users, TrendingUp, SlidersHorizontal, X, ChevronDown, Tag } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useFollow } from "@/contexts/FollowContext";
import { categoryLabels, eventCardDetails, getPublishedEvents } from "@/lib/publishedEvents";

const Events = () => {
  const [params] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(params.get("search") ?? "");
  const [selectedCategory, setSelectedCategory] = useState(categoryLabels[params.get("category") ?? ""] ?? "All");
  const [priceFilter, setPriceFilter] = useState("All");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const { user } = useAuth();
  const { following, state: follows } = useFollow();
  const [events, setEvents] = useState<ReturnType<typeof eventCardDetails>[]>([]);
  const [catalogueError, setCatalogueError] = useState(false);

  useEffect(() => {
    let active = true;
    getPublishedEvents().then(rows => {
      if (active) setEvents(rows.map(eventCardDetails));
    }).catch(() => {
      if (active) setCatalogueError(true);
    });
    return () => { active = false; };
  }, []);

  // Events from organisers the current user follows
  const forYouEvents = user
    ? events.filter((e) => following.includes(e.organizerId))
    : [];

  const categories = ["All", ...new Set(events.map(event => event.category))];
  const priceRanges = ["All", "Under $100", "$100 - $200", "Over $200"];

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "All" || event.category === selectedCategory;
    
    let matchesPrice = true;
    if (priceFilter !== "All") {
      if (event.saleStatus === "scheduled" || event.saleStatus === "closed") return false;
      const price = Number(event.price.replace(/[^0-9.]/g, ""));
      if (priceFilter === "Under $100") matchesPrice = price < 100;
      else if (priceFilter === "$100 - $200") matchesPrice = price >= 100 && price <= 200;
      else if (priceFilter === "Over $200") matchesPrice = price > 200;
    }
    
    const city = params.get("city")?.replace(/-/g, " ").toLowerCase();
    return matchesSearch && matchesCategory && matchesPrice && (!city || event.location.replace(/-/g, " ").toLowerCase().includes(city));
  });

  const liveEventsCount = events.length;
  const totalTicketsAvailable = events.reduce((sum, event) => sum + event.available, 0);


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <Header />
      
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {catalogueError && <p role="alert">Events could not be loaded. Please refresh to try again.</p>}
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Discover Amazing Events
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            From music festivals to tech conferences - find your perfect event experience
          </p>
        </div>

        <div className="mb-8 rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm overflow-hidden">
          <div className="grid grid-cols-3 divide-x divide-border/60">
            <div className="flex flex-col items-center justify-center gap-2 p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/10">
                <Calendar className="h-4 w-4 text-blue-500" />
              </div>
              <div className="text-2xl font-bold tracking-tight">{liveEventsCount}</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Live Events</div>
            </div>
            <div className="flex flex-col items-center justify-center gap-2 p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/10">
                <Users className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold tracking-tight">{totalTicketsAvailable.toLocaleString()}</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Tickets Available</div>
            </div>
            <div className="flex flex-col items-center justify-center gap-2 p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500/10">
                <MapPin className="h-4 w-4 text-orange-500" />
              </div>
              <div className="text-2xl font-bold tracking-tight">{new Set(events.map(event => event.locationCity).filter(Boolean)).size}</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Cities</div>
            </div>
          </div>
        </div>


        <div className="mb-8 space-y-3">
          {/* Search bar with filter button */}
          <div className="group relative">
            <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-r from-blue-500/30 via-indigo-500/20 to-purple-500/30 opacity-0 blur-md transition-opacity duration-300 group-focus-within:opacity-100" />
            <div className="relative flex items-center gap-2 rounded-2xl border border-border/60 bg-card/80 px-4 py-2 shadow-sm backdrop-blur-sm transition-all focus-within:border-primary/40 focus-within:shadow-md">
              <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
              <Input
                placeholder="Search events, artists, or venues…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-11 flex-1 border-0 bg-transparent text-base placeholder:text-muted-foreground/70 focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 ${
                  isFilterOpen
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
                aria-label="Toggle filters"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span className="hidden sm:inline">Filters</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isFilterOpen ? "rotate-180" : ""}`} />
                {(selectedCategory !== "All" || priceFilter !== "All") && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                    {(selectedCategory !== "All" ? 1 : 0) + (priceFilter !== "All" ? 1 : 0)}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Active filter chips */}
          {(selectedCategory !== "All" || priceFilter !== "All") && (
            <div className="flex flex-wrap items-center gap-2">
              {selectedCategory !== "All" && (
                <button
                  onClick={() => setSelectedCategory("All")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
                >
                  <Tag className="h-3 w-3" />
                  {selectedCategory}
                  <X className="h-3 w-3" />
                </button>
              )}
              {priceFilter !== "All" && (
                <button
                  onClick={() => setPriceFilter("All")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  {priceFilter}
                  <X className="h-3 w-3" />
                </button>
              )}
              <button
                onClick={() => { setSelectedCategory("All"); setPriceFilter("All"); }}
                className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Filter card */}
          {isFilterOpen && (
            <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-lg backdrop-blur-sm">
              <div className="p-5 space-y-5">
                {/* Category filter */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-foreground">Category</h3>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((category) => {
                      const active = selectedCategory === category;
                      return (
                        <button
                          key={category}
                          onClick={() => setSelectedCategory(category)}
                          className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                            active
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "bg-muted/50 text-muted-foreground ring-1 ring-border/60 hover:bg-muted hover:text-foreground"
                          }`}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-border/60" />

                {/* Price filter */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-foreground">Price Range</h3>
                  <div className="flex flex-wrap gap-2">
                    {priceRanges.map((range) => {
                      const active = priceFilter === range;
                      return (
                        <button
                          key={range}
                          onClick={() => setPriceFilter(range)}
                          className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                            active
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "bg-muted/50 text-muted-foreground ring-1 ring-border/60 hover:bg-muted hover:text-foreground"
                          }`}
                        >
                          {range}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>


        {/* "For You" section — shown when user follows at least one organiser */}
        {follows.status === "error" && <button onClick={follows.retry}>Retry followed organizers</button>}
        {forYouEvents.length > 0 && (
          <div className="mb-8 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <h2 className="font-semibold text-base">Events for you</h2>
                <Badge variant="secondary" className="text-xs">
                  {following.length} organiser{following.length !== 1 ? "s" : ""} followed
                </Badge>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {forYouEvents.map((event) => {
                const organizerName = event.organizer;
                return (
                  <Link key={event.id} to={`/event/${event.id}`} className="block group">
                    <div className="relative overflow-hidden rounded-xl border bg-card shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
                      <div className="relative h-32 overflow-hidden">
                        {event.image ? <img
                          src={event.image}
                          alt={event.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        /> : <div aria-hidden="true" className="w-full h-full bg-gradient-to-br from-primary to-slate-900" />}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between">
                          <p className="text-xs text-white/80 truncate">{event.date}</p>
                          {event.available === 0 && event.saleStatus !== "scheduled" && event.saleStatus !== "closed" && (
                            <Badge className="bg-red-500/90 text-white text-[10px] shrink-0">Sold out</Badge>
                          )}
                        </div>
                      </div>
                      <div className="p-3 space-y-1">
                        <p className="font-semibold text-sm leading-snug line-clamp-2">{event.title}</p>
                        <p className="text-xs text-muted-foreground truncate">📍 {event.location}</p>
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5">
                            <div className="h-4 w-4 rounded-full bg-primary/20 flex items-center justify-center">
                              <span className="text-[8px] font-bold text-primary">
                                {organizerName.charAt(0) || "?"}
                              </span>
                            </div>
                            <span className="text-[11px] text-muted-foreground truncate max-w-[100px]">
                              {organizerName}
                            </span>
                          </div>
                          <FollowButton organizerId={event.organizerId} variant="pill" className="scale-90 origin-right" />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="border-t border-border/50" />
          </div>
        )}

        {/* Events Grid - 2 cards per row on mobile, 3 on desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-8">
          {filteredEvents.map((event) => (
            <EventCard key={event.id} {...event} />
          ))}
        </div>

        {filteredEvents.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-xl text-muted-foreground mb-4">No events match your search</p>
            <p className="text-muted-foreground">Try adjusting your filters or search terms</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Events;
