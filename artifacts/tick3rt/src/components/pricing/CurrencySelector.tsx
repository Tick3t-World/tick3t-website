import { Label } from "@/components/ui/label";

export default function CurrencySelector({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label htmlFor="currency">Ticket currency</Label>
      <select className="block h-11 w-full rounded border bg-background px-2" id="currency"
        value={value} onChange={event => onChange(event.target.value)}>
        {value !== "USD" && <option disabled value={value}>{value} unavailable · review your prices</option>}
        <option value="USD">US Dollar (USD)</option>
      </select>
    </div>
  );
}
