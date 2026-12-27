"use client";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Vec3 } from "@/lib/anatomy";

export interface LabelItem { id: string; name: string; at: Vec3 }
/** DOM layer: put this over the canvas and share `host` with <LabelProjector>. */
export function LabelLayer({ items, host, onSelect, active }: { items: LabelItem[]; host: React.RefObject<HTMLDivElement | null>; onSelect: (id: string) => void; active?: string | null }) {
  return (
    <div ref={host} className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" aria-hidden>
        {items.map((i) => (
          <g key={i.id} data-line={i.id} opacity={0}>
            <polyline fill="none" stroke={active === i.id ? "#32D9FF" : "#7f9cc9"} strokeWidth={active === i.id ? 1.5 : 1} strokeOpacity={active === i.id ? 1 : 0.65} />
            <circle r={active === i.id ? 4 : 2.6} fill="#32D9FF" />
          </g>
        ))}
      </svg>
      {items.map((i) => (
        <button key={i.id} data-label={i.id} onClick={() => onSelect(i.id)} style={{ opacity: 0 }}
          className={`pointer-events-auto absolute left-0 top-0 whitespace-nowrap rounded-md px-2 py-1 text-[13px] font-medium leading-none transition-colors max-sm:px-1.5 max-sm:text-[11px] ${active === i.id ? "bg-cyan text-ink" : "bg-ink/70 text-text hover:bg-raise hover:text-cyan"}`}>
          {i.name}
        </button>
      ))}
    </div>
  );
}
/** Projects anchors each frame and lays labels out in two tidy columns, like the leader lines of an anatomical plate. */
export function LabelProjector({ items, host, inset = { left: 0, right: 0 } }: { items: LabelItem[]; host: React.RefObject<HTMLDivElement | null>; inset?: { left: number; right: number } }) {
  const { camera, size } = useThree();
  const ys = useRef<Record<string, number>>({});
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const el = host.current; if (!el) return;
    const mid = inset.left + (size.width - inset.left - inset.right) / 2;
    const all = items.map((i) => { v.set(...i.at).project(camera); return { i, x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, ok: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 0.98 }; });
    for (const p of all) if (!p.ok) { el.querySelector<HTMLElement>(`[data-label="${p.i.id}"]`)?.style.setProperty("visibility", "hidden"); el.querySelector(`[data-line="${p.i.id}"]`)?.setAttribute("opacity", "0"); }
    const pts = all.filter((p) => p.ok);
    const sorted = [...pts].sort((a, b) => a.x - b.x), half = Math.ceil(sorted.length / 2);
    const cols = [sorted.slice(0, half), sorted.slice(half)];
    const small = size.width < 640, gap = small ? 26 : 32, spread = small ? size.width / 2 - 6 : Math.min((size.width - inset.left - inset.right) / 2 - 16, 330);
    cols.forEach((col, side) => {
      col.sort((a, b) => a.y - b.y);
      const top = 70, bottom = size.height - 96;
      let y = -Infinity; const ty = col.map((p) => (y = Math.max(p.y, y + gap, top)));
      const over = ty.length ? ty[ty.length - 1] - bottom : 0;
      if (over > 0) for (let k = ty.length - 1, lim = bottom; k >= 0; k--, lim -= gap) ty[k] = Math.min(ty[k], lim);
      col.forEach((p, k) => {
        const id = p.i.id, cur = (ys.current[id] ??= ty[k]), yy = (ys.current[id] = cur + (ty[k] - cur) * 0.2);
        const lab = el.querySelector<HTMLElement>(`[data-label="${id}"]`), g = el.querySelector<SVGGElement>(`[data-line="${id}"]`);
        if (!lab || !g) return;
        const x = side ? mid + spread : mid - spread, w = lab.offsetWidth;
        const lx = side ? x - w : x, edge = side ? lx - 4 : lx + w + 4;
        lab.style.transform = `translate(${lx}px, ${yy - 12}px)`; lab.style.opacity = "1"; lab.style.visibility = "visible";
        g.setAttribute("opacity", "1");
        g.firstElementChild!.setAttribute("points", `${edge},${yy} ${side ? edge - 14 : edge + 14},${yy} ${p.x},${p.y}`);
        g.lastElementChild!.setAttribute("cx", String(p.x)); g.lastElementChild!.setAttribute("cy", String(p.y));
      });
    });
  });
  return null;
}
