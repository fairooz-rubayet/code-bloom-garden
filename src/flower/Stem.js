import * as THREE from 'three';
import { createASCIITexture } from './ASCIITexture.js';
import { createASCIIMaterial } from './ASCIIMaterial.js';

export function createStem(options = {}) {
  const {
    height = 2.2,
    radiusBottom = 0.07,
    radiusTop = 0.045,
    color = '#4ea86a',
    glowColor = '#7edc8a',
    accentColor = '#b7ffd0'
  } = options;

  // A gentle S-curve for the stem
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.02, height * 0.25, 0.03),
    new THREE.Vector3(-0.03, height * 0.55, -0.01),
    new THREE.Vector3(0.01, height * 0.82, 0.02),
    new THREE.Vector3(0.0, height, 0.0)
  ]);

  // Build a tapered tube manually so we can control radius along length
  const tubularSegments = 64;
  const radialSegments = 12;
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const vertCount = (tubularSegments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const pos = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = THREE.MathUtils.lerp(radiusBottom, radiusTop, Math.pow(t, 0.7));

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = Math.cos(v);

      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;

      const idx = i * (radialSegments + 1) + j;
      positions[idx * 3] = pos.x + r * nx;
      positions[idx * 3 + 1] = pos.y + r * ny;
      positions[idx * 3 + 2] = pos.z + r * nz;

      normals[idx * 3] = nx;
      normals[idx * 3 + 1] = ny;
      normals[idx * 3 + 2] = nz;

      uvs[idx * 2] = j / radialSegments;
      uvs[idx * 2 + 1] = t;
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = a + 1;
      const c = a + (radialSegments + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  const map = createASCIITexture({
    width: 512,
    height: 1024,
    tint: '#6fd48c',
    accent: accentColor,
    fontSize: 18,
    lineHeight: 24,
    mode: 'stem',
    seed: 77
  });
  // Repeat texture along the stem
  map.repeat.set(1.5, 4.0);

  const material = createASCIIMaterial({
    map,
    baseColor: new THREE.Color(color),
    glowColor: new THREE.Color(glowColor),
    accentColor: new THREE.Color(accentColor),
    uvScale: new THREE.Vector2(1.5, 4.0),
    uvOffset: new THREE.Vector2(0, 0),
    timeOffset: 2.0,
    rimStrength: 0.7,
    fresnelPower: 2.8,
    doubleSide: false,
    depthWrite: true
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'stem';
  mesh.frustumCulled = false;

  return { mesh, material, map, geometry, curve, height };
}
