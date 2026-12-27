import * as THREE from "three";
import type { LayerState } from "@/lib/anatomy";

export interface TissueUniforms {
  uGhost: { value: number }; uAlpha: { value: number }; uGlow: { value: number };
  uRim: { value: THREE.Color }; uRimPower: { value: number };
}
/**
 * One material for both looks. At uGhost = 0 it is lit tissue with a soft rim light. At 1 it is a hologram whose
 * opacity comes from the view angle (Fresnel), so edges glow and faces are see-through.
 */
export class TissueMaterial extends THREE.MeshStandardMaterial {
  u: TissueUniforms;
  target = { ghost: 0, alpha: 0.5, glow: 0, visible: 1 };
  fade = 0;
  constructor(color: string, rough = 0.5) {
    super({ color, roughness: rough, metalness: 0.02, envMapIntensity: 0.7 });
    this.u = { uGhost: { value: 0 }, uAlpha: { value: 0.5 }, uGlow: { value: 0 }, uRim: { value: new THREE.Color("#4fb8ff") }, uRimPower: { value: 2.2 } };
    this.transparent = true;
  }
  onBeforeCompile = (s: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, this.u);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uGhost, uAlpha, uGlow, uRimPower; uniform vec3 uRim;")
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
        float fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), uRimPower);
        vec3 lit = gl_FragColor.rgb + uRim * fres * (0.22 + uGlow * 0.9) + diffuseColor.rgb * uGlow * 0.22;
        vec3 holo = mix(diffuseColor.rgb * 0.35, uRim, 0.55 + 0.45 * fres) * (0.55 + fres);
        gl_FragColor.rgb = mix(lit, holo, uGhost);
        gl_FragColor.a = opacity * mix(1.0, (0.04 + fres) * uAlpha, uGhost);`);
  };
  customProgramCacheKey() { return "tissue"; }

  setState(s: LayerState) {
    const t = this.target;
    t.visible = s === "off" ? 0 : 1;
    t.ghost = s === "ghost" || s === "faint" ? 1 : 0;
    t.alpha = s === "faint" ? 0.16 : 0.5;
    t.glow = s === "focus" ? 1 : 0;
  }
  /** Eases uniforms toward their targets. Returns whether the mesh should be drawn. */
  tick(dt: number, instant = false) {
    const k = instant ? 1 : 1 - Math.exp(-dt * 7), u = this.u, t = this.target;
    u.uGhost.value += (t.ghost - u.uGhost.value) * k;
    u.uAlpha.value += (t.alpha - u.uAlpha.value) * k;
    u.uGlow.value += (t.glow - u.uGlow.value) * k;
    this.fade += (t.visible - this.fade) * k;
    if (Math.abs(t.visible - this.fade) < 0.01) this.fade = t.visible;
    this.opacity = this.fade;
    const see = u.uGhost.value > 0.02 || this.fade < 0.99;
    if (this.transparent !== see) { this.transparent = see; this.needsUpdate = true; }
    this.depthWrite = u.uGhost.value < 0.5;
    return this.fade > 0.01;
  }
}
