import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCamera } from './Camera.js';
import { createLights } from './Lighting.js';

export class SceneManager {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = !!options.reducedMotion;
    this.clock = new THREE.Clock();
    this.tickCallbacks = [];
    this.paused = false;
    this.autoRotateEnabled = !this.reducedMotion;
    this.userInteracting = false;
    this.idleTimer = null;
    this.focusTarget = new THREE.Vector3(0, 1.0, 0);
    this.defaultCameraPos = new THREE.Vector3(0, 1.8, 8.5);
    this.defaultTarget = new THREE.Vector3(0, 1.0, 0);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.running = false;
    this.disposed = false;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a050f, 0.028);

    this.initRenderer();
    this.camera = createCamera(this.canvas);
    this.camera.position.copy(this.defaultCameraPos);
    this.camera.lookAt(this.defaultTarget);

    this.lights = createLights(this.scene);
    this.initControls();
    this.bindVisibility();
  }

  initRenderer() {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: false })
      || this.canvas.getContext('webgl', { antialias: true, alpha: false });

    if (!gl) {
      this.showFallback('WebGL is not available on this device. CODE BLOOM needs WebGL to render the living tulip.');
      this.renderer = null;
      return;
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      context: gl,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });

    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setClearColor(0x07040a, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
  }

  initControls() {
    if (!this.renderer) return;
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.rotateSpeed = 0.7;
    this.controls.zoomSpeed = 0.7;
    this.controls.panSpeed = 0.5;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.5;
    this.controls.maxDistance = 14.0;
    this.controls.minPolarAngle = Math.PI * 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.88;
    this.controls.target.copy(this.defaultTarget);
    this.controls.autoRotate = false; // we handle auto-rotate ourselves for smoother control
    this.controls.enableRotate = true;
    this.controls.saveState();

    this.controls.addEventListener('start', () => {
      this.userInteracting = true;
      clearTimeout(this.idleTimer);
    });
    this.controls.addEventListener('end', () => {
      // small delay before resuming auto-rotation so it feels natural
      clearTimeout(this.idleTimer);
      this.idleTimer = setTimeout(() => {
        this.userInteracting = false;
      }, 1800);
    });
  }

  bindVisibility() {
    document.addEventListener('visibilitychange', () => {
      if (!this.renderer) return;
      if (document.hidden) {
        this.clock.stop();
      } else {
        this.clock.start();
      }
    });
  }

  setFocusTarget(vec3) {
    this.focusTarget.copy(vec3);
    this.defaultTarget.copy(vec3);
    if (this.controls) {
      this.controls.target.copy(vec3);
      this.controls.update();
    }
  }

  setAutoRotate(enabled) {
    this.autoRotateEnabled = !!enabled;
  }

  setPaused(paused) {
    this.paused = !!paused;
  }

  resetCamera() {
    if (!this.controls) return;
    // Smooth reset via lerp targets
    this._resetAnim = {
      fromPos: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      toPos: this.defaultCameraPos.clone(),
      toTarget: this.defaultTarget.clone(),
      t: 0,
      duration: 1.0
    };
  }

  updateCameraReset(delta) {
    const r = this._resetAnim;
    if (!r) return;
    r.t += delta / r.duration;
    const k = Math.min(r.t, 1);
    const ease = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    this.camera.position.lerpVectors(r.fromPos, r.toPos, ease);
    this.controls.target.lerpVectors(r.fromTarget, r.toTarget, ease);
    if (k >= 1) this._resetAnim = null;
  }

  onTick(fn) {
    this.tickCallbacks.push(fn);
  }

  start() {
    if (!this.renderer || this.running) return;
    this.running = true;
    this.clock.start();
    this.renderer.setAnimationLoop(() => this.loop());
  }

  loop() {
    if (!this.renderer || this.disposed) return;
    const delta = Math.min(this.clock.getDelta(), 0.05); // clamp big jumps (tab switches)
    const elapsed = this.clock.elapsedTime;

    if (!this.paused) {
      // Auto-rotate the camera gently around the target when idle
      if (this.autoRotateEnabled && !this.userInteracting && !this._resetAnim && !this.reducedMotion) {
        this.orbitCamera(delta);
      }

      this.updateCameraReset(delta);

      for (const cb of this.tickCallbacks) {
        cb(delta, elapsed);
      }
    } else {
      // Even when paused, keep controls responsive & render current frame
      this.updateCameraReset(delta);
    }

    if (this.controls) this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  orbitCamera(delta) {
    // Rotate camera position around the controls target on the Y axis
    const speed = 0.12; // radians per second
    const angle = speed * delta;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = offset.x * cos - offset.z * sin;
    const z = offset.x * sin + offset.z * cos;
    offset.x = x;
    offset.z = z;
    this.camera.position.copy(this.controls.target).add(offset);
    // keep camera looking at target (controls.update handles it, but be explicit)
  }

  update(delta) {
    // reserved for per-frame scene-level updates (nothing extra for now)
  }

  resize() {
    if (!this.renderer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.dpr);
  }

  showFallback(message) {
    const el = document.createElement('div');
    el.className = 'noscript';
    el.innerHTML = `
      <h1>CODE BLOOM</h1>
      <p>${message}</p>
      <p style="font-size:13px;opacity:0.6;max-width:420px;line-height:1.7;">Try a modern browser with hardware acceleration enabled.</p>
    `;
    document.getElementById('app').appendChild(el);
    const loading = document.getElementById('loading');
    if (loading) loading.classList.add('hidden');
  }

  dispose() {
    this.disposed = true;
    if (this.renderer) {
      this.renderer.setAnimationLoop(null);
      this.renderer.dispose();
    }
  }
}
