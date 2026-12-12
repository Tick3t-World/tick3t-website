import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { loadOrganizerEvents } from "@/lib/organizerEvents";

export default function OrganizerVault() {
  const { user } = useAuth();
  const { data, isError, isPending } = useQuery({
    queryKey: ["organizer-events", user?.id],
    queryFn: loadOrganizerEvents,
    enabled: !!user,
  });

  return <div className="space-y-4">
    <h1 className="text-3xl font-bold">Ticket inventory</h1>
    {isPending && <p>Loading ticket inventories…</p>}
    {isError && <p role="alert">Ticket inventories could not be loaded.</p>}
    {data && !data.length && <p>No events yet.</p>}
    {data?.map(event => <Card key={event.id}><CardContent className="space-y-2 p-4">
      <h2 className="font-semibold">{event.title}</h2>
      <p className="text-sm text-muted-foreground">{event.status} · {new Date(event.startsAt).toLocaleDateString()}</p>
      <ul className="space-y-1">
        {event.ticketTiers.map(tier => <li key={tier.id}>{tier.name} · {tier.remainingSupply} of {tier.totalSupply} available</li>)}
      </ul>
      <Button asChild variant="outline"><Link to={`/organizer-dashboard?tab=analytics&event=${event.id}`}>View event analytics</Link></Button>
    </CardContent></Card>)}
  </div>;
}
