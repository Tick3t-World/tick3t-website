
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Calendar, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getPublishedEvents } from "@/lib/publishedEvents";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Hero = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("all");
  const [currentSlide, setCurrentSlide] = useState(0);
  const { data = [] } = useQuery({ queryKey: ["published-events"], queryFn: getPublishedEvents });
  const cities = [
    { value: "all", label: "All Cities" },
    ...Array.from(new Set(data.map(event => event.locationCity?.trim()).filter((city): city is string => !!city)))
      .sort().map(city => ({ value: city, label: city })),
  ];
  const featuredEvents = data.filter(event => event.featured && (selectedCity === "all" || event.locationCity === selectedCity)).slice(0, 5);
  const slideCount = featuredEvents.length + 2;

  useEffect(() => {
    if (slideCount < 2) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slideCount);
    }, 6000);
    return () => clearInterval(timer);
  }, [slideCount]);
  useEffect(() => setCurrentSlide(0), [selectedCity, slideCount]);

  const event = featuredEvents[currentSlide];

  const goNext = () => setCurrentSlide((prev) => (prev + 1) % slideCount);
  const goPrev = () => setCurrentSlide((prev) => (prev - 1 + slideCount) % slideCount);

  const params = new URLSearchParams();
  if (searchQuery.trim()) params.set("search", searchQuery.trim());
  if (selectedCity !== "all") params.set("city", selectedCity);
  const searchUrl = `/events?${params}`;

  return (
    <section className="relative w-full min-h-[440px] md:min-h-[560px] flex flex-col bg-slate-950">
      {currentSlide === featuredEvents.length + 1 && <div aria-hidden="true" className="pointer-events-none absolute right-8 top-32 hidden md:flex h-44 w-72 -rotate-6 flex-col justify-between rounded-2xl border border-sky-400/60 bg-sky-950 p-6 text-white shadow-2xl lg:right-[12%]">
        <span className="text-2xl font-bold tracking-tight">Tick3t</span>
        <span className="text-xs uppercase tracking-[0.25em] text-sky-200">Gift card</span>
      </div>}
      {/* Background Image */}
      {featuredEvents.map((ev, i) => (
        <div
          key={ev.id}
          className={`absolute inset-0 transition-opacity duration-700 ${i === currentSlide ? "opacity-100" : "opacity-0"}`}
        >
          {ev.image ? <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" /> : <div aria-hidden="true" className="w-full h-full bg-gradient-to-br from-primary to-slate-900" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/30" />
        </div>
      ))}

      {/* Search Bar + City Selector */}
      <div className="relative z-20 pt-6 px-4">
        <div className="max-w-2xl mx-auto space-y-3">
          <div className="flex items-center bg-white/10 backdrop-blur-md rounded-full border border-white/20 px-4 py-2">
            <Search className="h-5 w-5 text-white/70 mr-3 flex-shrink-0" />
            <Input
              type="text"
              placeholder="Search events, artists, or venues..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 border-0 bg-transparent text-white placeholder-white/50 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm"
            />
            <Link to={searchUrl}>
              <Button size="sm" className="rounded-full bg-white text-black hover:bg-white/90 text-xs px-5">
                Search
              </Button>
            </Link>
          </div>
          {/* City selector */}
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20 px-3 py-1.5">
              <MapPin className="h-4 w-4 text-white/70" />
              <Select value={selectedCity} onValueChange={setSelectedCity}>
                <SelectTrigger className="border-0 bg-transparent text-white text-sm h-auto p-0 focus:ring-0 w-auto gap-1 [&>svg]:text-white/70">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((city) => (
                    <SelectItem key={city.value} value={city.value}>
                      {city.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Event Content */}
      {event ? <div className="relative z-10 mt-auto px-4 pb-8 md:pb-12">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <Badge className="bg-green-500/90 text-white border-0 text-xs">
              <span className="relative flex h-2 w-2 mr-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
              </span>
              Featured Event
            </Badge>
            <Badge variant="outline" className="border-white/30 text-white/80 text-xs uppercase tracking-wider">
              {event.category}
            </Badge>
          </div>

          <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white mb-3 leading-tight">
            {event.title}
          </h1>

          <p className="text-white/70 text-sm md:text-base max-w-2xl mb-5 leading-relaxed">
            {event.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-white/80 text-sm mb-6">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span className="font-medium">{event.date}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>{event.time}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span>{event.location}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to={`/event/${event.id}`}>
              <Button size="lg" className="bg-white text-black hover:bg-white/90 rounded-full px-8 font-semibold">
                Get Tickets
              </Button>
            </Link>
            <Link to="/events">
              <Button size="lg" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white rounded-full px-8">
                Browse Events
              </Button>
            </Link>
          </div>
        </div>

        </div> : <div className="relative z-10 mt-auto container mx-auto px-4 pt-10 pb-6 text-white">
        <p className="mb-3 text-sm font-medium uppercase tracking-widest text-sky-300">{currentSlide === featuredEvents.length + 1 ? "Tick3t gifts" : "Discover · Experience · Gift"}</p>
        <h1 className="text-4xl font-bold md:text-6xl max-w-xl">{currentSlide === featuredEvents.length + 1 ? "Give an experience." : "Life happens live."}</h1>
        <p className="mt-3 max-w-lg text-white/75">{currentSlide === featuredEvents.length + 1 ? "Explore gift cards and vouchers." : "Find your next experience or bring your own event to life."}</p>
        <div className="mt-5 flex flex-wrap gap-3"><Button asChild><Link to={currentSlide === featuredEvents.length + 1 ? "/marketplace/gift-cards-vouchers" : "/events"}>{currentSlide === featuredEvents.length + 1 ? "Explore gift cards" : "Browse events"}</Link></Button></div>
      </div>}
      <div className="relative z-10 px-4 pb-6">
        {/* Slide Controls */}
        {slideCount > 1 && <div className="max-w-4xl mx-auto flex items-center justify-between mt-8">
          <div className="flex items-center gap-3">
            <button aria-label="Previous slide" onClick={goPrev} className="p-2 rounded-full border border-white/20 text-white/60 hover:text-white hover:border-white/40 transition-colors">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button aria-label="Next slide" onClick={goNext} className="p-2 rounded-full border border-white/20 text-white/60 hover:text-white hover:border-white/40 transition-colors">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {Array.from({ length: slideCount }, (_, i) => (
              <button
                key={i}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setCurrentSlide(i)}
                className={`transition-all duration-300 rounded-full ${i === currentSlide ? "w-8 h-2 bg-white" : "w-2 h-2 bg-white/40 hover:bg-white/60"}`}
              />
            ))}
            <span className="text-white/50 text-sm ml-3 font-mono">
              {String(currentSlide + 1).padStart(2, "0")} / {String(slideCount).padStart(2, "0")}
            </span>
          </div>
        </div>}
      </div>
    </section>
  );
};

export default Hero;
