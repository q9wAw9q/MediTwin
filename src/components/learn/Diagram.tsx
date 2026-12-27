"use client";
import { useState, type ReactNode } from "react";
import type { DiagramId } from "@/lib/types";

interface Part { id: string; label: string; text: string }
interface Def { title: string; parts: Part[]; slider?: { label: string; low: string; high: string }; draw: (p: (id: string) => object, v: number) => ReactNode; alt: string }
const T = (x: number, y: number, s: string, a: "start" | "middle" | "end" = "middle") => <text key={s + x} x={x} y={y} textAnchor={a} fill="#c9d5ee" fontSize={15} stroke="none">{s}</text>;
const BLUE = "#4f93ff", RED = "#ff5560", GREEN = "#9be86b", GOLD = "#ffd35c", CYAN = "#5fe3ff", VIOLET = "#b69cff", SKIN = "#e39c97";
const Flow = ({ d, c, w = 4 }: { d: string; c: string; w?: number }) => <path d={d} stroke={c} strokeWidth={w} fill="none" className="flow" strokeLinecap="round" />;
const Head = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => <path d="M-7 -7 L7 0 L-7 7 Z" fill={c} transform={`translate(${x} ${y}) rotate(${r})`} />;

const D: Record<DiagramId, Def> = {
  circulation: {
    title: "Two circuits in one loop", alt: "Blood loops from the right heart to the lungs, back to the left heart, out to the body and back.",
    parts: [
      { id: "right", label: "Right heart", text: "Receives oxygen-poor blood from the body and pumps it the short distance to the lungs at low pressure." },
      { id: "lungs", label: "Lungs", text: "Blood gives up carbon dioxide and picks up oxygen as it passes the alveoli." },
      { id: "left", label: "Left heart", text: "Receives oxygen-rich blood and pumps it to the whole body. Its wall is thicker because the job takes more pressure." },
      { id: "body", label: "Body tissues", text: "In capillaries, oxygen and nutrients move out to cells and waste moves in. Blood then returns through veins." },
    ],
    draw: (p) => <>
      <Flow d="M270 190 C200 170 190 80 280 66" c={BLUE} /><Flow d="M360 66 C450 80 440 170 370 190" c={RED} /><Flow d="M370 200 C470 230 460 310 370 316" c={RED} /><Flow d="M270 316 C180 310 170 230 270 200" c={BLUE} />
      <g {...p("lungs")}><path d="M314 30 C270 30 262 100 284 104 C306 108 314 96 314 84 Z M326 30 C370 30 378 100 356 104 C334 108 326 96 326 84 Z" fill={SKIN} /></g>{T(320, 20, "Lungs")}
      <g {...p("right")}><path d="M316 160 C260 150 250 200 275 225 L316 250 Z" fill={BLUE} /></g><g {...p("left")}><path d="M324 160 C380 150 390 200 365 225 L324 250 Z" fill={RED} /></g>
      <g {...p("body")}><rect x="276" y="292" width="88" height="46" rx="23" fill="#3b5ea8" /></g>{T(320, 321, "Body")}{T(150, 110, "Pulmonary circuit")}{T(500, 270, "Systemic circuit")}
    </>,
  },
  alveolus: {
    title: "One alveolus and its capillary", alt: "An air sac wrapped by a capillary. Oxygen moves into blood and carbon dioxide moves out.",
    parts: [
      { id: "air", label: "Air in the alveolus", text: "Fresh air keeps oxygen high and carbon dioxide low, which maintains the difference that drives diffusion." },
      { id: "wall", label: "Thin barrier", text: "The alveolar wall and capillary wall are each one flattened cell thick, so gases cross quickly." },
      { id: "o2", label: "Oxygen", text: "Moves from air, where there is more of it, into blood, where there is less. Haemoglobin in red cells picks it up." },
      { id: "co2", label: "Carbon dioxide", text: "Moves the other way, from blood into air, and leaves when you breathe out." },
    ],
    draw: (p) => <>
      <path d="M296 10 L296 60 M344 10 L344 60" stroke="#8fb4d8" strokeWidth="6" />
      <g {...p("air")}><path d="M298 58 C210 66 170 130 190 190 C210 250 270 262 320 262 C370 262 430 250 450 190 C470 130 430 66 342 58 Z" fill="#16407a" /></g>{T(320, 130, "Air")}
      <g {...p("wall")}><path d="M298 58 C210 66 170 130 190 190 C210 250 270 262 320 262 C370 262 430 250 450 190 C470 130 430 66 342 58" fill="none" stroke={SKIN} strokeWidth="9" /></g>
      <path d="M60 200 C150 210 160 320 320 322 C480 320 490 210 580 200" fill="none" stroke="#5c1f3a" strokeWidth="52" strokeLinecap="round" /><path d="M60 200 C150 210 160 320 320 322" fill="none" stroke={BLUE} strokeWidth="10" className="flow" /><path d="M320 322 C480 320 490 210 580 200" fill="none" stroke={RED} strokeWidth="10" className="flow" />
      <g {...p("o2")}><Flow d="M372 206 L392 286" c={CYAN} /><Head x={393} y={291} r={76} c={CYAN} /><circle cx="368" cy="190" r="11" fill={CYAN} /></g>{T(368, 170, "O₂")}
      <g {...p("co2")}><Flow d="M246 290 L264 212" c={VIOLET} /><Head x={265} y={207} r={-76} c={VIOLET} /><circle cx="268" cy="188" r="11" fill={VIOLET} /></g>{T(268, 170, "CO₂")}
      {T(70, 160, "From the heart", "start")}{T(570, 160, "Back to the heart", "end")}
    </>,
  },
  nephron: {
    title: "A nephron, the kidney's filter unit", alt: "Blood is filtered into a tubule that loops down and up before joining a collecting duct.",
    parts: [
      { id: "glom", label: "Glomerulus", text: "A knot of capillaries under pressure. Water and small molecules pass out; blood cells and large proteins stay behind." },
      { id: "prox", label: "Proximal tubule", text: "Recovers most of the water and salt, and normally all of the glucose, straight back into the blood." },
      { id: "loop", label: "Loop of Henle", text: "Dips into the salty inner kidney and builds the gradient that lets the body save water." },
      { id: "dist", label: "Distal tubule", text: "Fine-tunes salt, potassium and acid balance under hormonal control." },
      { id: "duct", label: "Collecting duct", text: "The hormone ADH decides how much more water returns to blood. What remains is urine." },
    ],
    draw: (p) => <>
      <Flow d="M20 74 L96 82" c={RED} w={9} /><Flow d="M96 112 L20 130" c={RED} w={6} />{T(20, 50, "Blood in", "start")}
      <g {...p("glom")}><circle cx="130" cy="98" r="44" fill="#2a3f74" /><path d="M96 84 C120 60 152 72 140 92 C120 118 156 124 154 100 C150 74 112 128 98 112" stroke={RED} strokeWidth="9" fill="none" /></g>
      <g {...p("prox")}><path d="M172 98 C206 98 200 50 236 56 C276 64 230 110 268 112 C296 112 290 126 290 150" stroke={GOLD} strokeWidth="16" fill="none" /></g>
      <g {...p("loop")}><path d="M290 150 L290 296 C290 330 336 330 336 296 L336 130" stroke={VIOLET} strokeWidth="12" fill="none" /></g>
      <g {...p("dist")}><path d="M336 130 C336 80 372 60 392 90 C408 116 430 70 470 84" stroke={GREEN} strokeWidth="15" fill="none" /></g>
      <g {...p("duct")}><path d="M480 40 L480 330" stroke="#e8b45e" strokeWidth="24" fill="none" /></g>
      <Flow d="M262 170 L228 170" c={CYAN} /><Head x={222} y={170} r={180} c={CYAN} /><Flow d="M500 210 L526 210" c={CYAN} /><Head x={531} y={210} r={0} c={CYAN} />{T(212, 175, "Water back", "end")}{T(543, 215, "Water back", "start")}{T(510, 340, "Urine", "start")}
    </>,
  },
  neuron: {
    title: "A nerve cell", alt: "Signals enter through dendrites, travel along a myelinated axon and cross a synapse.",
    parts: [
      { id: "dend", label: "Dendrites", text: "Branches that collect incoming signals from many other neurons." },
      { id: "soma", label: "Cell body", text: "Adds up the inputs. If the total reaches a threshold, an action potential starts." },
      { id: "axon", label: "Axon", text: "Carries the electrical signal, which stays the same strength along its whole length." },
      { id: "myelin", label: "Myelin", text: "Fatty insulation. The signal jumps between the gaps, so it travels much faster." },
      { id: "syn", label: "Synapse", text: "Chemical messengers cross a tiny gap and act on the next cell." },
    ],
    draw: (p) => <>
      <g {...p("dend")}><path d="M110 170 L50 110 M80 140 L40 146 M110 190 L46 230 M76 212 L80 262 M130 150 L118 80 M124 114 L160 74" stroke={VIOLET} strokeWidth="9" fill="none" strokeLinecap="round" /></g>
      <g {...p("axon")}><path d="M170 180 L520 180" stroke={GOLD} strokeWidth="10" /></g>
      <g {...p("soma")}><circle cx="138" cy="180" r="42" fill="#7d62d6" /><circle cx="138" cy="180" r="15" fill="#2b2160" /></g>
      <g {...p("myelin")}>{[210, 288, 366, 444].map((x) => <rect key={x} x={x} y="163" width="62" height="34" rx="17" fill="#cfe0ff" />)}</g>
      <circle r="9" fill={CYAN} cy="180"><animate attributeName="cx" values="170;205;205;281;281;359;359;437;437;520" keyTimes="0;.08;.12;.3;.34;.52;.56;.74;.78;1" dur="2.4s" repeatCount="indefinite" /></circle>
      <g {...p("syn")}><path d="M520 180 L552 150 M520 180 L560 180 M520 180 L552 212" stroke={GOLD} strokeWidth="9" strokeLinecap="round" />{[150, 180, 212].map((y) => <circle key={y} cx={564} cy={y} r="9" fill={GOLD} />)}<path d="M604 100 C580 150 580 212 604 262" stroke={VIOLET} strokeWidth="12" fill="none" /></g>{T(330, 240, "Signal direction")}<Flow d="M250 260 L400 260" c={CYAN} /><Head x={408} y={260} r={0} c={CYAN} />
    </>,
  },
  villus: {
    title: "A villus in the small intestine", alt: "A finger-like projection with a blood capillary network and a central lacteal.",
    parts: [
      { id: "micro", label: "Surface cells", text: "Covered in microvilli, which multiply the area for absorption and carry the last digestive enzymes." },
      { id: "cap", label: "Capillaries", text: "Collect sugars, amino acids, minerals and water-soluble vitamins, then drain to the liver by the portal vein." },
      { id: "lact", label: "Lacteal", text: "A lymph vessel that takes up most fats, packaged as chylomicrons, and carries them to the bloodstream near the heart." },
    ],
    draw: (p) => <>
      <path d="M40 330 L190 330 C196 330 200 326 200 316 L200 316 M600 330 L450 330" stroke={SKIN} strokeWidth="12" fill="none" />
      <path d="M222 336 L222 130 C222 20 418 20 418 130 L418 336 Z" fill="#7a3a44" />
      <g {...p("micro")}><path d="M222 336 L222 130 C222 20 418 20 418 130 L418 336" fill="none" stroke={SKIN} strokeWidth="20" strokeDasharray="13 3" /></g>
      <g {...p("cap")}><path d="M262 336 L262 140 C262 70 378 70 378 140 L378 336" stroke={RED} strokeWidth="9" fill="none" /><path d="M262 180 L378 210 M262 230 L378 260 M262 150 L378 170 M262 290 L378 300" stroke={RED} strokeWidth="5" /></g>
      <g {...p("lact")}><path d="M320 336 L320 130" stroke={GOLD} strokeWidth="18" strokeLinecap="round" /></g>
      {[[140, 120, GREEN, "Sugars and amino acids", 262, 160], [500, 120, GOLD, "Fats", 328, 160]].map(([x, y, c, t, tx, ty]) => <g key={t as string}><circle cx={x as number} cy={y as number} r="9" fill={c as string} /><Flow d={`M${(x as number) + ((x as number) < 300 ? 14 : -14)} ${y} L${tx} ${ty}`} c={c as string} w={3} />{T(x as number, (y as number) - 20, t as string)}</g>)}
    </>,
  },
  sleep: {
    title: "A typical night", alt: "Sleep cycles through light, deep and REM stages about every 90 minutes.",
    parts: [
      { id: "n1", label: "N1, drifting off", text: "Lasts a few minutes. Muscles relax and brain waves begin to slow." },
      { id: "n2", label: "N2, light sleep", text: "Takes up the most time overall. Heart rate and temperature drop." },
      { id: "n3", label: "N3, deep sleep", text: "Slow waves and the lowest heart rate and breathing. Most of it falls in the first half of the night." },
      { id: "rem", label: "REM", text: "Vivid dreaming with active brain waves and relaxed limb muscles. REM periods lengthen toward morning." },
    ],
    draw: (p) => {
      const Y: Record<string, number> = { wake: 50, rem: 105, n1: 160, n2: 215, n3: 270 };
      const S: [string, number][] = [["wake", 8], ["n1", 10], ["n2", 28], ["n3", 44], ["n2", 12], ["rem", 10], ["n2", 34], ["n3", 34], ["n2", 12], ["rem", 20], ["n2", 56], ["n3", 12], ["rem", 30], ["n2", 56], ["rem", 40], ["n2", 34], ["rem", 40]];
      const sum = S.reduce((n, s) => n + s[1], 0); let t = 0; const seg = S.map(([k, d]) => { const x = 96 + (t / sum) * 520; t += d; return { k, x, w: (d / sum) * 520 }; });
      const C: Record<string, string> = { wake: "#9baac5", rem: VIOLET, n1: CYAN, n2: BLUE, n3: "#2f62d8" };
      return <>{Object.entries({ wake: "Awake", rem: "REM", n1: "N1", n2: "N2", n3: "N3" }).map(([k, l]) => <g key={k}><line x1="96" x2="616" y1={Y[k]} y2={Y[k]} stroke="#1e2f5c" />{T(84, Y[k] + 5, l, "end")}</g>)}
        <path d={seg.map((s, i) => `${i ? "L" : "M"}${s.x} ${Y[s.k]} L${s.x + s.w} ${Y[s.k]}`).join(" ")} stroke="#5d74a8" strokeWidth="2" fill="none" />
        {["n1", "n2", "n3", "rem", "wake"].map((k) => <g key={k} {...(k === "wake" ? {} : p(k))}>{seg.filter((s) => s.k === k).map((s) => <rect key={s.x} x={s.x} y={Y[k] - 9} width={Math.max(4, s.w)} height="18" rx="4" fill={C[k]} />)}</g>)}
        {[0, 2, 4, 6, 8].map((h) => T(96 + (h / 8) * 520, 316, h ? `${h} h` : "Asleep"))}{T(356, 345, "Illustrative pattern, not a recording")}</>;
    },
  },
  sarcomere: {
    title: "Sliding filaments", alt: "Thin actin filaments slide over thick myosin, shortening the sarcomere.", slider: { label: "Contraction", low: "Relaxed", high: "Contracted" },
    parts: [
      { id: "actin", label: "Actin, thin filaments", text: "Anchored at the Z-discs. They slide inward; they don't get shorter themselves." },
      { id: "myosin", label: "Myosin, thick filaments", text: "Heads grab actin, pull, let go and reset. Each cycle uses one molecule of ATP." },
      { id: "z", label: "Z-discs", text: "The ends of a sarcomere. They move closer together as the muscle shortens." },
    ],
    draw: (p, v) => { const h = 260 - v * 75; return <>
      <g {...p("actin")}>{[90, 150, 210, 270].map((y) => <g key={y}><line x1={320 - h} x2={320 - h + 190} y1={y} y2={y} stroke={CYAN} strokeWidth="7" /><line x1={320 + h} x2={320 + h - 190} y1={y} y2={y} stroke={CYAN} strokeWidth="7" /></g>)}</g>
      <g {...p("myosin")}>{[120, 180, 240].map((y) => <g key={y}><line x1="200" x2="440" y1={y} y2={y} stroke={RED} strokeWidth="13" strokeLinecap="round" />{[210, 235, 260, 285, 355, 380, 405, 430].map((x) => { const tilt = (x < 320 ? 1 : -1) * (8 - v * 16); return <path key={x} d={`M${x} ${y} L${x + tilt} ${y - 20} M${x} ${y} L${x + tilt} ${y + 20}`} stroke={RED} strokeWidth="4" strokeLinecap="round" />; })}</g>)}</g>
      <g {...p("z")}>{[-1, 1].map((s) => <path key={s} d={`M${320 + s * h} 70 l${s * 8} 20 l${s * -8} 20 l${s * 8} 20 l${s * -8} 20 l${s * 8} 20 l${s * -8} 20 l${s * 8} 20 l${s * -8} 20 l${s * 8} 20 l${s * -8} 20`} stroke={GOLD} strokeWidth="6" fill="none" />)}</g>
      <path d={`M${320 - h} 312 L${320 + h} 312`} stroke="#9baac5" />{T(320, 336, "One sarcomere")}</>; },
  },
  water: {
    title: "Water in, water out", alt: "Water enters through drinks, food and metabolism and leaves through urine, breath, skin and stool.",
    parts: [
      { id: "in", label: "Water in", text: "Mostly drinks, with roughly a fifth from food. Metabolism makes a little more." },
      { id: "cells", label: "Inside cells", text: "About two thirds of body water sits inside cells, where most chemistry happens." },
      { id: "out", label: "Outside cells", text: "About one third surrounds cells or flows as blood plasma, carrying nutrients, heat and waste." },
      { id: "loss", label: "Water out", text: "Urine is the largest and the only finely controlled loss. The rest leaves through skin, breath and stool." },
    ],
    draw: (p) => <>
      <g {...p("in")}><Flow d="M60 90 L226 90" c={CYAN} w={12} /><Flow d="M100 150 L226 150" c={CYAN} w={6} /><Flow d="M140 200 L226 200" c={CYAN} w={3} /><Head x={236} y={90} r={0} c={CYAN} /></g>{T(60, 72, "Drinks", "start")}{T(100, 136, "Food", "start")}{T(140, 188, "Metabolism", "start")}
      <rect x="246" y="40" width="148" height="280" rx="22" fill="#0b1a3a" stroke="#4c72c9" strokeWidth="3" />
      <g {...p("out")}><path d="M249 120 H391 V188 H249 Z" fill="#2c74d8" /></g><g {...p("cells")}><path d="M249 188 H391 V298 a20 20 0 0 1 -20 20 H269 a20 20 0 0 1 -20 -20 Z" fill="#1c4fa8" /></g>{T(320, 160, "Outside cells")}{T(320, 258, "Inside cells")}
      <g {...p("loss")}><Flow d="M400 110 L540 110" c={GOLD} w={11} /><Flow d="M400 170 L520 170" c={VIOLET} w={6} /><Flow d="M400 220 L510 220" c={VIOLET} w={5} /><Flow d="M400 268 L490 268" c={VIOLET} w={2.5} /><Head x={550} y={110} r={0} c={GOLD} /></g>{T(566, 115, "Urine", "start")}{T(532, 175, "Skin", "start")}{T(522, 225, "Breath", "start")}{T(502, 273, "Stool", "start")}
    </>,
  },
};
export function Diagram({ id }: { id: DiagramId }) {
  const d = D[id], [on, setOn] = useState<string | null>(null), [v, setV] = useState(0);
  const part = d.parts.find((p) => p.id === on);
  const attrs = (k: string) => ({ onClick: () => setOn(on === k ? null : k), style: { cursor: "pointer", opacity: on && on !== k ? 0.28 : 1, transition: "opacity .25s", filter: on === k ? "drop-shadow(0 0 7px #7fe9ff)" : undefined } });
  return (
    <figure className="panel overflow-hidden">
      <figcaption className="px-5 pt-4 text-lg font-semibold">{d.title}</figcaption>
      <svg viewBox="0 0 640 360" role="img" aria-label={d.alt} className="w-full">{d.draw(attrs, v)}</svg>
      {d.slider && <div className="flex items-center gap-3 px-5 text-sm text-muted">{d.slider.low}<input type="range" className="range" aria-label={d.slider.label} min={0} max={100} value={v * 100} style={{ "--fill": `${v * 100}%` } as React.CSSProperties} onChange={(e) => setV(Number(e.target.value) / 100)} />{d.slider.high}</div>}
      <div className="border-t border-line p-4 sm:px-5"><div className="flex flex-wrap gap-1.5">{d.parts.map((p) => <button key={p.id} className="chip" aria-pressed={on === p.id} onClick={() => setOn(on === p.id ? null : p.id)}>{p.label}</button>)}</div>
        <p className="mt-3 min-h-12" aria-live="polite">{part?.text ?? <span className="text-muted">Select a part of the diagram to see what it does.</span>}</p></div>
    </figure>
  );
}
