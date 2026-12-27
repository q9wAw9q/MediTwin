import type { ReactNode } from "react";
import type { Source } from "@/lib/types";

/** Small, safe Markdown subset (no raw HTML): headings, lists, tables, bold, italics, code, links and [n] citations. */
export function Markdown({ text, sources = [] }: { text: string; sources?: Source[] }) {
  const inline = (s: string): ReactNode[] => s.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\[\d+\])/g).map((t, i) => {
    let m;
    if (t.startsWith("**")) return <strong key={i}>{inline(t.slice(2, -2))}</strong>;
    if (/^\*[^*]+\*$/.test(t)) return <em key={i}>{t.slice(1, -1)}</em>;
    if (t.startsWith("`")) return <code key={i} className="font-mono text-[0.9em]">{t.slice(1, -1)}</code>;
    if ((m = t.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/))) return <a key={i} className="link" href={m[2]} target="_blank" rel="noreferrer">{m[1]}</a>;
    if ((m = t.match(/^\[(\d+)\]$/))) { const s = sources[Number(m[1]) - 1]; return s ? <a key={i} href={s.url} target="_blank" rel="noreferrer" title={`${s.org}: ${s.title}`} aria-label={`Source ${m[1]}: ${s.title}`} className="mx-0.5 inline-grid h-5 min-w-5 place-items-center rounded bg-blue/25 px-1 align-text-top font-mono text-xs text-cyan hover:bg-blue/50">{m[1]}</a> : null; }
    return t;
  });
  const lines = text.split("\n"), out: ReactNode[] = [];
  const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  for (let i = 0; i < lines.length; ) {
    const l = lines[i], k = i;
    if (!l.trim()) { i++; continue; }
    if (/^#{1,6}\s/.test(l)) { out.push(<h3 key={k} className="text-lg">{inline(l.replace(/^#+\s/, ""))}</h3>); i++; continue; }
    if (l.includes("|") && /^[\s|:-]+$/.test(lines[i + 1] ?? "") && lines[i + 1].includes("-")) {
      const head = cells(l), rows: string[][] = []; i += 2; while (i < lines.length && lines[i].includes("|")) rows.push(cells(lines[i++]));
      out.push(<div key={k} className="overflow-x-auto"><table className="w-full min-w-md text-left text-[15px]"><thead><tr>{head.map((h, n) => <th key={n} className="border-b border-line py-2 pr-4 font-semibold">{inline(h)}</th>)}</tr></thead><tbody>{rows.map((r, n) => <tr key={n}>{r.map((c, j) => <td key={j} className="border-b border-line/60 py-2 pr-4 align-top">{inline(c)}</td>)}</tr>)}</tbody></table></div>); continue;
    }
    const ord = /^\s*\d+[.)]\s/, bul = /^\s*[-*•]\s/;
    if (ord.test(l) || bul.test(l)) {
      const re = ord.test(l) ? ord : bul, items: string[] = []; const start = Number(l.match(/\d+/)?.[0] ?? 1);
      while (i < lines.length && (re.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) { if (re.test(lines[i])) items.push(lines[i].replace(re, "")); else items[items.length - 1] += " " + lines[i].trim(); i++; }
      const li = items.map((x, n) => <li key={n}>{inline(x)}</li>); out.push(re === ord ? <ol key={k} start={start}>{li}</ol> : <ul key={k}>{li}</ul>); continue;
    }
    const para = [l]; i++; while (i < lines.length && lines[i].trim() && !/^#{1,6}\s/.test(lines[i]) && !ord.test(lines[i]) && !bul.test(lines[i]) && !lines[i].includes("|")) para.push(lines[i++]);
    out.push(<p key={k}>{para.flatMap((x, n) => (n ? [<br key={`b${n}`} />, ...inline(x)] : inline(x)))}</p>);
  }
  return <div className="prose-chat">{out}</div>;
}
