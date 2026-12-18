import * as THREE from 'three';

export class Particles {
  constructor(scene, tulip, options = {}) {
    this.scene = scene;
    this.tulip = tulip;
    this.count = options.count ?? 60;
    this.origin = options.origin ? options.origin.clone() : new THREE.Vector3(0, 0, 0);
    this.spread = options.spread ?? 0.35;
    this.yMin = options.yMin ?? -1.35;
    this.yMax = options.yMax ?? 1.2;
    this.group = new THREE.Group();
    this.group.name = 'particles';
    this.scene.add(this.group);

    this._init(options.palette);
  }

  setOrigin(v) {
    this.origin.copy(v);
  }

  _init(palette) {
    // Create a few glyph textures and pick randomly per particle by using vertex colors only
    // (single texture keeps it simple). We'll use one shared soft-glyph texture.
    // Make a small atlas-like texture with a few glyphs baked in? Simpler: one generic glow-glyph texture.
    const tex = this._makeSharedTexture();

    const positions = new Float32Array(this.count * 3);
    const colors = new Float32Array(this.count * 3);
    const sizes = new Float32Array(this.count);
    const speeds = new Float32Array(this.count);
    const offsets = new Float32Array(this.count);
    const radii = new Float32Array(this.count);

    this.speeds = speeds;
    this.offsets = offsets;
    this.radii = radii;
    this.baseY = new Float32Array(this.count);
    this.life = new Float32Array(this.count);

    const paletteColors = (palette && palette.length ? palette : [
      '#ff7fbe',
      '#d88aff',
      '#ffb0d8',
      '#7ff2e6',
      '#a6ffcb'
    ]).map(c => new THREE.Color(c));

    for (let i = 0; i < this.count; i++) {
      this._resetParticle(i, positions, colors, sizes, speeds, offsets, radii, paletteColors, true);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uMap: { value: tex }
      },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * uPixelRatio * 42.0 * (1.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
          // fade based on height (stored subtly in color intensity isn't enough; use position.y)
          vAlpha = smoothstep(-1.6, -1.0, position.y) * (1.0 - smoothstep(1.1, 1.8, position.y));
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float a = tex.a * vAlpha;
          if (a < 0.01) discard;
          vec3 col = vColor * (0.6 + tex.r * 0.8);
          gl_FragColor = vec4(col, a * 0.85);
        }
      `,
      transparent: true,
      vertexColors: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.group.add(this.points);

    this.geo = geo;
    this.palette = paletteColors;
  }

  _makeSharedTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Glow base
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // A few small glyphs layered
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    const glyphs = ['{ }', '01', '</>', '*', '+'];
    ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], size / 2, size / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  _resetParticle(i, positions, colors, sizes, speeds, offsets, radii, palette, randomY = false) {
    const angle = Math.random() * Math.PI * 2;
    const r = 0.05 + Math.random() * this.spread;
    const yMin = this.yMin;
    const yMax = this.yMax;
    const y = randomY ? (yMin + Math.random() * (yMax - yMin)) : (yMin + Math.random() * 0.2);

    positions[i * 3] = this.origin.x + Math.cos(angle) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = this.origin.z + Math.sin(angle) * r;

    const c = palette[Math.floor(Math.random() * palette.length)];
    const bright = 0.55 + Math.random() * 0.45;
    colors[i * 3] = c.r * bright;
    colors[i * 3 + 1] = c.g * bright;
    colors[i * 3 + 2] = c.b * bright;

    sizes[i] = 0.35 + Math.random() * 0.8;
    speeds[i] = 0.18 + Math.random() * 0.28;
    offsets[i] = Math.random() * Math.PI * 2;
    radii[i] = r;
    this.baseY[i] = y;
    this.life[i] = Math.random();
  }

  update(delta, elapsed) {
    const pos = this.geo.attributes.position.array;
    const col = this.geo.attributes.color.array;
    const siz = this.geo.attributes.size.array;

    for (let i = 0; i < this.count; i++) {
      const speed = this.speeds[i];
      // rise
      pos[i * 3 + 1] += speed * delta;

      // gentle spiral around stem
      const angle = this.offsets[i] + elapsed * (0.4 + speed * 0.3);
      const r = this.radii[i] * (0.85 + 0.15 * Math.sin(elapsed * 1.2 + this.offsets[i]));
      // drift toward center as they rise, then slightly outward near bloom
      const y = pos[i * 3 + 1];
      const yRel = y - this.yMin;
      const spread = yRel > 1.75 ? 0.25 + (yRel - 1.75) * 0.35 : 1.0;
      pos[i * 3] = this.origin.x + Math.cos(angle) * r * spread;
      pos[i * 3 + 2] = this.origin.z + Math.sin(angle) * r * spread;

      // twinkle size
      siz[i] = (0.35 + (i % 5) * 0.1) * (0.75 + 0.25 * Math.sin(elapsed * 2.0 + this.offsets[i]));

      // reset when too high
      if (pos[i * 3 + 1] > this.yMax) {
        this._resetParticle(i, pos, col, siz, this.speeds, this.offsets, this.radii, this.palette, false);
      }
    }

    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.size.needsUpdate = true;
    if (this.points.material.uniforms) {
      this.points.material.uniforms.uTime.value = elapsed;
    }
  }
}
