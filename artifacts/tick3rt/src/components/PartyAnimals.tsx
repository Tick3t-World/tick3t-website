import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type PartyEvent = { id: string; title: string; startsAt: string };
type PartyAccount = {
  friends: { id: string; name: string; events: PartyEvent[] }[];
  shareableEvents: (PartyEvent & { shared: boolean })[];
};
type Invite = { code: string; expiresAt: string };

const path = "/users/me/party-animals";

export default function PartyAnimals() {
  const { user } = useAuth();
  return user ? <AccountPartyAnimals key={user.id} userId={user.id} /> : null;
}

function AccountPartyAnimals({ userId }: { userId: string }) {
  const { toast } = useToast();
  const [invite, setInvite] = useState<Invite>();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const party = useQuery({ queryKey: ["party-animals", userId], queryFn: () => api<PartyAccount>(path) });

  async function change(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      await party.refetch();
    } catch (error) {
      toast({ title: "Could not update Party Animals", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  return <Card className="mb-8">
    <CardHeader><CardTitle>Party Animals</CardTitle></CardHeader>
    <CardContent className="space-y-5">
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Connect with friends to share the events you choose.</p>
        <Button variant="outline" disabled={busy} onClick={() => void change(async () => {
          setInvite(await api<Invite>(path + "/invites", {}));
        })}>Create friend invite</Button>
        {invite && <div className="space-y-2">
          <Label htmlFor="party-invite">Your single-use invite code</Label>
          <div className="flex gap-2">
            <Input id="party-invite" value={invite.code} readOnly />
            <Button variant="outline" onClick={() => void navigator.clipboard.writeText(invite.code)
              .then(() => toast({ title: "Invite copied" }))
              .catch(() => toast({ title: "Select the invite code to copy it" }))}>Copy</Button>
          </div>
          <p className="text-xs text-muted-foreground">Expires {new Date(invite.expiresAt).toLocaleString()}.</p>
        </div>}
        <form className="space-y-2" onSubmit={event => {
          event.preventDefault();
          void change(async () => {
            await api(path + "/accept", { code: code.trim() });
            setCode("");
          });
        }}>
          <Label htmlFor="party-redeem">Friend's invite code</Label>
          <div className="flex gap-2">
            <Input id="party-redeem" autoComplete="off" maxLength={32} value={code} onChange={event => setCode(event.target.value)} />
            <Button type="submit" disabled={busy || code.trim().length !== 24}>Connect</Button>
          </div>
        </form>
      </div>
      {party.isPending && <p>Loading friends and events…</p>}
      {party.isError && <p role="alert">Party Animals could not be loaded. <Button variant="link" onClick={() => void party.refetch()}>Retry</Button></p>}
      {party.data && <>
        <section className="space-y-2">
          <h3 className="font-semibold">Friends</h3>
          {!party.data.friends.length && <p className="text-sm text-muted-foreground">No friends connected yet.</p>}
          {party.data.friends.map(friend => <div key={friend.id} className="rounded-lg border p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">{friend.name}</p>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => {
                if (window.confirm(`Disconnect from ${friend.name}?`)) {
                  void change(() => api(path + "/friends/" + encodeURIComponent(friend.id), undefined, "DELETE"));
                }
              }}>Disconnect</Button>
            </div>
            {!friend.events.length && <p className="text-sm text-muted-foreground">No events shared.</p>}
            <ul className="space-y-1 text-sm">
              {friend.events.map(event => <li key={event.id}><Link className="underline" to={`/event/${event.id}`}>{event.title}</Link></li>)}
            </ul>
          </div>)}
        </section>
        <section className="space-y-2">
          <h3 className="font-semibold">Share your events</h3>
          {!party.data.shareableEvents.length && <p className="text-sm text-muted-foreground">No eligible events in your Vault.</p>}
          {party.data.shareableEvents.map(event => <div key={event.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Link className="text-sm underline" to={`/event/${event.id}`}>{event.title}</Link>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => void change(() => (
              api(path + "/events/" + encodeURIComponent(event.id), undefined, event.shared ? "DELETE" : "PUT")
            ))}>{event.shared ? "Stop sharing" : "Share with friends"}</Button>
          </div>)}
        </section>
      </>}
    </CardContent>
  </Card>;
}
