// ============================================================
// SÉDUIRE — sample hero asset generator
// ------------------------------------------------------------
// Produces public/bottle.glb: a PLACEHOLDER cinema-pipeline test asset.
// NOT a final hero — it exists so the loader / material-override /
// validation-report / inspection rig have a real, multi-material,
// textured GLB to exercise. A production artist asset drops in over it.
//
// Deliberately authored to stress the validator:
//   • units in millimetres (body ~88mm tall)  → tests scale handling
//   • origin at the base, not the centre        → tests pivot reporting
//   • 3 named material slots (Body_Glass / Cap_Gold / Label)
//   • one 256² baseColor texture on the label   → tests texture-res report
//
// Run:  npm run make:sample
// ============================================================
import zlib from 'node:zlib';
import { Document, NodeIO } from '@gltf-transform/core';

// ---------- minimal PNG encoder (RGBA8) ----------
function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (~c) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit, RGBA
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}
function labelTexture(size = 256) {
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      // dark plate with a thin gold border + centre band (stand-in label)
      const edge = x < 10 || x > size - 10 || y < 10 || y > size - 10;
      const band = y > size * 0.42 && y < size * 0.58;
      const gold = edge || band;
      px[i] = gold ? 201 : 18;
      px[i + 1] = gold ? 161 : 14;
      px[i + 2] = gold ? 58 : 10;
      px[i + 3] = 255;
    }
  }
  return encodePNG(size, size, px);
}

// ---------- geometry helpers ----------
const spherify = (x, y, z) => {
  const x2 = x * x, y2 = y * y, z2 = z * z;
  return [
    x * Math.sqrt(1 - y2 / 2 - z2 / 2 + (y2 * z2) / 3),
    y * Math.sqrt(1 - z2 / 2 - x2 / 2 + (z2 * x2) / 3),
    z * Math.sqrt(1 - x2 / 2 - y2 / 2 + (x2 * y2) / 3),
  ];
};

// Rounded box centred at origin, then shifted so base sits at y=0.
function roundedBox(hw, hh, hd, seg = 14, round = 0.18) {
  const pos = [];
  const idx = [];
  const faces = [
    { o: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    { o: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
    { o: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
    { o: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
    { o: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
    { o: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  ];
  for (const f of faces) {
    const base = pos.length / 3;
    for (let j = 0; j <= seg; j++) {
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * 2 - 1;
        const b = (j / seg) * 2 - 1;
        const c = [
          f.o[0] + f.u[0] * a + f.v[0] * b,
          f.o[1] + f.u[1] * a + f.v[1] * b,
          f.o[2] + f.u[2] * a + f.v[2] * b,
        ];
        const s = spherify(c[0], c[1], c[2]);
        const p = [
          (c[0] + (s[0] - c[0]) * round) * hw,
          (c[1] + (s[1] - c[1]) * round) * hh,
          (c[2] + (s[2] - c[2]) * round) * hd,
        ];
        pos.push(p[0], p[1] + hh, p[2]); // shift up so base at y=0
      }
    }
    for (let j = 0; j < seg; j++) {
      for (let i = 0; i < seg; i++) {
        const r = base + j * (seg + 1) + i;
        idx.push(r, r + 1, r + seg + 1, r + 1, r + seg + 2, r + seg + 1);
      }
    }
  }
  return { pos, idx };
}

function cylinder(r, h, y0, seg = 48) {
  const pos = [];
  const idx = [];
  for (let s = 0; s <= seg; s++) {
    const a = (s / seg) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    pos.push(x, y0, z, x, y0 + h, z);
  }
  for (let s = 0; s < seg; s++) {
    const b = s * 2;
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  // caps
  const topC = pos.length / 3; pos.push(0, y0 + h, 0);
  const botC = pos.length / 3; pos.push(0, y0, 0);
  for (let s = 0; s < seg; s++) {
    idx.push(topC, s * 2 + 1, s * 2 + 3);
    idx.push(botC, s * 2 + 2, s * 2);
  }
  return { pos, idx };
}

function computeNormals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { n[i] += nx; n[i + 1] += ny; n[i + 2] += nz; }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
  }
  return n;
}

// ---------- build the document ----------
const doc = new Document();
const buffer = doc.createBuffer();

function addMesh(name, geo, material, uv) {
  const pos = new Float32Array(geo.pos);
  const idx = new Uint32Array(geo.idx);
  const nrm = computeNormals(geo.pos, geo.idx);
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nrm).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(idx).setBuffer(buffer))
    .setMaterial(material);
  if (uv) prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(buffer));
  const mesh = doc.createMesh(name).addPrimitive(prim);
  return doc.createNode(name).setMesh(mesh);
}

const glass = doc.createMaterial('Body_Glass')
  .setBaseColorFactor([0.82, 0.86, 0.9, 0.35]).setMetallicFactor(0).setRoughnessFactor(0.08);
const gold = doc.createMaterial('Cap_Gold')
  .setBaseColorFactor([0.79, 0.63, 0.23, 1]).setMetallicFactor(1).setRoughnessFactor(0.3);
const tex = doc.createTexture('Label_BaseColor').setImage(labelTexture(256)).setMimeType('image/png');
const labelMat = doc.createMaterial('Label').setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(tex);

// body ~ 55 × 88 × 28 mm, base at y=0
const body = addMesh('Body_Glass', roundedBox(27.5, 44, 14, 16, 0.2), glass);
const cap = addMesh('Cap_Gold', cylinder(14, 22, 88, 64), gold);
const labelQuad = {
  pos: [-18, 28, 14.2, 18, 28, 14.2, 18, 52, 14.2, -18, 52, 14.2],
  idx: [0, 1, 2, 0, 2, 3],
};
const label = addMesh('Label', labelQuad, labelMat, [0, 1, 1, 1, 1, 0, 0, 0]);

const root = doc.createNode('SEDUIRE_Bottle').addChild(body).addChild(cap).addChild(label);
doc.createScene('Scene').addChild(root);

await new NodeIO().write('public/bottle.glb', doc);
const tris = (roundedBox(1, 1, 1, 16).idx.length + cylinder(1, 1, 0, 64).idx.length + 6) / 3;
console.log(`✓ public/bottle.glb written — ~${tris} tris, 3 material slots, 1×256² texture, mm scale, base pivot`);
