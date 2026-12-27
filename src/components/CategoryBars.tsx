/** Unit bars: one block per lesson. */
export function CategoryBars({ data }: { data: { name: string; done: number; total: number }[] }) {
  return (
    <ul className="space-y-3">{data.map((d) => <li key={d.name}><div className="mb-1 flex justify-between text-[15px]"><span>{d.name}</span><span className="text-muted tabular-nums">{d.done} of {d.total}</span></div><div className="flex gap-0.5" aria-hidden>{Array.from({ length: d.total }, (_, i) => <span key={i} className="h-2 flex-1 rounded-sm" style={{ background: i < d.done ? "#1fa9cf" : "#1e2f5c" }} />)}</div></li>)}</ul>
  );
}
