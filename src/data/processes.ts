import type { OrganId, SystemId } from "@/lib/types";

/** A stepped 3D explanation. Paths are centre lines extracted from the real meshes by scripts/anatomy/build.mjs. */
export interface Flow { path: string; color: string; to?: string; count?: number; speed?: number; shape?: "arrow" | "dot"; size?: number; label: string }
export interface Step { title: string; text: string; focus?: string[]; flows?: string[]; parts?: string }
export interface Process { title: string; motion?: "beat" | "breathe" | "churn" | "fill"; flows: Record<string, Flow>; steps: Step[]; note?: string }

const BLUE = "#4f93ff", RED = "#ff5560", GREEN = "#9be86b", GOLD = "#ffd35c", CYAN = "#5fe3ff", VIOLET = "#b69cff";

export const organProcesses: Record<OrganId, Process> = {
  heart: {
    title: "One beat, two circuits", motion: "beat",
    flows: {
      in1: { path: "heartRightIn", color: BLUE, label: "Oxygen-poor blood" }, in2: { path: "heartRightInLower", color: BLUE, count: 5, label: "Oxygen-poor blood" },
      rv: { path: "heartRightPump", color: BLUE, count: 5, label: "Oxygen-poor blood" }, pa: { path: "heartToLungs+lungLeftOut", color: BLUE, label: "Oxygen-poor blood" }, pa2: { path: "heartToLungs+lungRightOut", color: BLUE, label: "Oxygen-poor blood" },
      pv: { path: "heartLeftIn", color: RED, label: "Oxygen-rich blood" }, pv2: { path: "heartLeftInR", color: RED, label: "Oxygen-rich blood" },
      lv: { path: "heartLeftPump", color: RED, count: 5, label: "Oxygen-rich blood" }, ao: { path: "heartToBody", color: RED, count: 12, label: "Oxygen-rich blood" },
    },
    steps: [
      { title: "Four chambers", text: "Blue marks the right atrium and ventricle, which handle oxygen-poor blood. Red marks the left atrium and ventricle, which handle oxygen-rich blood.", focus: ["rightChambers", "leftChambers"], flows: [] },
      { title: "Blood returns from the body", text: "Oxygen-poor blood arrives through the superior and inferior venae cavae and fills the right atrium.", focus: ["rightChambers", "venaCava"], flows: ["in1", "in2"] },
      { title: "Pulmonary circuit: to the lungs", text: "The tricuspid valve opens, the right ventricle fills, then contracts and pushes blood through the pulmonary arteries to the lungs.", focus: ["rightChambers", "pulmonaryArteries", "valves"], flows: ["rv", "pa", "pa2"] },
      { title: "Fresh blood comes back", text: "In the lungs, blood picks up oxygen and gives up carbon dioxide. It returns through the pulmonary veins to the left atrium.", focus: ["leftChambers", "pulmonaryVeins"], flows: ["pv", "pv2"] },
      { title: "Systemic circuit: to the body", text: "Blood passes the mitral valve into the left ventricle. This thick-walled chamber drives it through the aorta to every organ.", focus: ["leftChambers", "aorta", "valves"], flows: ["lv", "ao"] },
      { title: "Both sides beat together", text: "The two pumps work at the same moment, so the lungs and body are supplied with every beat.", focus: ["rightChambers", "leftChambers", "aorta", "pulmonaryArteries", "pulmonaryVeins", "venaCava"], flows: ["in1", "in2", "rv", "pa", "pa2", "pv", "pv2", "lv", "ao"] },
    ],
    note: "Motion is slowed and simplified. Arrow colours show oxygen content, not the real colour of blood, which is always red.",
  },
  lungs: {
    title: "A breath in, a breath out", motion: "breathe",
    flows: {
      o1: { path: "airwayLeft", color: CYAN, shape: "dot", label: "Oxygen-rich air" }, o2: { path: "airwayRight", color: CYAN, shape: "dot", label: "Oxygen-rich air" }, o3: { path: "airwayLeftUpper", color: CYAN, shape: "dot", label: "Oxygen-rich air" }, o4: { path: "airwayRightUpper", color: CYAN, shape: "dot", label: "Oxygen-rich air" },
      c1: { path: "-airwayLeft", color: VIOLET, shape: "dot", label: "Air with more carbon dioxide" }, c2: { path: "-airwayRight", color: VIOLET, shape: "dot", label: "Air with more carbon dioxide" },
      b1: { path: "lungLeftOut", color: BLUE, label: "Oxygen-poor blood" }, b2: { path: "lungRightOut", color: BLUE, label: "Oxygen-poor blood" }, r1: { path: "heartLeftIn", color: RED, label: "Oxygen-rich blood" }, r2: { path: "heartLeftInR", color: RED, label: "Oxygen-rich blood" },
    },
    steps: [
      { title: "Breathing in", text: "The diaphragm contracts and moves down while the ribs lift. The chest expands, pressure falls and air flows down the trachea.", focus: ["bronchi"], flows: ["o1", "o2", "o3", "o4"] },
      { title: "Branching airways", text: "The trachea splits into two main bronchi, then into smaller and smaller branches that end in clusters of alveoli.", focus: ["bronchi"], flows: ["o1", "o2", "o3", "o4"] },
      { title: "Gas exchange", text: "Oxygen diffuses from alveoli into blood while carbon dioxide diffuses the other way. Blood arrives low in oxygen (blue) and leaves rich in it (red).", focus: ["bronchi"], flows: ["b1", "b2", "r1", "r2"] },
      { title: "Breathing out", text: "The diaphragm relaxes, the elastic lungs recoil, and air carrying more carbon dioxide is pushed out.", focus: ["right", "left"], flows: ["c1", "c2"] },
    ],
  },
  brain: {
    title: "From seeing to moving",
    flows: { down: { path: "cordDown", color: GOLD, shape: "dot", label: "Motor signal" } },
    steps: [
      { title: "See: occipital lobe", text: "Signals from the eyes arrive at the visual cortex at the back of the brain, which detects edges, colour and motion.", focus: ["occipital"] },
      { title: "Recognise: temporal lobe", text: "The temporal lobe helps identify what you are looking at and links it to memory and language.", focus: ["temporal"] },
      { title: "Locate: parietal lobe", text: "The parietal lobe works out where the object is and where your body is relative to it.", focus: ["parietal"] },
      { title: "Decide and act: frontal lobe", text: "The frontal lobe plans the response. Its motor strip starts the movement.", focus: ["frontal"] },
      { title: "Coordinate: cerebellum", text: "The cerebellum compares the intended movement with what is happening and smooths it out.", focus: ["cerebellum"] },
      { title: "Relay: brainstem", text: "Commands pass through the brainstem to the spinal cord. The brainstem also keeps breathing and heartbeat going.", focus: ["brainstem"], flows: ["down"] },
    ],
    note: "Real tasks involve many regions at once. This sequence highlights the main contributor at each point.",
  },
  liver: {
    title: "Two supplies in, clean blood and bile out",
    flows: {
      pv: { path: "portal", color: VIOLET, count: 10, label: "Nutrient-rich blood (portal vein)" }, ha: { path: "hepaticArtery", color: RED, count: 8, label: "Oxygen-rich blood" },
      hv: { path: "hepaticOut", color: BLUE, count: 8, label: "Processed blood" }, bile: { path: "bile", color: GREEN, shape: "dot", count: 9, label: "Bile" },
    },
    steps: [
      { title: "Nutrients arrive", text: "The portal vein brings blood from the digestive organs, loaded with absorbed nutrients. It supplies most of the liver's blood.", focus: ["portal"], flows: ["pv"] },
      { title: "Oxygen arrives", text: "The hepatic artery adds oxygen-rich blood. Both supplies mix in tiny channels between liver cells.", focus: ["portal", "hepaticArtery"], flows: ["pv", "ha"] },
      { title: "Cells process the blood", text: "Hepatocytes store glucose, build proteins and convert waste and medicines into forms the body can remove.", focus: ["liver"], flows: ["pv", "ha"] },
      { title: "Processed blood leaves", text: "Hepatic veins collect the blood and return it to the inferior vena cava, just below the heart.", focus: ["hepaticVeins"], flows: ["hv"] },
      { title: "Bile drains the other way", text: "Bile flows through its own ducts to the gallbladder, where it is stored until a meal containing fat arrives.", focus: ["bileDucts", "gallbladder"], flows: ["bile"] },
    ],
  },
  stomach: {
    title: "Fill, churn, release", motion: "churn",
    flows: { food: { path: "esophagus", color: GOLD, shape: "dot", count: 6, label: "Swallowed food" }, mix: { path: "stomach", color: GOLD, to: GREEN, shape: "dot", count: 9, speed: 0.5, label: "Food mixing with acid" }, out: { path: "duodenum", color: GREEN, shape: "dot", count: 7, speed: 0.6, label: "Chyme" } },
    steps: [
      { title: "Food arrives", text: "Peristalsis carries food down the oesophagus. A ring of muscle opens to let it in, then closes to keep acid out of the oesophagus.", focus: ["esophagus"], flows: ["food"] },
      { title: "Acid and enzymes", text: "Glands release hydrochloric acid and pepsinogen. Acid switches pepsinogen into pepsin, which starts digesting protein.", focus: ["stomach"], flows: ["mix"] },
      { title: "Churning", text: "Three muscle layers squeeze in different directions, grinding food into a thick liquid called chyme.", focus: [], flows: ["mix"] },
      { title: "Measured release", text: "The pyloric sphincter lets small amounts of chyme into the duodenum so that the intestine isn't overwhelmed.", focus: ["duodenum"], flows: ["mix", "out"] },
    ],
  },
  kidneys: {
    title: "Filter, reclaim, drain",
    flows: {
      a1: { path: "renalArteryLeft", color: RED, count: 8, label: "Blood in" }, a2: { path: "renalArteryRight", color: RED, count: 8, label: "Blood in" }, v1: { path: "renalVeinLeft", color: BLUE, count: 8, label: "Cleaned blood out" }, v2: { path: "renalVeinRight", color: BLUE, count: 8, label: "Cleaned blood out" },
      u1: { path: "ureterLeft", color: GOLD, shape: "dot", speed: 0.5, label: "Urine" }, u2: { path: "ureterRight", color: GOLD, shape: "dot", speed: 0.5, label: "Urine" },
    },
    steps: [
      { title: "Blood in", text: "The renal arteries branch directly from the aorta and carry a large share of the heart's output to the kidneys.", focus: ["arteries"], flows: ["a1", "a2"] },
      { title: "A million filters", text: "Inside each kidney, about a million nephrons filter water and small molecules out of the blood, then reclaim almost all of it.", focus: ["kidneys"], flows: ["a1", "a2"] },
      { title: "Cleaned blood out", text: "Filtered blood leaves through the renal veins and rejoins the inferior vena cava.", focus: ["veins"], flows: ["v1", "v2"] },
      { title: "Urine drains", text: "The remaining fluid collects in the centre of the kidney and is squeezed down the ureters toward the bladder.", focus: ["ureters"], flows: ["u1", "u2"] },
    ],
  },
  pancreas: {
    title: "Digestive juice and hormones",
    flows: { duct: { path: "pancreaticDuct", color: GREEN, shape: "dot", count: 12, speed: 0.7, label: "Digestive enzymes" }, horm: { path: "-pancreaticDuct", color: VIOLET, shape: "dot", count: 10, speed: 0.5, label: "Hormones entering blood" } },
    steps: [
      { title: "Chyme triggers a response", text: "When acidic chyme reaches the duodenum, gut hormones tell the pancreas to act.", focus: ["duodenum"] },
      { title: "Enzymes flow", text: "Enzymes and bicarbonate travel along the pancreatic duct into the duodenum, where the enzymes are activated.", focus: ["duct", "duodenum"], flows: ["duct"] },
      { title: "Insulin after a meal", text: "Beta cells sense rising glucose and release insulin into the blood. It prompts tissues to take up glucose.", focus: ["pancreas"], flows: ["horm"] },
      { title: "Glucagon between meals", text: "When glucose falls, alpha cells release glucagon, prompting the liver to release stored glucose.", focus: ["pancreas"], flows: ["horm"] },
    ],
    note: "Hormones enter nearby capillaries all over the gland. The moving dots stand in for that release and don't show a real vessel.",
  },
  "small-intestine": {
    title: "A long journey through three sections",
    flows: { d: { path: "duodenum", color: GOLD, shape: "dot", count: 8, speed: 0.6, label: "Chyme" }, j: { path: "jejunum", color: GOLD, shape: "dot", count: 34, speed: 0.12, label: "Chyme" }, i: { path: "ileum", color: GOLD, to: "#b07a4a", shape: "dot", count: 40, speed: 0.1, label: "Remaining material" } },
    steps: [
      { title: "Duodenum: mix", text: "Bile and pancreatic juice join the chyme. Acid is neutralised and enzymes get to work.", focus: ["duodenum"], flows: ["d"] },
      { title: "Jejunum: absorb", text: "Folds, villi and microvilli give a huge surface. Sugars, amino acids and many vitamins are absorbed here.", focus: ["jejunum"], flows: ["j"] },
      { title: "Ileum: finish", text: "The last section absorbs vitamin B12 and recovers bile salts before the remainder passes to the large intestine.", focus: ["ileum"], flows: ["i"] },
      { title: "Peristalsis", text: "Muscle behind the contents squeezes while muscle ahead relaxes, moving everything forward in waves.", focus: [], flows: ["d", "j", "i"] },
    ],
  },
  "large-intestine": {
    title: "Recover water, form stool",
    flows: { all: { path: "largeIntestine", color: "#d39a5b", to: "#8a5a34", shape: "dot", count: 26, speed: 0.12, label: "Contents becoming more solid" } },
    steps: [
      { title: "Liquid arrives", text: "Material enters at the lower right, near the appendix, and moves up the ascending colon.", focus: ["colon", "appendix"], flows: ["all"] },
      { title: "Water is reclaimed", text: "Salts are absorbed and water follows, so the contents gradually thicken as they cross and descend.", focus: ["colon"], flows: ["all"] },
      { title: "Microbes at work", text: "Trillions of bacteria ferment some of the fibre that human enzymes can't digest.", focus: [], flows: ["all"] },
      { title: "Storage and exit", text: "Three muscle bands gather the colon into pouches. Stool is stored in the lower colon and rectum until it leaves the body.", focus: ["taeniae", "rectum"], flows: ["all"] },
    ],
  },
  bladder: {
    title: "Fill, sense, empty", motion: "fill",
    flows: { u1: { path: "ureterLeft", color: GOLD, shape: "dot", speed: 0.5, label: "Urine arriving" }, u2: { path: "ureterRight", color: GOLD, shape: "dot", speed: 0.5, label: "Urine arriving" }, out: { path: "urethra", color: GOLD, shape: "dot", count: 8, label: "Urine leaving" } },
    steps: [
      { title: "Filling", text: "Urine trickles in through both ureters. The bladder wall relaxes and stretches, keeping pressure low.", focus: ["ureters"], flows: ["u1", "u2"] },
      { title: "Sensing", text: "Stretch receptors in the wall send signals through the spinal cord to the brain as the bladder fills.", focus: ["bladder"], flows: ["u1", "u2"] },
      { title: "Emptying", text: "The brain signals the sphincters to relax and the bladder wall to tighten, pushing urine through the urethra.", focus: ["bladder", "urethra"], flows: ["out"] },
    ],
  },
};

export const systemProcesses: Record<SystemId, Process> = {
  cardiovascular: {
    title: "Round trip through the body",
    flows: {
      a: { path: "aorta", color: RED, count: 16, label: "Oxygen-rich blood" }, al: { path: "arteryLegLeft", color: RED, count: 20, speed: 0.5, label: "Oxygen-rich blood" }, ar: { path: "arteryLegRight", color: RED, count: 20, speed: 0.5, label: "Oxygen-rich blood" },
      aal: { path: "arteryArmLeft", color: RED, count: 14, speed: 0.6, label: "Oxygen-rich blood" }, aar: { path: "arteryArmRight", color: RED, count: 14, speed: 0.6, label: "Oxygen-rich blood" }, cl: { path: "carotidLeft", color: RED, count: 8, label: "Oxygen-rich blood" }, cr: { path: "carotidRight", color: RED, count: 8, label: "Oxygen-rich blood" },
      vl: { path: "veinLegLeft", color: BLUE, count: 20, speed: 0.4, label: "Oxygen-poor blood" }, vr: { path: "veinLegRight", color: BLUE, count: 20, speed: 0.4, label: "Oxygen-poor blood" }, vc: { path: "venaCavaInferior", color: BLUE, count: 12, label: "Oxygen-poor blood" },
      val: { path: "veinArmLeft", color: BLUE, count: 14, speed: 0.5, label: "Oxygen-poor blood" }, var: { path: "veinArmRight", color: BLUE, count: 14, speed: 0.5, label: "Oxygen-poor blood" }, jl: { path: "jugularLeft", color: BLUE, count: 8, label: "Oxygen-poor blood" }, jr: { path: "jugularRight", color: BLUE, count: 8, label: "Oxygen-poor blood" },
    },
    steps: [
      { title: "The heart drives flow", text: "Each beat sends a pulse of oxygen-rich blood into the aorta.", focus: ["organs/heart"], flows: ["a"] },
      { title: "Arteries deliver", text: "Thick, elastic arteries carry blood away from the heart to the head, arms, organs and legs.", focus: ["systems/arterial", "organs/heart"], flows: ["a", "al", "ar", "aal", "aar", "cl", "cr"] },
      { title: "Capillaries exchange", text: "Arteries branch into capillaries too fine to model here. Oxygen and nutrients pass out to cells while carbon dioxide and waste pass in.", focus: ["systems/arterial", "systems/venous"], flows: ["al", "ar", "vl", "vr"] },
      { title: "Veins return", text: "Veins bring blood back at low pressure. One-way valves and squeezing leg muscles help it climb against gravity.", focus: ["systems/venous", "organs/heart"], flows: ["vl", "vr", "vc", "val", "var", "jl", "jr"] },
      { title: "A continuous loop", text: "Arterial and venous flow happen at the same time, and the lungs refresh the blood on every circuit.", flows: ["a", "al", "ar", "aal", "aar", "cl", "cr", "vl", "vr", "vc", "val", "var", "jl", "jr"] },
    ],
    note: "Capillaries are microscopic and aren't part of the 3D model.",
  },
  respiratory: {
    title: "Inhale, exchange, exhale", motion: "breathe", flows: { ...organProcesses.lungs.flows },
    steps: [
      { title: "Inhale", text: "The diaphragm and rib muscles expand the chest. Air is warmed and filtered in the nose, then flows down the trachea.", focus: ["systems/respiratory"], flows: ["o1", "o2", "o3", "o4"] },
      { title: "Exchange", text: "At the alveoli, oxygen enters the blood and carbon dioxide leaves it by diffusion.", focus: ["systems/respiratory"], flows: ["b1", "b2", "r1", "r2"] },
      { title: "Exhale", text: "The diaphragm relaxes and the lungs recoil, moving air back out along the same path.", focus: ["organs/lungs"], flows: ["c1", "c2"] },
    ],
  },
  digestive: {
    title: "Follow a meal",
    flows: {
      eso: { path: "esophagus", color: GOLD, shape: "dot", count: 7, label: "Food" }, sto: { path: "stomach", color: GOLD, to: GREEN, shape: "dot", count: 8, speed: 0.5, label: "Food mixing with acid" }, bile: { path: "bile", color: GREEN, shape: "dot", count: 8, label: "Bile" }, pan: { path: "pancreaticDuct", color: GREEN, shape: "dot", count: 8, label: "Enzymes" },
      si: { path: "smallIntestine", color: GREEN, to: GOLD, shape: "dot", count: 60, speed: 0.07, label: "Chyme" }, li: { path: "largeIntestine", color: "#d39a5b", to: "#8a5a34", shape: "dot", count: 26, speed: 0.12, label: "Remaining material" }, pv: { path: "portal", color: VIOLET, count: 10, label: "Absorbed nutrients" },
    },
    steps: [
      { title: "Swallow", text: "Chewed food becomes a soft ball called a bolus. Peristalsis moves it down the oesophagus.", focus: ["systems/digestive"], flows: ["eso"] },
      { title: "Churn", text: "The stomach mixes food with acid and enzymes and turns it into chyme.", focus: ["organs/stomach"], flows: ["sto"] },
      { title: "Add bile and enzymes", text: "The liver and gallbladder supply bile while the pancreas supplies enzymes. Both empty into the duodenum.", focus: ["organs/liver", "organs/pancreas", "systems/digestive"], flows: ["bile", "pan"] },
      { title: "Absorb", text: "Contents travel the long small intestine, where villi absorb most nutrients.", focus: ["organs/small-intestine"], flows: ["si"] },
      { title: "To the liver", text: "Absorbed sugars and amino acids flow through the portal vein to the liver for processing.", focus: ["organs/liver"], flows: ["pv"] },
      { title: "Recover water", text: "The large intestine absorbs water and salts, forms stool and moves it toward the rectum.", focus: ["organs/large-intestine"], flows: ["li"] },
    ],
  },
  nervous: {
    title: "Touch something hot",
    flows: { up: { path: "-medianRight", color: CYAN, shape: "dot", count: 16, speed: 1.1, label: "Sensory signal" }, cu: { path: "cordUp", color: CYAN, shape: "dot", count: 10, speed: 1.1, label: "Sensory signal" }, cd: { path: "cordDown", color: GOLD, shape: "dot", count: 10, speed: 1.1, label: "Motor signal" }, down: { path: "medianRight", color: GOLD, shape: "dot", count: 16, speed: 1.1, label: "Motor signal" }, leg: { path: "sciaticLeft", color: GOLD, shape: "dot", count: 16, speed: 0.9, label: "Motor signal" }, leg2: { path: "sciaticRight", color: GOLD, shape: "dot", count: 16, speed: 0.9, label: "Motor signal" }, vag: { path: "vagusLeft", color: VIOLET, shape: "dot", count: 10, speed: 0.6, label: "Autonomic signal" } },
    steps: [
      { title: "Sense", text: "Receptors in the fingertips fire. The signal races up a sensory nerve in the arm.", focus: ["systems/nervous"], flows: ["up"] },
      { title: "Reflex", text: "In the spinal cord the signal is passed straight to motor neurons, so your hand pulls away before you feel pain.", focus: ["systems/nervous"], flows: ["down"] },
      { title: "Inform the brain", text: "The message continues up the cord to the brain, where you become aware of heat and pain.", focus: ["systems/nervous", "organs/brain"], flows: ["cu"] },
      { title: "Respond", text: "The brain sends motor commands back down the cord and out to muscles in the arms and legs.", focus: ["systems/nervous", "organs/brain"], flows: ["cd", "down", "leg", "leg2"] },
      { title: "Background control", text: "Meanwhile the vagus nerve and other autonomic nerves keep adjusting heart rate, breathing and digestion.", focus: ["systems/nervous", "organs/brain"], flows: ["vag"] },
    ],
    note: "The spinal cord and body nerves are schematic: they follow real bones and vessels but aren't from a scan.",
  },
  skeletal: {
    title: "What a skeleton does", flows: {},
    steps: [
      { title: "Central support", text: "The axial skeleton of 80 bones (skull, spine and rib cage) holds you upright.", parts: "vertebra|\\brib$|sacrum|coccyx|sternum|manubrium|frontal bone|parietal bone|occipital bone|temporal bone|sphenoid|ethmoid|maxilla|mandible|zygomatic|atlas|axis$|costal" },
      { title: "Movement", text: "The appendicular skeleton of 126 bones forms the limbs and their girdles. Bones act as levers and joints as pivots.", parts: "femur|tibia|fibula|patella|humerus|radius$|ulna$|scapula|clavicle|hip bone|phalanx|metacarpal|metatarsal|calcaneus|talus|cuneiform|cuboid|navicular|hamate|capitate|lunate|scaphoid|triquetral|trapez|pisiform" },
      { title: "Cushioned joints", text: "Cartilage and the discs between vertebrae absorb load and let surfaces glide.", focus: ["systems/skeletal:cartilage"] },
      { title: "Blood and minerals", text: "Marrow in bones such as the pelvis, vertebrae and sternum makes blood cells, and bone stores most of the body's calcium.", parts: "hip bone|sternum|manubrium|vertebra|sacrum" },
    ],
  },
  muscular: {
    title: "From signal to movement",
    flows: { sig: { path: "cordDown", color: GOLD, shape: "dot", count: 10, speed: 1, label: "Motor signal" }, arm: { path: "medianRight", color: GOLD, shape: "dot", count: 14, speed: 1, label: "Motor signal" }, bl: { path: "arteryArmRight", color: RED, count: 14, label: "Oxygen-rich blood" } },
    steps: [
      { title: "A signal arrives", text: "A motor command travels from the brain through the spinal cord and out along a nerve to the muscle.", flows: ["sig", "arm"], focus: [] },
      { title: "The biceps pulls", text: "Fibres in the biceps shorten, pulling on the forearm so the elbow bends.", parts: "right.*biceps brachii|biceps brachii.*right|right brachialis" },
      { title: "The triceps reverses it", text: "Muscles only pull, so the triceps on the back of the arm contracts to straighten the elbow.", parts: "right.*triceps brachii|triceps brachii.*right" },
      { title: "Fuel and heat", text: "Working muscle draws more blood for oxygen and glucose, and releases heat that keeps you warm.", flows: ["bl"], focus: [] },
      { title: "The muscle you never rest", text: "The diaphragm contracts with every breath, day and night.", focus: ["systems/muscular:diaphragm"] },
    ],
  },
  urinary: {
    title: "From blood to bladder", flows: { ...organProcesses.kidneys.flows, out: organProcesses.bladder.flows.out },
    steps: [
      { title: "Filter", text: "Renal arteries deliver blood to the kidneys, where nephrons filter it.", focus: ["organs/kidneys"], flows: ["a1", "a2"] },
      { title: "Reclaim", text: "Nearly all the water and useful molecules return to the blood, which leaves by the renal veins.", focus: ["organs/kidneys"], flows: ["v1", "v2"] },
      { title: "Transport", text: "Small waves of muscle move urine down the ureters.", focus: ["systems/urinary"], flows: ["u1", "u2"] },
      { title: "Store and release", text: "The bladder stores urine until the brain coordinates emptying through the urethra.", focus: ["organs/bladder", "systems/urinary"], flows: ["out"] },
    ],
  },
};
