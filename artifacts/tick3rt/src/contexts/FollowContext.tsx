import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type FollowedOrganizer = { id: string; name: string | null; logo: string | null; verified: boolean; followerCount: number };

interface FollowActions {
  following: string[];
  organizers: FollowedOrganizer[];
  isFollowing: (orgId: string) => boolean;
  follow: (orgId: string) => void;
  unfollow: (orgId: string) => void;
}

const FollowContext = createContext<FollowActions | null>(null);

export function FollowProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <AccountFollows key={user?.id ?? "guest"} signedIn={!!user}>{children}</AccountFollows>;
}

function AccountFollows({ children, signedIn }: { children: ReactNode; signedIn: boolean }) {
  const [organizers, setOrganizers] = useState<FollowedOrganizer[]>([]);
  const { toast } = useToast();
  const reload = useCallback(() => api<FollowedOrganizer[]>("/users/me/following"), []);
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    reload().then(rows => { if (active) setOrganizers(rows); }).catch(() => {});
    return () => { active = false; };
  }, [signedIn, reload]);

  function changeFollow(id: string, method: "PUT" | "DELETE") {
    if (!signedIn) return;
    api(`/users/me/following/${encodeURIComponent(id)}`, undefined, method)
      .then(reload)
      .then(setOrganizers)
      .catch(() => toast({ title: "Could not update followed organizers", variant: "destructive" }));
  }

  const following = organizers.map(organizer => organizer.id);
  return <FollowContext.Provider value={{
    following, organizers, isFollowing: id => following.includes(id),
    follow: id => changeFollow(id, "PUT"), unfollow: id => changeFollow(id, "DELETE"),
  }}>{children}</FollowContext.Provider>;
}

export function useFollow() {
  const context = useContext(FollowContext);
  if (!context) throw new Error("FollowProvider is required");
  return context;
}
