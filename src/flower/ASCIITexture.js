import * as THREE from 'three';

/**
 * Builds a CanvasTexture containing tiled ASCII/code characters.
 * The texture is mapped onto petal/leaf geometry so the characters
 * follow the 3D surface.
 */

const CODE_LINES = [
  'const bloom = true;',
  'function grow() {',
  '  return beauty;',
  '}',
  'while (alive) { bloom(); }',
  '0xFF69B4',
  '01010101',
  '{ petals: opening }',
  'if (light) { unfold(); }',
  'let life = "beautiful";',
  '=> petal.push(code);',
  'for (let i=0; i<∞; i++)',
  '<bloom />',
  'render(tulip);',
  'color: #ff5fa2;',
  'async function open() {}',
  '[petal, petal, petal]',
  'Math.sin(time) * grace',
  'glow += 0.01;',
  '&& bloom && bloom',
  '/* a flower made of code */',
  'new Tulip({ love: true })',
  'stem.grow(upward);',
  '01001000 01001001',
  '0xD84B8A',
  'return this;',
];

const GLYPHS = '@#%&*+=-:./\\|<>{}[]()01';

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomGlyphString(len) {
  let s = '';
  for (let i = 0; i < len; i++) s += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  return s;
}

/**
 * Create an ASCII canvas texture.
 * @param {object} opts
 * @param {number} opts.width
 * @param {number} opts.height
 * @param {string} opts.tint - base color for glyphs
 * @param {string} opts.accent - accent glow color
 * @param {number} opts.fontSize
 * @param {number} opts.lineHeight
 * @param {string} opts.mode - 'petal' | 'stem' | 'leaf'
 */
export function createASCIITexture(opts = {}) {
  const {
    width = 1024,
    height = 1024,
    tint = '#ff8fc0',
    accent = '#7ff2e6',
    fontSize = 22,
    lineHeight = 28,
    mode = 'petal',
    seed = 1
  } = opts;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Transparent background (the shader will composite)
  ctx.clearRect(0, 0, width, height);

  // Subtle background wash to give body
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (mode === 'stem' || mode === 'leaf') {
    bgGrad.addColorStop(0, 'rgba(20, 55, 25, 0.08)');
    bgGrad.addColorStop(1, 'rgba(10, 30, 15, 0.18)');
  } else {
    bgGrad.addColorStop(0, 'rgba(80, 10, 50, 0.10)');
    bgGrad.addColorStop(0.5, 'rgba(50, 5, 35, 0.06)');
    bgGrad.addColorStop(1, 'rgba(90, 20, 60, 0.14)');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.font = `${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textBaseline = 'top';

  // Seeded pseudo-random for deterministic layout per texture
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  const cols = Math.ceil(width / (fontSize * 0.62));
  const rows = Math.ceil(height / lineHeight);

  for (let row = 0; row < rows; row++) {
    const y = row * lineHeight;
    // Mix code lines and glyph noise
    let line;
    const r = rand();
    if (mode === 'stem' || mode === 'leaf') {
      if (r < 0.35) line = pick(['01010101', '10110010', '|| stem ||', '<< grow >>', '{ leaf }', 'chlorophyll();', '0x3FA35A']);
      else if (r < 0.6) line = randomGlyphString(cols);
      else line = pick(['while(grow){up();}', 'node += 1;', 'sap.flow();', '/|/|/|/|/|/|', 'rooted = true;', '01001100']);
    } else {
      if (r < 0.45) line = CODE_LINES[Math.floor(rand() * CODE_LINES.length)];
      else if (r < 0.7) line = randomGlyphString(cols);
      else line = pick(CODE_LINES);
    }

    // Pad/trim line to fill width in a tiled way
    let text = line;
    while (text.length < cols + 8) {
      text += '  ' + (rand() > 0.5 ? pick(CODE_LINES) : randomGlyphString(8));
    }
    text = text.slice(0, cols + 8);

    // Horizontal offset for organic feel
    const xOffset = Math.floor((rand() - 0.5) * fontSize * 2);

    // Per-row color variation
    const brightness = 0.55 + rand() * 0.45;
    const useAccent = rand() > 0.88;
    const useHot = rand() > 0.93 && mode === 'petal';

    ctx.globalAlpha = 0.55 * brightness;
    if (useAccent) {
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.75 * brightness;
    } else if (useHot) {
      ctx.fillStyle = '#ffd0e6';
      ctx.globalAlpha = 0.85 * brightness;
    } else {
      ctx.fillStyle = tint;
    }

    ctx.fillText(text, xOffset, y);

    // Occasional second pass for a "glow" on a few characters
    if (rand() > 0.92) {
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = useAccent ? accent : '#ffb3d6';
      ctx.fillText(text, xOffset + 1, y);
    }
  }

  // Add some scattered bright glyphs for sparkle
  ctx.font = `${Math.floor(fontSize * 1.1)}px "JetBrains Mono", ui-monospace, monospace`;
  for (let i = 0; i < 120; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const ch = GLYPHS[Math.floor(rand() * GLYPHS.length)];
    const a = 0.15 + rand() * 0.35;
    ctx.globalAlpha = a;
    ctx.fillStyle = rand() > 0.7 ? accent : (mode === 'stem' ? '#9be28a' : '#ffb6d8');
    ctx.fillText(ch, x, y);
  }

  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  // Store canvas ref so we can refresh/animate if desired
  texture.userData.canvas = canvas;
  texture.userData.ctx = ctx;
  texture.userData.opts = { ...opts, width, height, tint, accent, fontSize, lineHeight, mode, seed };

  return texture;
}

/**
 * Slightly mutate a texture to make the ASCII "alive".
 * We redraw a handful of random rows/blocks each call (cheap).
 */
export function shimmerTexture(texture, time) {
  const { canvas, ctx, opts } = texture.userData;
  if (!canvas || !ctx) return;
  const { width, height, fontSize, lineHeight, mode, tint, accent } = opts;

  // Only update a small region per frame to keep it cheap
  const regionH = Math.floor(lineHeight * 3);
  const y0 = Math.floor((Math.sin(time * 0.7) * 0.5 + 0.5) * (height - regionH));
  const x0 = Math.floor((Math.cos(time * 0.43) * 0.5 + 0.5) * (width - regionH * 2));

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  // Fade the region slightly (creates a gentle pulse trail)
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x0, y0, regionH * 2, regionH);

  ctx.font = `${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textBaseline = 'top';

  const cols = 12;
  for (let i = 0; i < 3; i++) {
    const yy = y0 + i * lineHeight;
    const line = Math.random() > 0.5 ? randomGlyphString(cols) : pick(CODE_LINES).slice(0, cols);
    ctx.globalAlpha = 0.35 + Math.random() * 0.4;
    ctx.fillStyle = Math.random() > 0.8 ? accent : tint;
    ctx.fillText(line, x0 + 4, yy);
  }
  ctx.restore();

  texture.needsUpdate = true;
}
