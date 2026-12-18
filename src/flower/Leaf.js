import * as THREE from 'three';
import { createASCIITexture } from './ASCIITexture.js';
import { createASCIIMaterial } from './ASCIIMaterial.js';

/**
 * Creates a long tulip leaf geometry.
 * Similar to a petal but longer, thinner, with a gentle arch.
 */
export function createLeafGeometry({
  length = 1.8,
  width = 0.32,
  segmentsW = 20,
  segmentsH = 48,
  arch = 0.45,
  twist = 0.15,
  curl = 0.18
} = {}) {
  const vertCount = (segmentsW + 1) * (segmentsH + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  function widthProfile(t) {
    const base = smoothstep(0.0, 0.12, t);
    const tip = 1.0 - Math.pow(t, 2.8);
    const belly = Math.sin(Math.pow(t, 0.9) * Math.PI);
    return base * mix(tip, belly, 0.5);
  }

  for (let iy = 0; iy <= segmentsH; iy++) {
    const v = iy / segmentsH;
    const y = v * length;

    const w = width * widthProfile(v);

    // Arch: leaf curves outward then slightly back
    const zArch = Math.sin(v * Math.PI) * arch * 0.6 - Math.pow(v, 2.0) * arch * 0.25;
    // gentle sideways drift
    const xDrift = Math.sin(v * Math.PI * 0.8) * twist * 0.25;

    for (let ix = 0; ix <= segmentsW; ix++) {
      const u = ix / segmentsW;
      const xNorm = (u - 0.5) * 2;

      const cup = Math.pow(Math.abs(xNorm), 2.0) * curl * (0.2 + 0.8 * v);
      const x = xNorm * w * 0.5 + xDrift;
      const z = zArch + cup;

      const idx = iy * (segmentsW + 1) + ix;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let iy = 0; iy < segmentsH; iy++) {
    for (let ix = 0; ix < segmentsW; ix++) {
      const a = iy * (segmentsW + 1) + ix;
      const b = a + 1;
      const c = a + (segmentsW + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}
function mix(a, b, t) { return a * (1 - t) + b * t; }

export function createLeaf(options = {}) {
  const {
    length = 1.8,
    width = 0.32,
    arch = 0.45,
    twist = 0.15,
    curl = 0.18,
    color = '#4da66a',
    glowColor = '#8be59c',
    accentColor = '#b7ffd0',
    textureSeed = 101,
    uvScale = [1.2, 3.5],
    name = 'leaf'
  } = options;

  const geometry = createLeafGeometry({ length, width, arch, twist, curl });

  const map = createASCIITexture({
    width: 512,
    height: 1024,
    tint: '#7ad08f',
    accent: accentColor,
    fontSize: 18,
    lineHeight: 24,
    mode: 'leaf',
    seed: textureSeed
  });

  const material = createASCIIMaterial({
    map,
    baseColor: new THREE.Color(color),
    glowColor: new THREE.Color(glowColor),
    accentColor: new THREE.Color(accentColor),
    uvScale: new THREE.Vector2(uvScale[0], uvScale[1]),
    uvOffset: new THREE.Vector2(Math.random() * 0.4, Math.random() * 0.4),
    timeOffset: Math.random() * 10,
    rimStrength: 0.8,
    fresnelPower: 2.4
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false;

  const group = new THREE.Group();
  group.name = name + '-pivot';
  group.add(mesh);

  return { group, mesh, material, map, geometry };
}
