import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type Key = { id: string; name: string; isActive: boolean; createdAt: string };

export default function DeveloperPortal() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [issued, setIssued] = useState<{ key: string; userId: string }>();
  const [busy, setBusy] = useState(false);
  const keys = useQuery({
    queryKey: ["developer-keys", user?.id], enabled: !!user,
    queryFn: () => api<Key[]>("/developer/api-keys"),
  });

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!user || !name.trim()) return;
    setBusy(true);
    try {
      const result = await api<{ rawKey: string }>("/developer/api-keys", { name: name.trim() });
      setIssued({ key: result.rawKey, userId: user.id });
      setName("");
      await keys.refetch();
    } catch {
      toast({ title: "Could not create the API key", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    try {
      await api(`/developer/api-keys/${encodeURIComponent(id)}`, undefined, "DELETE");
      await keys.refetch();
    } catch {
      toast({ title: "Could not revoke the API key", variant: "destructive" });
    }
  }

  return <div className="min-h-screen bg-background">
    <Header />
    <main className="container mx-auto space-y-6 px-4 py-10">
      <h1 className="text-3xl font-bold">Developer portal</h1>
      <Card className="max-w-xl">
        <CardHeader><CardTitle>API keys</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {!user ? <Button asChild><Link to="/auth">Sign in to manage API keys</Link></Button> : <>
            {keys.isPending && <p>Loading API keys…</p>}
            {keys.isError && <p role="alert">API keys could not be loaded.</p>}
            {keys.data && <ul className="divide-y">
              {keys.data.map(key => <li key={key.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{key.name} · {key.isActive ? "Active" : "Revoked"}</span>
                {key.isActive && <Button variant="outline" size="sm" onClick={() => void revoke(key.id)}>Revoke</Button>}
              </li>)}
            </ul>}
            <form className="space-y-2" onSubmit={create}>
              <Label htmlFor="key-name">Key name</Label>
              <Input id="key-name" value={name} onChange={event => setName(event.target.value)} required maxLength={80} />
              <Button type="submit" disabled={busy}>Create API key</Button>
            </form>
            {issued?.userId === user.id && <div className="space-y-2">
              <p className="text-sm">Copy this key now. It is shown once.</p>
              <Input aria-label="New API key" readOnly value={issued.key} />
              <Button variant="outline" onClick={() => setIssued(undefined)}>Done</Button>
            </div>}
          </>}
        </CardContent>
      </Card>
      <p className="text-muted-foreground">Social-platform gating and webhook setup are currently unavailable in the portal.</p>
    </main>
    <Footer />
  </div>;
}
