import { useQuery } from "@tanstack/react-query";
import { eventCardDetails, getPublishedEvents } from "@/lib/publishedEvents";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import EventCard from "./EventCard";
import { Link } from "react-router-dom";
import { Clock, Calendar } from "lucide-react";

const FeaturedEvents = () => {
  const { data, isError: loadFailed } = useQuery({ queryKey: ["published-events"], queryFn: getPublishedEvents });
  const events = (data ?? []).map(eventCardDetails);

  const almostGone = events.filter(e => e.available > 0 && e.available * 10 <= (e.activeCapacity ?? e.total) * 3);
  const allAvailable = events.filter(e => e.available > 0);
  if (!loadFailed && !allAvailable.length) return null;

  return (
    <section className="py-12 bg-muted/30">
      <div className="container mx-auto px-4">

        {loadFailed && <p role="alert">Events could not be loaded.</p>}
        {/* Almost Sold Out */}
        {almostGone.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-5">
              <Clock className="h-5 w-5 text-red-500" />
              <h2 className="text-xl font-bold text-foreground">Almost Sold Out</h2>
              <Badge variant="destructive" className="text-xs">Limited</Badge>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {almostGone.map((event) => (
                <div key={event.id} className="relative">
                  <EventCard {...event} />
                  <Badge className="absolute -top-2 -right-2 bg-red-500 text-white text-xs z-10">
                    {event.available} left
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* All Events */}
        {allAvailable.length > 0 && <div className="mb-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-foreground">Upcoming Events</h2>
            <Link to="/events">
              <Button variant="outline" size="sm" className="text-xs">
                View All
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {allAvailable.map((event) => (
              <EventCard key={event.id} {...event} />
            ))}
          </div>
        </div>}

        {/* Simple CTA */}
        <div className="text-center pt-4">
          <Link to="/events">
            <Button size="lg" className="rounded-full px-8">
              <Calendar className="mr-2 h-4 w-4" />
              See All Events
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedEvents;
