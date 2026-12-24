import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { api, useAuth } from "@/contexts/AuthContext";

type Topic = "help" | "bug";
type Message = { id: number; fromStaff: boolean; topic: Topic; body: string; createdAt: string };
type History = { messages: Message[]; older: number | null; available?: boolean; email?: string | null };
type Inbox = { threads: Array<Omit<Message, "id" | "body"> & { userId: string }>; more: boolean };

function Conversation({ account, customer, onReply }: { account: string; customer?: string; onReply: () => void }) {
  const [before, setBefore] = useState<number>();
  const [topic, setTopic] = useState<Topic>("help");
  const [body, setBody] = useState("");
  const [clientKey, setClientKey] = useState(() => crypto.randomUUID());
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const path = customer ? "/support/inbox/" + encodeURIComponent(customer) : "/support/me";
  const history = useQuery({
    queryKey: ["support", account, path, before],
    queryFn: () => api<History>(path + (before ? "?before=" + before : "")),
    retry: false, gcTime: 0, refetchInterval: before ? false : 15000,
  });
  const data = history.data;
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!body.trim() || sending) return;
    setSending(true);
    setError(false);
    try {
      await api(path, { topic, body: body.trim(), clientKey });
      setBody("");
      setClientKey(crypto.randomUUID());
      void history.refetch();
      onReply();
    } catch { setError(true); }
    finally { setSending(false); }
  }
  return <section className="space-y-4 rounded-2xl border bg-card p-5">
    <h2 className="font-semibold">{customer ? "Conversation #" + customer.slice(-8) : "Your messages"}</h2>
    {history.isPending && <p>Loading messages…</p>}
    {history.isError && <p role="alert">Messages unavailable. <Button variant="outline" onClick={() => void history.refetch()}>Retry</Button></p>}
    {data && !history.isError && <>
      {!customer && data.email && <a className="text-primary underline" href={"mailto:" + data.email}>Email support</a>}
      {!before && (customer || data.available) && <form onSubmit={submit} className="space-y-3">
        {!customer && <select aria-label="Topic" className="rounded-md border bg-background p-2 text-sm" value={topic}
          disabled={sending} onChange={e => { setTopic(e.target.value as Topic); setClientKey(crypto.randomUUID()); }}>
          <option value="help">Ask for help</option><option value="bug">Report a bug</option>
        </select>}
        <textarea aria-label="Message" placeholder={customer ? "Write a reply" : "What happened?"} value={body}
          className="block min-h-24 w-full rounded-xl border bg-background p-3" required maxLength={2000} disabled={sending}
          onChange={e => { setBody(e.target.value); setClientKey(crypto.randomUUID()); }} />
        <p className="text-xs text-muted-foreground">Keep passwords, bank details and ticket codes out of messages.</p>
        {error && <p role="alert">Delivery unconfirmed. Retry the same message or check the conversation.</p>}
        <Button disabled={sending || !body.trim()}>{sending ? "Sending…" : customer ? "Send reply" : "Send message"}</Button>
      </form>}
      {!customer && !data.available && <p>Support messaging is currently unavailable.</p>}
      {before && <Button variant="outline" onClick={() => setBefore(undefined)}>Latest messages</Button>}
      <ul className="space-y-3">{[...data.messages].reverse().map(row => (
        <li key={row.id} className={"rounded-xl p-3 " + (row.fromStaff ? "bg-primary/10" : "bg-muted")}>
          <p className="text-xs text-muted-foreground">{row.fromStaff ? "Support" : customer ? "Customer" : "You"}
            {row.topic === "bug" ? " · Bug report" : ""} · {new Date(row.createdAt).toLocaleString()}</p>
          <p className="mt-1 whitespace-pre-wrap break-words">{row.body}</p>
        </li>
      ))}</ul>
      {data.older && <Button variant="outline" onClick={() => setBefore(data.older!)}>Older messages</Button>}
    </>}
  </section>;
}

function Workspace({ account, admin }: { account: string; admin: boolean }) {
  const [page, setPage] = useState(1);
  const [customer, setCustomer] = useState<string>();
  const inbox = useQuery({
    queryKey: ["support-inbox", account, page], enabled: admin,
    queryFn: () => api<Inbox>("/support/inbox?page=" + page),
    retry: false, gcTime: 0, refetchInterval: 20000,
  });
  return <>
    {admin && inbox.data && !inbox.isError && <section className="space-y-2">
      <h2 className="font-semibold">Support inbox</h2>
      <Button variant="outline" onClick={() => setCustomer(undefined)}>My messages</Button>
      {inbox.data.threads.map(row => <button key={row.userId} disabled={row.userId === account}
        onClick={() => setCustomer(row.userId)} className="block w-full rounded-lg border p-3 text-left text-sm hover:bg-muted">
        #{row.userId.slice(-8)} · {row.fromStaff ? "Replied" : row.topic === "bug" ? "Bug report" : "Awaiting reply"} · {new Date(row.createdAt).toLocaleString()}
      </button>)}
      {page > 1 && <Button variant="outline" onClick={() => setPage(page - 1)}>Previous</Button>}
      {inbox.data.more && <Button variant="outline" onClick={() => setPage(page + 1)}>Next</Button>}
    </section>}
    {customer && inbox.isError ? <p role="alert">Staff access unavailable.</p> :
      <Conversation key={customer ?? account} account={account} customer={customer} onReply={() => { if (customer) void inbox.refetch(); }} />}
  </>;
}

export default function Support() {
  const { user, isAdmin } = useAuth();
  return <div className="min-h-screen bg-background"><Header />
    <main className="mx-auto max-w-2xl space-y-5 px-4 py-8">
      <h1 className="text-2xl font-bold">Help &amp; support</h1>
      <p className="text-sm text-muted-foreground">Check this conversation for replies on web or mobile.</p>
      {user && <Workspace key={user.id} account={user.id} admin={isAdmin} />}
    </main><Footer /></div>;
}
