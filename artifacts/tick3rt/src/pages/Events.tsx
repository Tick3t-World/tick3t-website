import { StageSpotlight as Sparkles } from "../components/Tick3tIcons";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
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
import { MOCK_ORGANIZERS } from "@/data/mockOrganizers";
import { getPublishedEvents } from "@/lib/publishedEvents";

const Events = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [priceFilter, setPriceFilter] = useState("All");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const { user } = useAuth();
  const { following, clearUnread } = useFollow();
  const [publishedEvents, setPublishedEvents] = useState<Array<{
    id: string;
    organizerId: string;
    title: string;
    date: string;
    location: string;
    price: string;
    image: string;
    attendees: number;
    category: string;
    available: number;
    total: number;
  }>>([]);

  useEffect(() => {
    let active = true;
    void getPublishedEvents().then((serverEvents) => {
      if (!active) return;
      setPublishedEvents(serverEvents.map((event) => ({
      id: event.id,
      organizerId: event.organizerId,
      title: event.title,
      date: `${event.date} • ${event.time}`,
      location: event.location,
      price: `${event.currency === "USD" ? "$" : `${event.currency} `}${event.price}`,
      image: event.image,
      attendees: event.attendees,
      category: event.category,
      available: event.available,
      total: event.total,
      })));
    }).catch(() => {
      if (active) setPublishedEvents([]);
    });
    return () => {
      active = false;
    };
  }, []);

  // Clear unread notification when user lands on events page with follows
  useEffect(() => {
    if (following.length > 0) clearUnread();
  }, []);

  const mockEvents = [
    {
      id: "1",
      organizerId: "org-bass",
      title: "Bass Drop Festival 2024",
      date: "March 15, 2024 • 9:00 PM",
      location: "Miami Beach Arena",
      price: "$120",
      image: "https://images.unsplash.com/photo-1470813740244-df37b8c1edcb?w=400&h=300&fit=crop",
      attendees: 2500,
      category: "Music Festival",
      available: 150,
      total: 500
    },
    {
      id: "2",
      organizerId: "org-digitalart",
      title: "Digital Art Rave",
      date: "March 22, 2024 • 10:00 PM",
      location: "Brooklyn Warehouse, NYC",
      price: "$48",
      image: "https://images.unsplash.com/photo-1500673922987-e212871fec22?w=400&h=300&fit=crop",
      attendees: 800,
      category: "Art & Culture",
      available: 0,
      total: 200
    },
    {
      id: "3",
      organizerId: "org-techevents",
      title: "Tech Innovation Summit",
      date: "March 28, 2024 • 9:00 AM",
      location: "Silicon Valley Convention Center",
      price: "$240",
      image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&h=300&fit=crop",
      attendees: 1200,
      category: "Tech & Networking",
      available: 300,
      total: 400
    },
    {
      id: "4",
      organizerId: "org-gaming",
      title: "Gaming Championship",
      date: "April 5, 2024 • 2:00 PM",
      location: "Los Angeles Arena",
      price: "$72",
      image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=300&fit=crop",
      attendees: 5000,
      category: "Gaming",
      available: 800,
      total: 1000
    },
    {
      id: "5",
      organizerId: "org-beach",
      title: "Beach Party Sunset",
      date: "April 12, 2024 • 6:00 PM",
      location: "Malibu Beach Club",
      price: "$60",
      image: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400&h=300&fit=crop",
      attendees: 300,
      category: "Beach Party",
      available: 50,
      total: 150
    },
    {
      id: "6",
      organizerId: "org-fashion",
      title: "Fashion Week Gala",
      date: "April 20, 2024 • 8:00 PM",
      location: "Manhattan Design Center",
      price: "$360",
      image: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=300&fit=crop",
      attendees: 600,
      category: "Fashion",
      available: 25,
      total: 100
    }
  ];
  const events = [
    ...publishedEvents,
    ...mockEvents.filter(
      (mockEvent) => !publishedEvents.some((event) => event.id === mockEvent.id),
    ),
  ];

  // Events from organisers the current user follows
  const forYouEvents = user
    ? events.filter((e) => following.includes(e.organizerId))
    : [];

  const categories = ["All", "Music Festival", "Art & Culture", "Tech & Networking", "Gaming", "Beach Party", "Fashion"];
  const priceRanges = ["All", "Under $100", "$100 - $200", "Over $200"];

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "All" || event.category === selectedCategory;
    
    let matchesPrice = true;
    if (priceFilter !== "All") {
      const price = parseFloat(event.price.replace("$", ""));
      if (priceFilter === "Under $100") matchesPrice = price < 100;
      else if (priceFilter === "$100 - $200") matchesPrice = price >= 100 && price <= 200;
      else if (priceFilter === "Over $200") matchesPrice = price > 200;
    }
    
    return matchesSearch && matchesCategory && matchesPrice;
  });

  const liveEventsCount = events.length;
  const totalTicketsAvailable = events.reduce((sum, event) => sum + event.available, 0);
  const totalRevenue = events.reduce((sum, event) => sum + (parseFloat(event.price.replace("$", "")) * (event.total - event.available)), 0).toFixed(0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <Header />
      
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
              <div className="text-2xl font-bold tracking-tight">6</div>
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
                const org = MOCK_ORGANIZERS[event.organizerId];
                return (
                  <Link key={event.id} to={`/event/${event.id}`} className="block group">
                    <div className="relative overflow-hidden rounded-xl border bg-card shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
                      <div className="relative h-32 overflow-hidden">
                        <img
                          src={event.image}
                          alt={event.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between">
                          <p className="text-xs text-white/80 truncate">{event.date}</p>
                          {event.available === 0 && (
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
                                {org?.name.charAt(0) ?? "?"}
                              </span>
                            </div>
                            <span className="text-[11px] text-muted-foreground truncate max-w-[100px]">
                              {org?.name ?? "Unknown"}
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
