"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { INDICATOR_LABEL, type IndicatorId, type Indicators } from "@/lib/simulation";
import { useStore } from "@/lib/store";

/** Checked with a colour-vision validator against the panel surface (#0B1530). */
export const BEFORE = "#8657ff", AFTER = "#1fa9cf";
const axis = { stroke: "#1e2f5c", tick: { fill: "#9baac5", fontSize: 13 }, tickLine: false } as const;
const tip = { contentStyle: { background: "#142247", border: "1px solid #2b4582", borderRadius: 10, color: "#f4f7ff" }, labelStyle: { color: "#f4f7ff", fontWeight: 600 }, itemStyle: { color: "#f4f7ff" }, cursor: { fill: "#ffffff0a" } };
const IDS: IndicatorId[] = ["sleep", "activity", "hydration", "nutrition", "wellness"];

function WithTable({ children, head, rows, caption }: { children: React.ReactNode; caption: string; head: string[]; rows: (string | number)[][] }) {
  const [table, setTable] = useState(false);
  return (
    <div>
      {table
        ? <div className="overflow-x-auto"><table className="w-full text-left text-[15px]"><caption className="sr-only">{caption}</caption><thead><tr className="border-b border-line text-muted">{head.map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]} className="border-b border-line/60">{r.map((c, i) => i ? <td key={i} className="py-2 pr-4 tabular-nums">{c}</td> : <th key={i} scope="row" className="py-2 pr-4 font-normal">{c}</th>)}</tr>)}</tbody></table></div>
        : <div role="img" aria-label={`${caption}. Use the table button for exact values.`}>{children}</div>}
      <button className="link mt-2 text-sm" onClick={() => setTable(!table)}>{table ? "Show chart" : "Show as table"}</button>
    </div>
  );
}
export function BeforeAfter({ before, after }: { before: Indicators; after: Indicators }) {
  const calm = useStore((s) => s.settings.reduceMotion);
  const data = IDS.map((id) => ({ name: INDICATOR_LABEL[id], Before: before[id], After: after[id] }));
  return (
    <WithTable caption="Habit indicators before and after" head={["Indicator", "Before", "After", "Change"]} rows={data.map((d) => [d.name, d.Before, d.After, `${d.After - d.Before > 0 ? "+" : ""}${d.After - d.Before}`])}>
      <ResponsiveContainer width="100%" height={330}>
        <BarChart data={data} layout="vertical" barGap={2} barCategoryGap="28%" margin={{ left: 4, right: 34, top: 4, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="#1e2f5c" />
          <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} {...axis} />
          <YAxis type="category" dataKey="name" width={124} {...axis} tick={{ fill: "#f4f7ff", fontSize: 14 }} axisLine={false} />
          <Tooltip {...tip} />
          <Legend itemSorter={null} verticalAlign="top" align="left" height={34} iconType="circle" iconSize={9} formatter={(v) => <span style={{ color: "#f4f7ff", fontSize: 14 }}>{v}</span>} />
          <Bar dataKey="Before" fill={BEFORE} radius={[0, 4, 4, 0]} barSize={13} isAnimationActive={!calm} animationDuration={900}><LabelList dataKey="Before" position="right" fill="#9baac5" fontSize={12} /></Bar>
          <Bar dataKey="After" fill={AFTER} radius={[0, 4, 4, 0]} barSize={13} isAnimationActive={!calm} animationBegin={350} animationDuration={1100}><LabelList dataKey="After" position="right" fill="#f4f7ff" fontSize={12} /></Bar>
        </BarChart>
      </ResponsiveContainer>
    </WithTable>
  );
}
export function DailyBars({ data, field, unit, title }: { data: { label: string; xp: number; minutes: number }[]; field: "xp" | "minutes"; unit: string; title: string }) {
  const calm = useStore((s) => s.settings.reduceMotion);
  return (
    <WithTable caption={title} head={["Day", unit]} rows={data.map((d) => [d.label, d[field]])}>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={data} margin={{ left: -18, right: 4, top: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#1e2f5c" />
          <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={26} />
          <YAxis {...axis} axisLine={false} allowDecimals={false} />
          <Tooltip {...tip} formatter={(v) => [`${v} ${unit}`, title]} />
          <Bar dataKey={field} fill={field === "xp" ? BEFORE : AFTER} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={!calm} />
        </BarChart>
      </ResponsiveContainer>
    </WithTable>
  );
}
