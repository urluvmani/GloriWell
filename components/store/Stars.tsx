import { Star } from "lucide-react";

/** Read-only star rating; part-filled for averages like 4.3. */
export default function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const row = (cls: string) => <span className={`flex w-max ${cls}`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} fill="currentColor" strokeWidth={0} />)}</span>;
  return (
    <span role="img" aria-label={`${Number(value.toFixed(1))} out of 5 stars`} className="relative inline-block shrink-0">
      {row("text-sand")}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>{row("text-gold")}</span>
    </span>
  );
}
