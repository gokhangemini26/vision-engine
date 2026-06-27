import * as THREE from 'three';

export interface TextureInfo {
  slot: string;
  material: string;
  width: number;
  height: number;
  powerOfTwo: boolean;
}

export interface MaterialSlot {
  name: string;
  type: string;
  maps: string[];
}

export interface AssetReport {
  name: string;
  triangles: number;
  vertices: number;
  meshes: number;
  materialSlots: MaterialSlot[];
  textures: TextureInfo[];
  maxTextureRes: number;
  /** Source bounding-box size BEFORE any auto-fit (units as authored). */
  size: { x: number; y: number; z: number };
  /** Heuristic guess at authored units from height. */
  unitGuess: string;
  /** Where the origin sits inside the bbox (0..1 per axis; 0.5 = centred). */
  pivot: { x: number; y: number; z: number };
  pivotNote: string;
  warnings: string[];
}

const isPow2 = (n: number) => (n & (n - 1)) === 0 && n > 0;

const TEX_SLOTS = [
  'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap',
  'emissiveMap', 'clearcoatMap', 'transmissionMap',
] as const;

/**
 * Validate a loaded GLB scene under the production pipeline. Pure inspection —
 * never mutates the asset. Returns a report and logs it to the console.
 */
export function validateGltf(root: THREE.Object3D, name = 'asset'): AssetReport {
  let triangles = 0;
  let vertices = 0;
  let meshes = 0;
  const slots = new Map<string, MaterialSlot>();
  const textures: TextureInfo[] = [];
  const seenTex = new Set<string>();

  root.updateWorldMatrix(true, true);

  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    meshes++;
    const g = mesh.geometry;
    const pos = g.getAttribute('position');
    if (pos) vertices += pos.count;
    triangles += g.index ? g.index.count / 3 : (pos ? pos.count / 3 : 0);

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      const mm = m as THREE.MeshStandardMaterial;
      const maps = TEX_SLOTS.filter((s) => (mm as any)[s]);
      if (!slots.has(m.uuid)) {
        slots.set(m.uuid, { name: m.name || '(unnamed)', type: m.type, maps });
      }
      for (const s of TEX_SLOTS) {
        const tex = (mm as any)[s] as THREE.Texture | undefined;
        const img = tex?.image;
        if (tex && img && !seenTex.has(tex.uuid)) {
          seenTex.add(tex.uuid);
          const w = img.width || img.videoWidth || 0;
          const h = img.height || img.videoHeight || 0;
          textures.push({ slot: s, material: m.name || '(unnamed)', width: w, height: h, powerOfTwo: isPow2(w) && isPow2(h) });
        }
      }
    }
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // pivot: fraction of the bbox at which the origin (0,0,0) sits, per axis
  const frac = (min: number, s: number) => (s > 1e-6 ? (0 - min) / s : 0.5);
  const pivot = {
    x: +frac(box.min.x, size.x).toFixed(3),
    y: +frac(box.min.y, size.y).toFixed(3),
    z: +frac(box.min.z, size.z).toFixed(3),
  };

  const h = size.y;
  const unitGuess =
    h > 300 ? 'likely millimetres' : h > 10 ? 'likely centimetres' : h > 0.001 ? 'metres / scene units' : 'degenerate';

  let pivotNote = 'centred';
  if (pivot.y < 0.12) pivotNote = 'origin at base (floor pivot)';
  else if (pivot.y > 0.88) pivotNote = 'origin at top';
  else if (Math.abs(pivot.x - 0.5) > 0.15 || Math.abs(pivot.z - 0.5) > 0.15) pivotNote = 'origin off-centre (X/Z)';

  const maxTextureRes = textures.reduce((m, t) => Math.max(m, t.width, t.height), 0);

  const warnings: string[] = [];
  if (triangles > 250000) warnings.push(`High poly count (${Math.round(triangles).toLocaleString()} tris) — consider decimation for web.`);
  if (textures.some((t) => !t.powerOfTwo)) warnings.push('Non power-of-two texture(s) — mipmapping/compression may suffer.');
  if (maxTextureRes > 4096) warnings.push(`Texture > 4K (${maxTextureRes}px) — heavy for a single hero on web.`);
  if (h > 10 || h < 0.05) warnings.push(`Source height ${h.toFixed(2)} (${unitGuess}) — auto-fit will normalize scale.`);
  if (slots.size === 0) warnings.push('No materials found.');

  const report: AssetReport = {
    name,
    triangles: Math.round(triangles),
    vertices,
    meshes,
    materialSlots: [...slots.values()],
    textures,
    maxTextureRes,
    size: { x: +size.x.toFixed(3), y: +size.y.toFixed(3), z: +size.z.toFixed(3) },
    unitGuess,
    pivot,
    pivotNote,
    warnings,
  };

  // eslint-disable-next-line no-console
  console.groupCollapsed(`%c[asset-validation] ${name}`, 'color:#caa544;font-weight:600');
  console.table({
    triangles: report.triangles,
    vertices: report.vertices,
    meshes: report.meshes,
    materialSlots: report.materialSlots.length,
    textures: report.textures.length,
    maxTextureRes: report.maxTextureRes,
    size: `${report.size.x} × ${report.size.y} × ${report.size.z}`,
    units: report.unitGuess,
    pivot: `${report.pivot.x}, ${report.pivot.y}, ${report.pivot.z} (${report.pivotNote})`,
  });
  if (report.warnings.length) console.warn('warnings:', report.warnings);
  console.groupEnd();

  return report;
}
