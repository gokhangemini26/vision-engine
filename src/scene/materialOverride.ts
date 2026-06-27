import * as THREE from 'three';
import { ASSET, MaterialClass } from './assetConfig';
import { makeMicroNormal, makeRoughnessVariation } from './textures';

// Cinematic override material set. Built FRESH per override pass (not cached/
// shared) — a shared singleton gets disposed when one <primitive> unmounts
// (React StrictMode mount/unmount/remount) and the reused, disposed material
// then renders black.
// IMPORTANT: glass is a high-clearcoat dark DIELECTRIC, not a transmission
// material — native MeshPhysicalMaterial.transmission renders black under the
// postprocessing EffectComposer, so for a robust override on arbitrary imported
// geometry we use reflective black glass (luminous fresnel edges) instead.
function buildMaterials() {
  const glassNormal = makeMicroNormal(256, 1.1); glassNormal.repeat.set(2, 3);
  const glassRough = makeRoughnessVariation(256, 0.55, 0.3); glassRough.repeat.set(2, 3);
  const brushed = makeMicroNormal(256, 2.2, 0.15, 6); brushed.repeat.set(10, 1);

  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0b0b0d'),
    metalness: 0,
    roughness: 0.08,
    roughnessMap: glassRough,
    normalMap: glassNormal,
    normalScale: new THREE.Vector2(0.05, 0.05),
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    ior: 1.5,
    reflectivity: 0.85,
    envMapIntensity: 1.4,
  });

  const metal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c9a13a'),
    metalness: 1,
    roughness: 0.34,
    normalMap: brushed,
    normalScale: new THREE.Vector2(0.12, 0.02),
    anisotropy: 0.9,
    anisotropyRotation: Math.PI / 2,
    clearcoat: 0.4,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.2,
  });

  const liquid = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#6e3a0d'),
    roughness: 0.18,
    metalness: 0,
    emissive: new THREE.Color('#7a3508'),
    emissiveIntensity: 0.6,
    clearcoat: 0.5,
  });

  return { glass, metal, liquid };
}

export function classifyMesh(mesh: THREE.Mesh): MaterialClass {
  const matName = (Array.isArray(mesh.material) ? mesh.material[0]?.name : mesh.material?.name) || '';
  const hay = `${mesh.name} ${matName}`.toLowerCase();
  const hit = (list: string[]) => list.some((k) => hay.includes(k));
  if (hit(ASSET.classify.label)) return 'label';   // label first — keep its artwork
  if (hit(ASSET.classify.liquid)) return 'liquid';
  if (hit(ASSET.classify.metal)) return 'metal';
  if (hit(ASSET.classify.glass)) return 'glass';
  return 'unknown';
}

/**
 * Replace classified meshes' materials with the cinematic set, PRESERVING all
 * geometry. Label meshes keep their authored artwork; unknown meshes default to
 * glass. Returns the reassignment map for the report HUD.
 */
export function applyMaterialOverride(root: THREE.Object3D): Record<string, string> {
  const { glass, metal, liquid } = buildMaterials();
  const assigned: Record<string, string> = {};
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    mesh.castShadow = true;
    const cls = classifyMesh(mesh);
    switch (cls) {
      case 'metal': mesh.material = metal; break;
      case 'liquid': mesh.material = liquid; break;
      case 'label': break; // keep authored artwork
      default: mesh.material = glass; break; // glass + unknown
    }
    assigned[mesh.name || mesh.uuid.slice(0, 6)] =
      cls === 'label' ? 'label (kept)' : cls === 'unknown' ? 'glass (default)' : cls;
  });
  return assigned;
}

/**
 * Fit the asset to the scene without editing geometry: scale so the bbox height
 * matches targetHeight, then seat the base at baseY and recentre X/Z.
 */
export function computeAutoFit(root: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const scale = size.y > 1e-6 ? ASSET.targetHeight / size.y : 1;
  return {
    scale,
    position: new THREE.Vector3(
      -center.x * scale,
      ASSET.baseY - box.min.y * scale,
      -center.z * scale,
    ),
  };
}
