import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Bell, X } from "lucide-react";
import { api } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Notice = { id: string; title: string; body: string; createdAt: string; readAt: string | null };
type Page = { notifications: Notice[]; unreadCount: number; page: number; hasMore: boolean };
const path = "/users/me/notifications";

export default function NotificationBell({ account }: { account: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const inbox = useInfiniteQuery({
    queryKey: ["inbox", account],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api<Page>(path + "?limit=50&page=" + pageParam),
    getNextPageParam: page => page.hasMore ? page.page + 1 : undefined,
    refetchInterval: 60000, refetchOnWindowFocus: "always", retry: false, gcTime: 0,
  });
  const rows = [...new Map(inbox.data?.pages.flatMap(page => page.notifications.map(row => [row.id, row] as const))).values()];
  const unread = inbox.data?.pages[0]?.unreadCount ?? 0;

  async function change(action: "read" | "dismiss", ids: string[]) {
    if (!ids.length || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      for (let i = 0; i < ids.length; i += 100) {
        await api(path + "/batch", { action, ids: ids.slice(i, i + 100) });
      }
    } catch { setFailed(true); }
    finally {
      await inbox.refetch();
      setBusy(false);
    }
  }

  return <Popover onOpenChange={open => { if (open) void inbox.refetch(); }}>
    <PopoverTrigger asChild>
      <button type="button" className="relative flex h-9 w-9 items-center justify-center rounded-md hover:bg-muted"
        title="Notifications" aria-label={unread ? "Notifications, " + unread + " unread" : "Notifications"}>
        <Bell className="h-4 w-4 text-muted-foreground" />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background" />}
      </button>
    </PopoverTrigger>
    <PopoverContent align="end" className="w-80 max-w-[95vw] p-0">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <p className="text-sm font-semibold">Notifications</p>
        {rows.some(row => !row.readAt) && <Button size="sm" variant="link" disabled={busy}
          onClick={() => void change("read", rows.filter(row => !row.readAt).map(row => row.id))}>Mark shown read</Button>}
      </div>
      {(failed || inbox.isError) && <p role="alert" className="p-3 text-sm">
        {failed ? "Update not confirmed." : "Could not refresh notifications."}
        <Button variant="link" size="sm" onClick={() => { setFailed(false); void inbox.refetch(); }}>Refresh</Button>
      </p>}
      <div className="divide-y divide-border/60 max-h-80 overflow-y-auto">
        {rows.map(row => <article key={row.id} className="flex gap-2 p-3">
          <div className="min-w-0 flex-1 break-words">
            <p className="text-sm font-medium">{!row.readAt && <span className="text-primary">Unread · </span>}{row.title}</p>
            <p className="text-xs text-muted-foreground">{row.body}</p>
            <time className="text-xs text-muted-foreground" dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString()}</time>
            {!row.readAt && <button type="button" disabled={busy} className="block text-xs text-primary mt-1"
              onClick={() => void change("read", [row.id])}>Mark as read</button>}
          </div>
          <Button size="icon" variant="ghost" aria-label={"Dismiss " + row.title} disabled={busy}
            onClick={() => void change("dismiss", [row.id])}><X className="h-4 w-4" /></Button>
        </article>)}
        {!rows.length && !inbox.isError && <p className="p-3 text-sm text-muted-foreground">
          {inbox.isPending ? "Loading notifications…" : "No notifications yet."}
        </p>}
        {inbox.hasNextPage && <Button variant="ghost" className="w-full" disabled={busy || inbox.isFetching}
          onClick={() => void inbox.fetchNextPage()}>Load older notifications</Button>}
      </div>
    </PopoverContent>
  </Popover>;
}
