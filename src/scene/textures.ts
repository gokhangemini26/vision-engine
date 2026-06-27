import * as THREE from 'three';

// Smooth value-noise sampler on a small periodic grid (returns 0..1).
function valueNoise(grid = 16) {
  const g: number[] = [];
  for (let i = 0; i < grid * grid; i++) g.push(Math.random());
  const at = (x: number, y: number) => {
    x = ((x % grid) + grid) % grid;
    y = ((y % grid) + grid) % grid;
    return g[y * grid + x];
  };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = u * grid;
    const y = v * grid;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = fade(x - x0);
    const fy = fade(y - y0);
    const a = lerp(at(x0, y0), at(x0 + 1, y0), fx);
    const b = lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx);
    return lerp(a, b, fy);
  };
}

/**
 * Micro-surface normal map. Real glass and metal are never optically perfect —
 * this breaks up reflections so the surface reads as a physical object, not a
 * math primitive. anisoX/anisoY stretch the noise (use for brushed metal).
 */
export function makeMicroNormal(size = 256, strength = 1.4, anisoX = 1, anisoY = 1) {
  const noise = valueNoise(24);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const h = (x: number, y: number) =>
    noise((((x / size) * anisoX) % 1 + 1) % 1, (((y / size) * anisoY) % 1 + 1) % 1);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hl = h(x - 1, y);
      const hr = h(x + 1, y);
      const hd = h(x, y - 1);
      const hu = h(x, y + 1);
      let nx = (hl - hr) * strength;
      let ny = (hd - hu) * strength;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      const i = (y * size + x) * 4;
      d[i] = (nx * 0.5 + 0.5) * 255;
      d[i + 1] = (ny * 0.5 + 0.5) * 255;
      d[i + 2] = (nz / len * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Roughness variation map — faint smudges/fingerprints so speculars aren't
 * uniform. Mid-grey base with soft darker/brighter blobs.
 */
export function makeRoughnessVariation(size = 256, base = 0.5, amp = 0.18) {
  const noise = valueNoise(10);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = noise(x / size, y / size);
      const v = THREE.MathUtils.clamp(base + (n - 0.5) * 2 * amp, 0, 1) * 255;
      const i = (y * size + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Etched wordmark — white glyphs on black, used simultaneously as alphaMap
 * (where the letters are) and bumpMap (tactile relief). System font, no fetch.
 */
export function makeEtchedLabel(text = 'SÉDUIRE') {
  const w = 1024;
  const h = 320;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '300 150px "Helvetica Neue", Helvetica, Arial, sans-serif';
  // generous tracking for a luxury wordmark
  const letters = text.split('');
  const spacing = 86;
  const total = (letters.length - 1) * spacing;
  letters.forEach((ch, i) => ctx.fillText(ch, w / 2 - total / 2 + i * spacing, h / 2));
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}
