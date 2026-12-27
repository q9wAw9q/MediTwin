import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { organProcesses, systemProcesses } from "@/data/processes";
import { files, hasPath, organFile, SYSTEM_FILES } from "@/lib/anatomy";
import { faqs, facts, getOrgan, getSource, lessons, organs, questionOfDay, questionPool, systems } from "@/lib/content";

describe("library", () => {
  it("covers every organ and system in the brief", () => { expect(organs).toHaveLength(10); expect(systems).toHaveLength(7); expect(new Set(lessons.map((l) => l.category)).size).toBe(8); });
  it("cites only known https sources", () => { for (const id of [...organs, ...systems, ...lessons, ...faqs].flatMap((x) => x.sources).concat(facts.map((f) => f.source))) expect(getSource(id)?.url, id).toMatch(/^https:\/\//); });
  it("has valid quizzes", () => { for (const q of questionPool) { expect(new Set(q.options).size, q.q).toBe(4); expect(q.options[q.answer]).toBeTruthy(); expect(q.why.length).toBeGreaterThan(10); } });
  it("links to real records", () => { for (const o of organs) for (const r of o.related) expect(getOrgan(r)).toBeTruthy(); });
  it("shows every daily question before repeating", () => {
    const seen = new Set(Array.from({ length: questionPool.length }, (_, i) => questionOfDay(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)).q));
    expect(seen.size).toBe(new Set(questionPool.map((q) => q.q)).size);
  });
});
describe("3D assets", () => {
  it("ships every model in the manifest", () => { for (const f of Object.values(files)) expect(fs.statSync(`public${f.file}`).size).toBe(f.bytes); });
  it("animates only paths and layers that exist", () => {
    for (const [id, p] of Object.entries(organProcesses)) { const layers = files[organFile(id as never)].layers;
      for (const f of Object.values(p.flows)) expect(hasPath(f.path), f.path).toBe(true);
      for (const s of p.steps) { for (const k of s.flows ?? []) expect(p.flows[k], `${id}:${k}`).toBeTruthy(); for (const k of s.focus ?? []) expect(layers[k], `${id}:${k}`).toBeTruthy(); } }
    for (const [id, p] of Object.entries(systemProcesses)) for (const s of p.steps) { for (const k of s.flows ?? []) expect(hasPath(p.flows[k].path)).toBe(true); for (const k of s.focus ?? []) { const [f, l] = k.split(":"); expect(SYSTEM_FILES[id as never]).toContain(f); if (l) expect(files[f as never as "systems/skin"].layers[l]).toBeTruthy(); } }
  });
});
