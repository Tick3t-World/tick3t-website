import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

import { SocialHandles, type SocialProfile } from "./SocialHandles";

const defaults = { events: true, resale: true, transfers: true, marketing: false };
const labels = { events: "Event updates", resale: "Marketplace activity", transfers: "Ticket transfers", marketing: "Promotions" };

export default function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [prefs, setPrefs] = useState<typeof defaults>();
  const [busy, setBusy] = useState(false);

  const [social, setSocial] = useState<SocialProfile>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const reload = () => retry(n => n + 1);

  useEffect(() => {
    setSocial(undefined);
    setFailed(false);
    setPrefs(undefined);
    if (!open || !user) return;
    let active = true;
    api<{ profile?: SocialProfile & { notificationPreferences?: Partial<typeof defaults> } }>("/users/me").then(account => {
      if (!active) return;
      if (!account.profile?.socialHandles) throw new Error();
      setSocial(account.profile);
      setPrefs({ ...defaults, ...account.profile.notificationPreferences });
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [open, user?.id, attempt]);

  async function updatePrefs(key: keyof typeof defaults, enabled: boolean) {
    if (!prefs) return;
    const next = { ...prefs, [key]: enabled };
    setBusy(true);
    try {
      await api("/users/me", { notificationPreferences: next }, "PATCH");
      setPrefs(next);
      void queryClient.invalidateQueries({ queryKey: ["inbox", user?.id] });
    } catch {
      toast({ title: "Could not update notification preferences", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!user) return;
    try {
      await api("/auth/forgot-password", { email: user.email });
      toast({ title: "Password reset requested", description: "Check your account email for the reset link." });
    } catch {
      toast({ title: "Could not request a password reset", variant: "destructive" });
    }
  }

  return <Dialog open={open} onOpenChange={next => { if (!next) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Account settings</DialogTitle></DialogHeader>
      {prefs ? <div className="space-y-3">
        {(Object.keys(labels) as (keyof typeof labels)[]).map(key => <div className="flex items-center justify-between" key={key}>
          <Label htmlFor={`pref-${key}`}>{labels[key]}</Label>
          <Switch id={`pref-${key}`} disabled={busy} checked={prefs[key]} onCheckedChange={checked => void updatePrefs(key, checked)} />
        </div>)}
      </div> : failed ? <div role="alert">Settings unavailable. <Button onClick={reload}>Retry</Button></div> : <p>Loading settings…</p>}
      {social && <SocialHandles initial={social} reload={reload} />}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void resetPassword()}>Send password reset email</Button>
        <Button variant="outline" onClick={() => { onClose(); logout(); navigate("/"); }}>Sign out</Button>
      </div>
    </DialogContent>
  </Dialog>;
}
