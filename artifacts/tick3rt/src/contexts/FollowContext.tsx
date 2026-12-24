import { createContext, useContext, type ReactNode } from "react";
import { useAccountList, type ListState } from "./useAccountList";
import { api, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type FollowedOrganizer = { id: string; name: string | null; logo: string | null; verified: boolean; followerCount: number };

interface FollowActions {
  state: ListState;
  following: string[];
  organizers: FollowedOrganizer[];
  isFollowing: (orgId: string) => boolean;
  follow: (orgId: string) => void;
  unfollow: (orgId: string) => void;
}

const FollowContext = createContext<FollowActions | null>(null);

export function FollowProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <AccountFollows key={user?.id ?? "guest"} account={user?.id}>{children}</AccountFollows>;
}

function AccountFollows({ children, account }: { children: ReactNode; account?: string }) {
  const { rows: organizers, state, change } = useAccountList<FollowedOrganizer>(
    account, "/users/me/following", row => !!row.id,
  );
  const { toast } = useToast();
  function changeFollow(id: string, method: "PUT" | "DELETE") {
    if (!account) return;
    void change(() => api(`/users/me/following/${encodeURIComponent(id)}`, undefined, method))
      .catch(() => toast({ title: "Could not confirm follow status", variant: "destructive" }));
  }

  const following = organizers.map(organizer => organizer.id);
  return <FollowContext.Provider value={{
    state, following, organizers, isFollowing: id => following.includes(id),
    follow: id => changeFollow(id, "PUT"), unfollow: id => changeFollow(id, "DELETE"),
  }}>{children}</FollowContext.Provider>;
}

export function useFollow() {
  const context = useContext(FollowContext);
  if (!context) throw new Error("FollowProvider is required");
  return context;
}
