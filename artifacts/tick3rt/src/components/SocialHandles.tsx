import { useState } from "react";
import { api } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const platforms = { instagram: "Instagram", twitter: "X" } as const;
type Platform = keyof typeof platforms;
export type SocialProfile = {
  socialHandles: Partial<Record<Platform, string>>;
  primarySocial: Platform | null;
};

export function SocialHandles({ initial, reload }: { initial: SocialProfile; reload: () => void }) {
  const [profile, setProfile] = useState(initial);
  const [draft, setDraft] = useState(initial.socialHandles);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(change: { socialChange: { platform: Platform; handle: string | null } } | { primarySocial: Platform | null }) {
    setBusy(true);
    setError("");
    try {
      const saved = await api<SocialProfile>("/users/me", change, "PATCH");
      if (!saved.socialHandles) throw new Error();
      setDraft(previous => {
        const next = { ...saved.socialHandles };
        for (const key of Object.keys(platforms) as Platform[]) {
          if (("socialChange" in change && key === change.socialChange.platform)) continue;
          if (previous[key] !== profile.socialHandles[key]) next[key] = previous[key];
        }
        return next;
      });
      setProfile(saved);
    } catch {
      setError("Couldn't confirm this change. Reload to check your saved handles.");
    } finally {
      setBusy(false);
    }
  }

  return <fieldset disabled={busy} className="space-y-3 border-t pt-3">
    <legend className="font-medium">Social handles</legend>
    <p className="text-sm text-muted-foreground">Your primary handle appears on your mobile profile. Adding a handle does not verify ownership.</p>
    {(Object.keys(platforms) as Platform[]).map(platform => {
      const saved = profile.socialHandles[platform];
      const primary = profile.primarySocial === platform;
      const handle = (draft[platform] ?? "").trim().replace(/^@/, "");
      const valid = (platform === "instagram" ? /^[a-zA-Z0-9_.]{1,30}$/ : /^[a-zA-Z0-9_]{1,15}$/).test(handle);
      return <div key={platform} className="space-y-1">
        <Label htmlFor={platform}>{platforms[platform]}{primary && " (primary)"}</Label>
        <div className="flex gap-2">
          <Input id={platform} value={draft[platform] ?? ""} autoCapitalize="none" autoComplete="off"
            onChange={e => setDraft({ ...draft, [platform]: e.target.value })} />
          <Button size="sm" disabled={!valid || saved === handle}
            onClick={() => void save({ socialChange: { platform, handle } })}>Save</Button>
        </div>
        {draft[platform] && !valid && <p role="alert" className="text-sm text-destructive">
          {platform === "instagram" ? "Use up to 30 letters, numbers, periods or underscores." : "Use up to 15 letters, numbers or underscores."}
        </p>}
        {saved && <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={saved !== handle}
            onClick={() => void save({ primarySocial: primary ? null : platform })}>{primary ? "Clear primary" : "Set primary"}</Button>
          <Button size="sm" variant="ghost" onClick={() => void save({ socialChange: { platform, handle: null } })}>Remove @{saved}</Button>
        </div>}
      </div>;
    })}
    {error && <div role="alert" className="text-sm">{error} <Button variant="link" onClick={reload}>Reload</Button></div>}
  </fieldset>;
}
