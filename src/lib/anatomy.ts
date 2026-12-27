import manifest from "@/data/anatomy-manifest.json";
import type { OrganId, SystemId } from "./types";

export type Vec3 = [number, number, number];
export type LayerState = "solid" | "focus" | "ghost" | "faint" | "off";
export type FileKey = keyof typeof manifest.files;

export const files = manifest.files as unknown as Record<FileKey, { file: string; triangles: number; bytes: number; layers: Record<string, { parts: number; triangles: number; context?: boolean; inner?: boolean; schematic?: boolean }> }>;
export const anchors = manifest.anchors as unknown as Record<OrganId, { center: Vec3; size: Vec3 }>;
const rawPaths = manifest.paths as unknown as Record<string, Vec3[]>;
/** Look up a centre line. A leading "-" reverses it, "a+b" joins two. */
export function getPath(id: string): Vec3[] {
  if (id.includes("+")) return id.split("+").flatMap(getPath);
  const rev = id.startsWith("-"), p = rawPaths[rev ? id.slice(1) : id];
  if (!p) throw new Error(`Unknown path ${id}`);
  return rev ? [...p].reverse() : p;
}
export const hasPath = (id: string) => id.split("+").every((p) => p.replace(/^-/, "") in rawPaths);
export const BODY = { center: [0, 0.86, 0] as Vec3, height: 1.72 };

export const organFile = (id: OrganId) => `organs/${id}` as FileKey;
export const SYSTEM_FILES: Record<SystemId, FileKey[]> = {
  nervous: ["organs/brain", "systems/nervous"],
  cardiovascular: ["organs/heart", "systems/arterial", "systems/venous"],
  respiratory: ["organs/lungs", "systems/respiratory"],
  digestive: ["systems/digestive", "organs/liver", "organs/stomach", "organs/pancreas", "organs/small-intestine", "organs/large-intestine"],
  skeletal: ["systems/skeletal"],
  muscular: ["systems/muscular"],
  urinary: ["organs/kidneys", "organs/bladder", "systems/urinary"],
};

/** Surface colours. Real tissue is duller; these are tuned for contrast on a dark stage. */
const LOOK: Record<string, { color: string; rough?: number }> = {
  "organs/brain:frontal": { color: "#e8a9b0" }, "organs/brain:parietal": { color: "#dba2c0" }, "organs/brain:temporal": { color: "#efb99a" },
  "organs/brain:occipital": { color: "#b9a1d6" }, "organs/brain:cerebellum": { color: "#d98d8d" }, "organs/brain:brainstem": { color: "#e8cfa6" },
  "organs/brain:deep": { color: "#c97f94" }, "organs/brain:white": { color: "#efe4dc" }, "organs/brain:ventricles": { color: "#4db5e8" },
  "organs/heart:ventricles": { color: "#b8322f", rough: 0.42 }, "organs/heart:atria": { color: "#c5524c", rough: 0.42 },
  "organs/heart:rightChambers": { color: "#3f7bf0" }, "organs/heart:leftChambers": { color: "#ff4d55" }, "organs/heart:valves": { color: "#f7e3c8" },
  "organs/heart:papillary": { color: "#d9776d" }, "organs/heart:coronaryArteries": { color: "#ff6b5e" }, "organs/heart:cardiacVeins": { color: "#4f74d9" },
  "organs/heart:aorta": { color: "#e0453f" }, "organs/heart:pulmonaryArteries": { color: "#4a7fe8" }, "organs/heart:pulmonaryVeins": { color: "#e86a62" }, "organs/heart:venaCava": { color: "#3d68cf" },
  "organs/lungs:right": { color: "#e39c97" }, "organs/lungs:left": { color: "#dc918d" }, "organs/lungs:bronchi": { color: "#dfe9f2" },
  "organs/liver:liver": { color: "#8f3d30", rough: 0.4 }, "organs/liver:gallbladder": { color: "#5d9e58" }, "organs/liver:bileDucts": { color: "#8fd06a" },
  "organs/liver:portal": { color: "#8a6be8" }, "organs/liver:hepaticArtery": { color: "#ff5a55" }, "organs/liver:hepaticVeins": { color: "#4f7fe6" },
  "organs/stomach:stomach": { color: "#d98579", rough: 0.42 }, "organs/stomach:esophagus": { color: "#c9877a" }, "organs/stomach:duodenum": { color: "#e4a78c" },
  "organs/kidneys:kidneys": { color: "#97392f", rough: 0.38 }, "organs/kidneys:arteries": { color: "#ff5a55" }, "organs/kidneys:veins": { color: "#4f7fe6" }, "organs/kidneys:ureters": { color: "#f0cf77" }, "organs/kidneys:adrenals": { color: "#e8b45e" },
  "organs/pancreas:pancreas": { color: "#e6b36e" }, "organs/pancreas:duct": { color: "#b7f06e" }, "organs/pancreas:duodenum": { color: "#e4a78c" }, "organs/pancreas:spleen": { color: "#7d3350" },
  "organs/small-intestine:duodenum": { color: "#f0b48f" }, "organs/small-intestine:jejunum": { color: "#e69a86" }, "organs/small-intestine:ileum": { color: "#d9877c" },
  "organs/large-intestine:colon": { color: "#bd7566" }, "organs/large-intestine:taeniae": { color: "#e0b09c" }, "organs/large-intestine:rectum": { color: "#a9594f" }, "organs/large-intestine:appendix": { color: "#d98f6a" },
  "organs/bladder:bladder": { color: "#e2b04f" }, "organs/bladder:ureters": { color: "#f0cf77" }, "organs/bladder:urethra": { color: "#f0cf77" },
  "systems/skin:skin": { color: "#b98a74", rough: 0.62 }, "systems/skin:covering": { color: "#1a2540", rough: 0.85 }, "systems/skin:features": { color: "#8e5f50" },
  "systems/skeletal:bone": { color: "#e6d9bd", rough: 0.6 }, "systems/skeletal:cartilage": { color: "#a9c9d6" }, "systems/skeletal:teeth": { color: "#fbf7ec", rough: 0.3 },
  "systems/muscular:muscle": { color: "#a8362f", rough: 0.5 }, "systems/muscular:broad": { color: "#a8362f", rough: 0.5 }, "systems/muscular:tendon": { color: "#eadfcf" }, "systems/muscular:diaphragm": { color: "#b9483e" },
  "systems/arterial:artery": { color: "#f0453f" }, "systems/venous:vein": { color: "#3b6fe0" },
  "systems/nervous:cord": { color: "#ffd873" }, "systems/nervous:nerves": { color: "#ffcf57" }, "systems/nervous:cranial": { color: "#ffe39a" }, "systems/nervous:eyes": { color: "#f4f7ff", rough: 0.2 },
  "systems/respiratory:airway": { color: "#bfe3f5" },
  "systems/digestive:tract": { color: "#d98a7a" }, "systems/digestive:glands": { color: "#e8b08a" }, "systems/digestive:biliary": { color: "#6fae55" },
  "systems/urinary:tract": { color: "#f0cf77" }, "systems/endocrine:glands": { color: "#d8a7e8" }, "systems/endocrine:spleen": { color: "#7d3350" },
};
export const look = (file: string, layer: string) => LOOK[`${file}:${layer}`] ?? { color: "#c0c8d8" };

export const LAYER_LABEL: Record<string, string> = {
  frontal: "Frontal lobe", parietal: "Parietal lobe", temporal: "Temporal lobe", occipital: "Occipital lobe", cerebellum: "Cerebellum", brainstem: "Brainstem", deep: "Deep structures", white: "White matter", ventricles: "Ventricles",
  atria: "Atrial walls", rightChambers: "Right chambers", leftChambers: "Left chambers", valves: "Valves", papillary: "Papillary muscles", coronaryArteries: "Coronary arteries", cardiacVeins: "Cardiac veins", aorta: "Aorta", pulmonaryArteries: "Pulmonary arteries", pulmonaryVeins: "Pulmonary veins", venaCava: "Superior vena cava",
  right: "Right lung", left: "Left lung", bronchi: "Trachea and bronchi", liver: "Liver surface", gallbladder: "Gallbladder", bileDucts: "Bile ducts", portal: "Portal vein", hepaticArtery: "Hepatic arteries", hepaticVeins: "Hepatic veins",
  stomach: "Stomach", esophagus: "Oesophagus", duodenum: "Duodenum", kidneys: "Kidneys", arteries: "Renal arteries", veins: "Renal veins", ureters: "Ureters", adrenals: "Adrenal glands",
  pancreas: "Pancreas", duct: "Pancreatic duct", spleen: "Spleen", jejunum: "Jejunum", ileum: "Ileum", colon: "Colon", taeniae: "Taeniae (muscle bands)", rectum: "Rectum", appendix: "Appendix", bladder: "Bladder", urethra: "Urethra",
};
/** Tidies source names, e.g. "Left femur" stays, "Set of perforating arteries" -> "Perforating arteries". */
export const prettyPart = (n: string) => {
  const s = n.replace(/^Set of /, "").replace(/\besoph/g, "oesoph").replace(/^Esoph/, "Oesoph");
  return s[0].toUpperCase() + s.slice(1);
};
