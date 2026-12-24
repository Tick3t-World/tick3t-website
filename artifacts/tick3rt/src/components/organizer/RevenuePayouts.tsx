import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export type Revenue = {
  balance: { earned: number; pending: number; available: number; currency: string };
  payouts: { id: string; amount: string; currency: string; status: string; requestedAt: string }[];
};

export default function RevenuePayouts({ balance, payouts }: Revenue) {
  return <>
    <h2 className="font-semibold">Account balance</h2>
    <dl className="grid gap-3 sm:grid-cols-3">
      {([["Net earnings", balance.earned], ["Pending payouts", balance.pending], ["Available", balance.available]] as const)
        .map(([label, amount]) => <div key={label} className="rounded-xl border p-4">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{balance.currency} {amount.toFixed(2)}</dd>
        </div>)}
    </dl>
    <h3 className="font-medium">Recent payout requests</h3>
    {payouts.length ? <ul className="divide-y rounded-lg border px-4">
      {payouts.map(payout => <li className="flex flex-wrap justify-between gap-2 py-3" key={payout.id}>
        <span>{new Date(payout.requestedAt).toLocaleDateString()} · #{payout.id.slice(-8)}</span>
        <span className="tabular-nums">{payout.currency} {payout.amount} · {payout.status}</span>
      </li>)}
    </ul> : <p>No payouts requested.</p>}
    <Button asChild variant="outline"><Link to="/vault?section=payouts">Manage payout requests</Link></Button>
  </>;
}
