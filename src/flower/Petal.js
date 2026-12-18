import * as THREE from 'three';
import { createASCIITexture } from './ASCIITexture.js';
import { createASCIIMaterial } from './ASCIIMaterial.js';

/**
 * Creates a tulip petal geometry.
 * The petal is a curved cup-like surface built procedurally.
 *
 * Local coordinates:
 * - origin at the base of the petal (where it attaches to the stem)
 * - petal grows upward along +Y
 * - width along X
 * - cup depth along Z
 */
export function createPetalGeometry({
  height = 1.6,
  width = 0.85,
  segmentsW = 28,
  segmentsH = 40,
  curl = 0.55,        // how much the petal cups inward
  backCurve = 0.25,   // backward lean at base
  tipNarrow = 0.55,   // how pointy the tip is (0..1)
  belly = 0.65        // where the widest point sits (0..1 from base)
} = {}) {
  const vertCount = (segmentsW + 1) * (segmentsH + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  // Width profile: narrow at base, widest at belly, narrows to tip
  function widthProfile(t) {
    // t in [0,1], 0 = base, 1 = tip
    const baseTaper = smoothstep(0.0, 0.18, t);
    const tipTaper = 1.0 - Math.pow(Math.max(0, (t - belly) / Math.max(0.001, 1 - belly)), 1.6);
    const mid = Math.sin(Math.pow(t, 0.85) * Math.PI);
    return baseTaper * mix(tipTaper, mid, 0.55);
  }

  for (let iy = 0; iy <= segmentsH; iy++) {
    const v = iy / segmentsH; // 0 at base, 1 at tip
    const y = v * height;

    // Width at this height
    const w = width * widthProfile(v);

    // Longitudinal curve: petal leans back a bit then forward (tulip cup)
    // backCurve pushes the middle outward, curl pulls the tip inward
    const zBase = Math.sin(v * Math.PI) * backCurve * 0.35;
    const zCurl = Math.pow(v, 1.6) * curl * 0.55;
    const zCenter = zBase - zCurl;

    // Slight S curve for elegance
    const zS = Math.sin(v * Math.PI * 1.2) * 0.06;

    for (let ix = 0; ix <= segmentsW; ix++) {
      const u = ix / segmentsW; // 0..1 across width
      const xNorm = (u - 0.5) * 2; // -1..1

      // Cup shape across width: edges curl inward
      const cup = Math.pow(Math.abs(xNorm), 2.2) * curl * 0.45 * (0.35 + 0.65 * v);
      // Extra curl near tip edges (tulip characteristic)
      const tipCup = Math.pow(Math.abs(xNorm), 1.8) * Math.pow(v, 2.2) * curl * 0.25;

      const x = xNorm * w * 0.5;
      // Taper the very tip to a point
      const tipPinch = 1.0 - Math.pow(v, 6.0) * tipNarrow * Math.abs(xNorm) * 0.3;
      const xFinal = x * tipPinch;
      const z = zCenter + zS + cup + tipCup;

      const idx = iy * (segmentsW + 1) + ix;
      positions[idx * 3] = xFinal;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  // Indices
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

  // Smooth normals a bit by recomputing (BufferGeometry already does decent job)
  geo.attributes.normal.needsUpdate = true;

  return geo;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}
function mix(a, b, t) { return a * (1 - t) + b * t; }

/**
 * Builds a complete petal mesh with ASCII material.
 */
export function createPetal(options = {}) {
  const {
    height = 1.6,
    width = 0.85,
    curl = 0.55,
    backCurve = 0.25,
    tipNarrow = 0.55,
    belly = 0.65,
    color = '#d84b8a',
    glowColor = '#ff7fbe',
    accentColor = '#7ff2e6',
    textureSeed = 1,
    uvScale = [2.2, 3.2],
    name = 'petal'
  } = options;

  const geometry = createPetalGeometry({ height, width, curl, backCurve, tipNarrow, belly });

  const map = createASCIITexture({
    width: 1024,
    height: 1024,
    tint: color,
    accent: accentColor,
    fontSize: 22,
    lineHeight: 28,
    mode: 'petal',
    seed: textureSeed
  });

  const material = createASCIIMaterial({
    map,
    baseColor: new THREE.Color(color),
    glowColor: new THREE.Color(glowColor),
    accentColor: new THREE.Color(accentColor),
    uvScale: new THREE.Vector2(uvScale[0], uvScale[1]),
    uvOffset: new THREE.Vector2(Math.random() * 0.5, Math.random() * 0.5),
    timeOffset: Math.random() * 10,
    rimStrength: 1.1,
    fresnelPower: 2.2
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false; // petals bend a lot during animation

  // Pivot group so we can rotate around the base
  const group = new THREE.Group();
  group.name = name + '-pivot';
  group.add(mesh);

  return { group, mesh, material, map, geometry };
}
