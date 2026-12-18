import * as THREE from 'three';
import { createPetal } from './Petal.js';
import { createStem } from './Stem.js';
import { createLeaf } from './Leaf.js';
import { updateASCIIMaterial } from './ASCIIMaterial.js';
import { shimmerTexture, createASCIITexture } from './ASCIITexture.js';

export class Tulip {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.options = options;
    this.group = new THREE.Group();
    this.group.name = options.name || 'tulip';
    this.scene.add(this.group);

    this.petals = []; // { group, mesh, material, map, type, index, closed, open }
    this.materials = [];
    this.maps = [];

    this.swayPhase = options.swayPhase ?? Math.random() * Math.PI * 2;
    this.swayAmount = options.swayAmount ?? 1;
    this.seed = options.seed ?? Math.floor(Math.random() * 1000);

    const p = options.palette || {};
    this.palette = {
      outer: p.outer || ['#d84b86', '#c94a84', '#de5a96'],
      outerGlow: p.outerGlow || ['#ff7fbc', '#ff6fb2', '#ff8ac5'],
      inner: p.inner || ['#e86aa5', '#d45f98', '#ef78b0'],
      innerGlow: p.innerGlow || ['#ff9fd0', '#ff8fc4', '#ffa8d6'],
      accent: p.accent || '#7ff2e6',
      stem: p.stem || '#3f8f5a',
      stemGlow: p.stemGlow || '#7fe09a',
      stemAccent: p.stemAccent || '#baffc9',
      leaf: p.leaf || '#3f9a5f',
      leafGlow: p.leafGlow || '#84e8a0',
      leafAccent: p.leafAccent || '#c8ffd8',
      core: p.core || '#ffd27a',
      coreGlow: p.coreGlow || '#ffe0a0'
    };

    this.buildStem();
    this.buildLeaves();
    this.buildPetals();
    this.buildCore();

    // Overall placement
    const pos = options.position || { x: 0, y: -1.35, z: 0 };
    this.group.position.set(pos.x, pos.y, pos.z);

    const s = options.scale ?? 1;
    this.group.scale.setScalar(s);
    this.baseScale = s;

    this.group.rotation.y = options.rotationY ?? 0;
  }

  buildStem() {
    this.stem = createStem({
      height: this.options.stemHeight ?? 2.35,
      radiusBottom: 0.075,
      radiusTop: 0.042,
      color: this.palette.stem,
      glowColor: this.palette.stemGlow,
      accentColor: this.palette.stemAccent
    });
    this.group.add(this.stem.mesh);
    this.materials.push(this.stem.material);
    this.maps.push(this.stem.map);
  }

  buildLeaves() {
    this.leaves = [];

    const leafConfigs = [
      {
        name: 'leaf-left',
        length: 2.1,
        width: 0.34,
        arch: 0.55,
        twist: -0.2,
        curl: 0.16,
        y: 0.35,
        rotY: Math.PI * 0.55,
        rotZ: 0.35,
        rotX: 0.25,
        scale: 1.0,
        seed: this.seed + 101
      },
      {
        name: 'leaf-right',
        length: 1.85,
        width: 0.30,
        arch: 0.48,
        twist: 0.18,
        curl: 0.14,
        y: 0.55,
        rotY: -Math.PI * 0.35,
        rotZ: -0.42,
        rotX: 0.30,
        scale: 0.95,
        seed: this.seed + 202
      }
    ];

    for (const cfg of leafConfigs) {
      const leaf = createLeaf({
        length: cfg.length,
        width: cfg.width,
        arch: cfg.arch,
        twist: cfg.twist,
        curl: cfg.curl,
        color: this.palette.leaf,
        glowColor: this.palette.leafGlow,
        accentColor: this.palette.leafAccent,
        textureSeed: cfg.seed,
        uvScale: [1.1, 3.4],
        name: cfg.name
      });

      leaf.group.position.set(0, cfg.y, 0);
      leaf.group.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
      leaf.group.scale.setScalar(cfg.scale);

      // Store base rotation for animation
      leaf.baseRotation = leaf.group.rotation.clone();
      leaf.baseScale = cfg.scale;

      this.group.add(leaf.group);
      this.leaves.push(leaf);
      this.materials.push(leaf.material);
      this.maps.push(leaf.map);
    }
  }

  buildPetals() {
    const topY = this.stem.height; // attach point

    // Outer petals: larger, wrap around
    const outerConfigs = [
      { angle: 0,                 color: this.palette.outer[0], glow: this.palette.outerGlow[0], height: 1.55, width: 0.95, curl: 0.62 },
      { angle: (Math.PI * 2) / 3, color: this.palette.outer[1], glow: this.palette.outerGlow[1], height: 1.52, width: 0.92, curl: 0.60 },
      { angle: (Math.PI * 4) / 3, color: this.palette.outer[2], glow: this.palette.outerGlow[2], height: 1.58, width: 0.96, curl: 0.64 }
    ];

    // Inner petals: slightly smaller, offset rotation, different tones
    const innerConfigs = [
      { angle: Math.PI / 3,       color: this.palette.inner[0], glow: this.palette.innerGlow[0], height: 1.38, width: 0.80, curl: 0.52 },
      { angle: Math.PI,           color: this.palette.inner[1], glow: this.palette.innerGlow[1], height: 1.35, width: 0.78, curl: 0.50 },
      { angle: (Math.PI * 5) / 3, color: this.palette.inner[2], glow: this.palette.innerGlow[2], height: 1.40, width: 0.82, curl: 0.54 }
    ];

    const makePetalSet = (configs, type, radiusOffset, openAngleBase, zOffset) => {
      configs.forEach((cfg, i) => {
        const petal = createPetal({
          height: cfg.height,
          width: cfg.width,
          curl: cfg.curl,
          backCurve: 0.22,
          tipNarrow: 0.45,
          belly: 0.62,
          color: cfg.color,
          glowColor: cfg.glow,
          accentColor: this.palette.accent,
          textureSeed: this.seed + (type === 'outer' ? 10 : 50) + i * 13,
          uvScale: [2.1, 3.0],
          name: `${type}-petal-${i}`
        });

        // Position at top of stem, arranged in a ring
        const ringR = radiusOffset;
        const px = Math.sin(cfg.angle) * ringR;
        const pz = Math.cos(cfg.angle) * ringR;
        petal.group.position.set(px, topY + zOffset, pz);

        // Orient petal so it faces outward from center
        // Default petal grows along +Y in local space. We rotate around X to tilt outward,
        // and around Y to face the right direction.
        petal.group.rotation.order = 'YXZ';
        petal.group.rotation.y = cfg.angle;

        // Store animation parameters
        petal.data = {
          type,
          index: i,
          angle: cfg.angle,
          // Closed state: petals point mostly upward, hugging the center
          closed: {
            rotX: -0.18,            // slight inward tilt
            rotZ: 0,
            scaleY: 0.55,
            scaleXZ: 0.65,
            y: topY - 0.25
          },
          // Open state: petals tilt outward gracefully
          open: {
            rotX: openAngleBase + (i % 2 === 0 ? 0.06 : -0.04),
            rotZ: (i === 1 ? -0.04 : 0.03) * (type === 'outer' ? 1 : -1),
            scaleY: 1.0,
            scaleXZ: 1.0,
            y: topY + zOffset
          },
          ringR
        };

        // Apply closed state initially
        petal.group.rotation.x = petal.data.closed.rotX;
        petal.group.rotation.z = petal.data.closed.rotZ;
        petal.group.scale.set(petal.data.closed.scaleXZ, petal.data.closed.scaleY, petal.data.closed.scaleXZ);
        petal.group.position.y = petal.data.closed.y;

        this.group.add(petal.group);
        this.petals.push(petal);
        this.materials.push(petal.material);
        this.maps.push(petal.map);
      });
    };

    // Outer petals open wider
    makePetalSet(outerConfigs, 'outer', 0.06, 0.62, 0.0);
    // Inner petals open less, sit slightly higher
    makePetalSet(innerConfigs, 'inner', 0.035, 0.38, 0.04);
  }

  buildCore() {
    // A small glowing center (stamen hint) made of ASCII material on a tiny sphere
    const geo = new THREE.SphereGeometry(0.09, 16, 16);
    const map = createASCIITexture({
      width: 256,
      height: 256,
      tint: this.palette.core,
      accent: this.palette.coreGlow,
      fontSize: 16,
      lineHeight: 20,
      mode: 'petal',
      seed: this.seed + 999
    });
    // Simple glowing material for the core
    const mat = new THREE.MeshBasicMaterial({
      map,
      color: new THREE.Color(this.palette.coreGlow),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.core = new THREE.Mesh(geo, mat);
    this.core.position.set(0, this.stem.height + 0.12, 0);
    this.core.scale.setScalar(0.4); // hidden when closed
    this.group.add(this.core);
  }

  getFocusPoint() {
    return new THREE.Vector3(this.group.position.x, this.group.position.y + 2.35, this.group.position.z);
  }

  /**
   * Set the overall bloom progress (0 = closed bud, 1 = fully open).
   * Also accepts sub-progress values for finer control.
   */
  setBloom(progress, opts = {}) {
    const p = clamp(progress, 0, 1);
    const stemP = clamp(opts.stemProgress ?? easeOutCubic(clamp(p / 0.35, 0, 1)), 0, 1);
    const petalP = clamp(opts.petalProgress ?? easeInOutCubic(clamp((p - 0.15) / 0.85, 0, 1)), 0, 1);
    const innerDelay = 0.12;

    // Stem growth
    const stemScale = lerp(0.08, 1.0, stemP);
    this.stem.mesh.scale.set(1, stemScale, 1);
    this.stem.mesh.position.y = 0;

    // Leaves unfurl with the stem
    this.leaves.forEach((leaf, i) => {
      const leafP = clamp((stemP - 0.25 - i * 0.08) / 0.65, 0, 1);
      const lp = easeOutBack(leafP);
      const base = leaf.baseRotation;
      // Start tighter against stem, then open out
      leaf.group.rotation.x = base.x * lp + 0.5 * (1 - lp);
      leaf.group.rotation.z = base.z * lp;
      const s = lerp(0.15, leaf.baseScale, easeOutCubic(clamp(leafP, 0, 1)));
      leaf.group.scale.setScalar(s);
    });

    // Petals
    for (const petal of this.petals) {
      const d = petal.data;
      const localP = d.type === 'inner'
        ? clamp((petalP - innerDelay) / (1 - innerDelay), 0, 1)
        : petalP;
      const e = easeOutCubic(localP);
      const eBack = easeOutBackSoft(localP);

      // Interpolate rotation/scale/position
      petal.baseRotX = lerp(d.closed.rotX, d.open.rotX, eBack);
      petal.baseRotZ = lerp(d.closed.rotZ, d.open.rotZ, e);
      petal.group.rotation.x = petal.baseRotX;
      petal.group.rotation.z = petal.baseRotZ;

      const sxz = lerp(d.closed.scaleXZ, d.open.scaleXZ, e);
      const sy = lerp(d.closed.scaleY, d.open.scaleY, e);
      petal.group.scale.set(sxz, sy, sxz);

      petal.group.position.y = lerp(d.closed.y, d.open.y, easeOutCubic(stemP));

      // Also push petals slightly outward radially as they open
      const radial = lerp(d.ringR * 0.3, d.ringR, e);
      petal.group.position.x = Math.sin(d.angle) * radial;
      petal.group.position.z = Math.cos(d.angle) * radial;
    }

    // Core appears as flower opens
    const coreP = clamp((petalP - 0.35) / 0.65, 0, 1);
    const coreScale = lerp(0.2, 1.0, easeOutCubic(coreP));
    this.core.scale.setScalar(coreScale);
    this.core.material.opacity = lerp(0.0, 0.9, coreP);
    this.core.position.y = lerp(this.stem.height - 0.05, this.stem.height + 0.1, easeOutCubic(stemP));
  }

  update(elapsed, cameraPos) {
    // Gentle breathing / floating
    const breathe = 1 + Math.sin(elapsed * 1.2 + this.swayPhase) * 0.008;
    const sy = 1 + Math.sin(elapsed * 1.2 + 0.4 + this.swayPhase) * 0.006;
    this.group.scale.set(this.baseScale * breathe, this.baseScale * sy, this.baseScale * breathe);

    // Gentle sway
    this.group.rotation.z = Math.sin(elapsed * 0.55 + this.swayPhase) * 0.025 * this.swayAmount;
    this.group.rotation.x = Math.sin(elapsed * 0.38 + this.swayPhase * 0.7) * 0.012 * this.swayAmount;

    // Subtle petal breathing (alive feeling) - apply as offset from bloom base
    for (const petal of this.petals) {
      const d = petal.data;
      const phase = d.index * 0.9 + (d.type === 'inner' ? 1.5 : 0) + this.swayPhase;
      const flutter = Math.sin(elapsed * 1.4 + phase) * 0.008;
      const flutterZ = Math.cos(elapsed * 1.1 + phase * 0.8) * 0.005;
      const baseX = petal.baseRotX ?? petal.group.rotation.x;
      const baseZ = petal.baseRotZ ?? petal.group.rotation.z;
      petal.group.rotation.x = baseX + flutter;
      petal.group.rotation.z = baseZ + flutterZ;
    }

    // Update shader uniforms
    for (const mat of this.materials) {
      updateASCIIMaterial(mat, elapsed, { position: cameraPos });
    }

    // Animate the core
    if (this.core) {
      this.core.rotation.y += 0.005;
      this.core.rotation.x += 0.003;
    }

    // Periodically shimmer a texture (cheap, staggered)
    // Only shimmer one texture per frame
    if (this.maps.length) {
      const idx = Math.floor(elapsed * 2 + this.seed) % this.maps.length;
      if (this._lastShimmerIdx !== idx) {
        shimmerTexture(this.maps[idx], elapsed);
        this._lastShimmerIdx = idx;
      }
    }
  }
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function easeOutBack(t) {
  const c = 1.70158;
  const c3 = c + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}
function easeOutBackSoft(t) {
  const c = 0.8;
  const c3 = c + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}
