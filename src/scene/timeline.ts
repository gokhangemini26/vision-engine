// ============================================================
// SÉDUIRE — Noir Absolu :: Cinematic Timeline (Reality Pass)
// ------------------------------------------------------------
// Absolute clock-driven timeline (NOT scroll). The Director samples
// each track per frame and writes it into camera / lights / effects.
// A separate handheld layer adds inertia, breathing and micro-vibration
// on top of these "intended" poses so the rig reads as a real operator.
//
//   0 – 5s    almost dark — edge reflection + a single glass highlight
//   5 – 12s   materials reveal — glass edge, liquid refraction, metal
//   12 – 20s  full hero reveal, settling to stillness
//   20s+      interactive orbit
// ============================================================

export type Vec3 = [number, number, number];

export const DURATION = 20;
export const HANDOFF = 20;

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface VKey { t: number; v: Vec3 }
interface SKey { t: number; v: number }

export function sampleVec(keys: VKey[], time: number): Vec3 {
  if (time <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1];
  if (time >= last.t) return last.v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (time >= a.t && time <= b.t) {
      const u = easeInOut(clamp01((time - a.t) / (b.t - a.t)));
      return [
        a.v[0] + (b.v[0] - a.v[0]) * u,
        a.v[1] + (b.v[1] - a.v[1]) * u,
        a.v[2] + (b.v[2] - a.v[2]) * u,
      ];
    }
  }
  return last.v;
}

export function sampleScalar(keys: SKey[], time: number): number {
  if (time <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1];
  if (time >= last.t) return last.v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (time >= a.t && time <= b.t) {
      const u = easeInOut(clamp01((time - a.t) / (b.t - a.t)));
      return a.v + (b.v - a.v) * u;
    }
  }
  return last.v;
}

// ---- Intended camera pose (handheld layer added on top in the Director) ----
export const camPos: VKey[] = [
  { t: 0,    v: [0, 0.5, 9.5] },     // void — far, suspended
  { t: 3,    v: [0, 0.45, 7.8] },    // slow controlled push, still dark
  { t: 5,    v: [1.0, 0.1, 3.6] },   // arrive at the surface
  { t: 8,    v: [0.7, -0.05, 2.8] }, // macro — riding the amber lower body
  { t: 10.5, v: [-0.7, -0.05, 2.8] },// slow arc to the opposite facet
  { t: 12,   v: [-0.2, 0.2, 3.3] },  // lift off the surface
  { t: 15,   v: [0, 0.5, 5.3] },     // hero composition
  { t: 20,   v: [0, 0.5, 5.3] },     // settled, still
];

export const camTarget: VKey[] = [
  { t: 0,    v: [0, 0.25, 0] },
  { t: 3,    v: [0, 0.25, 0] },
  { t: 5,    v: [0.2, 0.0, 0] },
  { t: 8,    v: [0.15, -0.1, 0] },
  { t: 10.5, v: [-0.15, -0.1, 0] },
  { t: 12,   v: [0, 0.05, 0] },
  { t: 15,   v: [0, 0.28, 0] },
  { t: 20,   v: [0, 0.28, 0] },
];

export const focusPos: VKey[] = [
  { t: 0,    v: [0, 0.25, 0] },
  { t: 5,    v: [0.25, 0.0, 0.18] },
  { t: 8,    v: [0.2, -0.1, 0.18] },
  { t: 10.5, v: [-0.2, -0.1, 0.18] },
  { t: 12,   v: [0, 0.05, 0.1] },
  { t: 15,   v: [0, 0.25, 0.05] },
  { t: 20,   v: [0, 0.25, 0.05] },
];

export const fovTrack: SKey[] = [
  { t: 0, v: 24 }, { t: 3, v: 26 }, { t: 5, v: 24 },
  { t: 8, v: 23 }, { t: 10.5, v: 23 }, { t: 12, v: 24 }, { t: 20, v: 24 },
];

export const bokehTrack: SKey[] = [
  { t: 0, v: 1.5 }, { t: 5, v: 2.2 }, { t: 9, v: 2.3 }, { t: 13, v: 2.0 }, { t: 20, v: 1.8 },
];

// Master exposure — the iris. Deep dark to 5s, materials mid, hero full.
export const exposureTrack: SKey[] = [
  { t: 0, v: 0.015 }, { t: 3, v: 0.03 }, { t: 5, v: 0.09 }, { t: 8, v: 0.45 },
  { t: 12, v: 0.88 }, { t: 16, v: 0.9 }, { t: 18, v: 0.86 }, { t: 20, v: 0.86 },
];

// ---- Lighting — one dominant motivated key, deep negative fill ----
export const keyTrack: SKey[] = [
  { t: 0, v: 0 }, { t: 5, v: 0 }, { t: 7, v: 0.25 },
  { t: 10, v: 0.7 }, { t: 14, v: 1.0 }, { t: 20, v: 0.95 },
];
export const fillTrack: SKey[] = [
  { t: 0, v: 0 }, { t: 7, v: 0 }, { t: 9, v: 0.2 }, { t: 14, v: 0.3 }, { t: 20, v: 0.28 },
];
export const rimTrack: SKey[] = [
  { t: 0, v: 0 }, { t: 4, v: 0.12 }, { t: 6, v: 1.7 }, // FIRST LIGHT — rim before key
  { t: 9, v: 1.5 }, { t: 14, v: 1.5 }, { t: 20, v: 1.4 },
];
export const ambTrack: SKey[] = [
  { t: 0, v: 0.01 }, { t: 6, v: 0.025 }, { t: 10, v: 0.045 }, { t: 16, v: 0.05 }, { t: 20, v: 0.045 },
];

// Warm backlight transmitting amber through the liquid (materials beat), then dark.
export const backLightTrack: SKey[] = [
  { t: 0, v: 0 }, { t: 5, v: 0 }, { t: 7, v: 7 }, { t: 10, v: 8 },
  { t: 12, v: 4 }, { t: 15, v: 0 }, { t: 20, v: 0 },
];

// ---- Post + atmosphere (controlled, deep blacks) ----
export const bloomTrack: SKey[] = [
  { t: 0, v: 0.2 }, { t: 7, v: 0.4 }, { t: 12, v: 0.6 }, { t: 16, v: 0.7 }, { t: 20, v: 0.65 },
];
export const fogTrack: SKey[] = [
  { t: 0, v: 0.17 }, { t: 5, v: 0.12 }, { t: 9, v: 0.05 }, { t: 13, v: 0.025 }, { t: 20, v: 0.02 },
];
