// ============================================================
// Production asset pipeline — configuration
// ============================================================
// The final hero comes from a GLB. The procedural flacon is FALLBACK ONLY
// (missing file, load error, or GLB_URL = null).

export interface AssetConfig {
  /** Path under /public, or null to force the procedural fallback. */
  url: string | null;
  /** Replace imported materials with the cinematic glass/metal set. */
  materialOverride: boolean;
  /** Normalize source scale + pivot to the scene without touching geometry. */
  autoFit: boolean;
  /** Target world height the asset is fit to (matches the procedural flacon). */
  targetHeight: number;
  /** World-space Y the asset base is seated at. */
  baseY: number;
  /**
   * Mesh classification for geometry-preserving material override.
   * Matched (case-insensitive) against mesh name, then material name.
   */
  classify: {
    glass: string[];
    metal: string[];
    liquid: string[];
    label: string[];
  };
}

export const ASSET: AssetConfig = {
  url: '/bottle.glb',
  materialOverride: true,
  autoFit: true,
  targetHeight: 2.15,
  baseY: -0.7,
  classify: {
    glass: ['glass', 'body', 'bottle', 'flacon'],
    metal: ['cap', 'gold', 'metal', 'collar', 'lid', 'pump'],
    liquid: ['liquid', 'fluid', 'perfume', 'juice'],
    label: ['label', 'text', 'logo', 'decal'],
  },
};

export type MaterialClass = 'glass' | 'metal' | 'liquid' | 'label' | 'unknown';
