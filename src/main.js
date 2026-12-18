import './style.css';
import * as THREE from 'three';
import { SceneManager } from './scene/Scene.js';
import { Tulip } from './flower/Tulip.js';
import { Atmosphere } from './effects/Atmosphere.js';
import { Particles } from './effects/Particles.js';
import { BloomAnimation } from './flower/BloomAnimation.js';
import { UI } from './controls/UI.js';

const canvas = document.getElementById('scene-canvas');
const loading = document.getElementById('loading');

const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const prefersReducedMotion = reduceMotionQuery.matches;

const sceneManager = new SceneManager(canvas, { reducedMotion: prefersReducedMotion });

// Build the world
const atmosphere = new Atmosphere(sceneManager.scene);

const FLOWERS = [
  {
    name: 'tulip-1-rose',
    position: { x: 0.0, y: -1.35, z: 0.35 },
    scale: 1.0,
    rotationY: 0.0,
    stemHeight: 2.35,
    delay: 0.0,
    palette: {
      outer: ['#d84b86', '#c94a84', '#de5a96'],
      outerGlow: ['#ff7fbc', '#ff6fb2', '#ff8ac5'],
      inner: ['#e86aa5', '#d45f98', '#ef78b0'],
      innerGlow: ['#ff9fd0', '#ff8fc4', '#ffa8d6'],
      accent: '#7ff2e6'
    }
  },
  {
    name: 'tulip-2-lavender',
    position: { x: -1.25, y: -1.35, z: -0.1 },
    scale: 0.92,
    rotationY: 0.7,
    stemHeight: 2.2,
    delay: 0.35,
    palette: {
      outer: ['#8b6fd6', '#7a5fc8', '#9a7ee6'],
      outerGlow: ['#c4a8ff', '#b996ff', '#d2b8ff'],
      inner: ['#a489f0', '#9475de', '#b59aff'],
      innerGlow: ['#d8c6ff', '#ccb8ff', '#e6d6ff'],
      accent: '#9ff5ec'
    }
  },
  {
    name: 'tulip-3-peach',
    position: { x: 1.25, y: -1.35, z: -0.05 },
    scale: 0.94,
    rotationY: -0.6,
    stemHeight: 2.25,
    delay: 0.5,
    palette: {
      outer: ['#e07a6a', '#d86d5d', '#ec8a7a'],
      outerGlow: ['#ffb3a3', '#ffa695', '#ffc2b5'],
      inner: ['#f09a8a', '#e88979', '#f7aa9a'],
      innerGlow: ['#ffd0c8', '#ffc4b8', '#ffe0d8'],
      accent: '#ffe6a8'
    }
  },
  {
    name: 'tulip-4-crimson',
    position: { x: -2.35, y: -1.35, z: 0.55 },
    scale: 0.88,
    rotationY: 1.2,
    stemHeight: 2.05,
    delay: 0.9,
    palette: {
      outer: ['#c83f5e', '#b83856', '#d64a6a'],
      outerGlow: ['#ff7a98', '#ff6a8a', '#ff90aa'],
      inner: ['#e05572', '#d44a66', '#ec6682'],
      innerGlow: ['#ff9ab2', '#ff8ca6', '#ffb0c2'],
      accent: '#ffd0da'
    }
  },
  {
    name: 'tulip-5-sun',
    position: { x: 2.35, y: -1.35, z: 0.5 },
    scale: 0.86,
    rotationY: -1.1,
    stemHeight: 2.0,
    delay: 1.0,
    palette: {
      outer: ['#e2a84a', '#d99c3e', '#ecb45a'],
      outerGlow: ['#ffd488', '#ffcc78', '#ffe0a0'],
      inner: ['#f0bf62', '#e6b252', '#f8cc74'],
      innerGlow: ['#ffe8b0', '#ffe0a0', '#fff0c8'],
      accent: '#fff2b8'
    }
  },
  {
    name: 'tulip-6-cyan',
    position: { x: -0.7, y: -1.35, z: -1.05 },
    scale: 0.8,
    rotationY: 0.35,
    stemHeight: 1.95,
    delay: 0.7,
    palette: {
      outer: ['#4fb7b0', '#45a8a2', '#5fc8c0'],
      outerGlow: ['#92f0e8', '#7fe8e0', '#a8f8f0'],
      inner: ['#6fd0c8', '#5fc4bc', '#82dcd4'],
      innerGlow: ['#b0fff8', '#a0f5ee', '#c4fffa'],
      accent: '#d6fff9'
    }
  },
  {
    name: 'tulip-7-violet',
    position: { x: 0.85, y: -1.35, z: -1.1 },
    scale: 0.82,
    rotationY: -0.35,
    stemHeight: 2.0,
    delay: 0.8,
    palette: {
      outer: ['#a05ad8', '#9350ca', '#b06ae6'],
      outerGlow: ['#d6a0ff', '#cc92ff', '#e4b4ff'],
      inner: ['#b87aee', '#aa6ae0', '#c88aff'],
      innerGlow: ['#ecccff', '#e4c0ff', '#f2daff'],
      accent: '#b8fff2'
    }
  },
  {
    name: 'tulip-8-blush',
    position: { x: -3.1, y: -1.35, z: -0.35 },
    scale: 0.76,
    rotationY: 1.7,
    stemHeight: 1.85,
    delay: 1.35,
    palette: {
      outer: ['#e8a0be', '#dea0b8', '#f0b0ca'],
      outerGlow: ['#ffd0e4', '#ffc4da', '#ffdeea'],
      inner: ['#f2bcd2', '#eab0c8', '#f8c8da'],
      innerGlow: ['#ffe4f0', '#ffdae8', '#fff0f6'],
      accent: '#d0fff6'
    }
  },
  {
    name: 'tulip-9-magenta',
    position: { x: 3.1, y: -1.35, z: -0.3 },
    scale: 0.78,
    rotationY: -1.6,
    stemHeight: 1.9,
    delay: 1.45,
    palette: {
      outer: ['#d44fa0', '#c84696', '#e05aac'],
      outerGlow: ['#ff90d0', '#ff82c8', '#ffa2da'],
      inner: ['#ea6ab8', '#de5eac', '#f47ac4'],
      innerGlow: ['#ffb8e4', '#ffaadc', '#ffc8ec'],
      accent: '#a8f5ff'
    }
  },
  {
    name: 'tulip-10-coral',
    position: { x: -1.9, y: -1.35, z: -1.35 },
    scale: 0.72,
    rotationY: 0.9,
    stemHeight: 1.75,
    delay: 1.2,
    palette: {
      outer: ['#f07a72', '#e46e66', '#f88a82'],
      outerGlow: ['#ffb8b2', '#ffa8a2', '#ffc8c2'],
      inner: ['#f59690', '#ea8a84', '#ffa6a0'],
      innerGlow: ['#ffd4d0', '#ffc8c4', '#ffe0dc'],
      accent: '#fff0c0'
    }
  },
  {
    name: 'tulip-11-blue',
    position: { x: 2.0, y: -1.35, z: -1.25 },
    scale: 0.74,
    rotationY: -0.9,
    stemHeight: 1.8,
    delay: 1.3,
    palette: {
      outer: ['#6a86e2', '#5f7ad6', '#7a96ee'],
      outerGlow: ['#a8c0ff', '#9cb4ff', '#bcd0ff'],
      inner: ['#86a2f2', '#7894e8', '#96b2fa'],
      innerGlow: ['#c8daff', '#bcd0ff', '#d8e6ff'],
      accent: '#b8ffe8'
    }
  }
];

const tulips = [];
const blooms = [];
const particlesList = [];

for (const cfg of FLOWERS) {
  const tulip = new Tulip(sceneManager.scene, {
    name: cfg.name,
    position: cfg.position,
    scale: cfg.scale,
    rotationY: cfg.rotationY,
    stemHeight: cfg.stemHeight,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmount: 0.85 + Math.random() * 0.3,
    seed: Math.floor(Math.random() * 10000),
    palette: cfg.palette
  });
  tulips.push(tulip);

  const bloom = new BloomAnimation(tulip, { reducedMotion: prefersReducedMotion, delay: cfg.delay });
  blooms.push(bloom);

  const p = new Particles(sceneManager.scene, tulip, {
    count: 38,
    origin: new THREE.Vector3(cfg.position.x, 0, cfg.position.z),
    spread: 0.28 * cfg.scale,
    yMin: -1.35,
    yMax: cfg.position.y + (cfg.stemHeight || 2.2) * cfg.scale + 0.25,
    palette: [cfg.palette.outerGlow[0], cfg.palette.innerGlow[0], cfg.palette.accent, '#ffd9ef']
  });
  particlesList.push(p);
}

// Frame the garden
sceneManager.setFocusTarget(new THREE.Vector3(0, 1.0, 0));

// Track bloom completion across all flowers
let bloomedCount = 0;
const total = blooms.length;

function markBloomed() {
  bloomedCount += 1;
  if (bloomedCount >= total) {
    ui.setStatus('IN FULL BLOOM');
  }
}

const ui = new UI({
  onBloomAgain: () => {
    bloomedCount = 0;
    blooms.forEach(b => b.replay());
    ui.setStatus('BLOOMING');
  },
  onToggleRotate: (enabled) => {
    sceneManager.setAutoRotate(enabled);
  },
  onResetCamera: () => {
    sceneManager.resetCamera();
  },
  onTogglePause: (paused) => {
    sceneManager.setPaused(paused);
  },
  initialAutoRotate: !prefersReducedMotion
});

// If user prefers reduced motion, start in a gentle fully-bloomed state but still allow replay
if (prefersReducedMotion) {
  blooms.forEach(b => b.jumpToFullBloom());
  bloomedCount = total;
  ui.setStatus('IN FULL BLOOM');
  sceneManager.setAutoRotate(false);
} else {
  blooms.forEach(b => b.play());
}

// Bloom completion callbacks
blooms.forEach(b => b.onComplete(markBloomed));

// Frame loop
sceneManager.onTick((delta, elapsed) => {
  for (let i = 0; i < tulips.length; i++) {
    blooms[i].update(delta, elapsed);
    tulips[i].update(elapsed, sceneManager.camera.position);
    particlesList[i].update(delta, elapsed);
  }
  atmosphere.update(elapsed);
  sceneManager.update(delta);
});

// Handle resize
window.addEventListener('resize', () => sceneManager.resize());

// Reveal loading screen
requestAnimationFrame(() => {
  setTimeout(() => {
    loading.classList.add('hidden');
  }, 900);
});

// Kick off
sceneManager.start();

// Expose for debugging (handy during development)
window.__codeBloom = { sceneManager, tulips, blooms, VERSION: '1.1.0-garden' };
