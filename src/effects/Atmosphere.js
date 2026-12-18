import * as THREE from 'three';

export class Atmosphere {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'atmosphere';
    this.scene.add(this.group);

    this.buildStars();
    this.buildDust();
    this.buildGroundGlow();
  }

  buildStars() {
    const count = 520;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const c1 = new THREE.Color('#ffd9ef');
    const c2 = new THREE.Color('#c9b6ff');
    const c3 = new THREE.Color('#9ff5ec');
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // Distribute in a large sphere shell around the scene
      const r = 10 + Math.random() * 22;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.7 + 2.0; // bias upward
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = Math.random();
      if (pick < 0.6) tmp.copy(c1);
      else if (pick < 0.9) tmp.copy(c2);
      else tmp.copy(c3);

      const brightness = 0.4 + Math.random() * 0.6;
      colors[i * 3] = tmp.r * brightness;
      colors[i * 3 + 1] = tmp.g * brightness;
      colors[i * 3 + 2] = tmp.b * brightness;

      sizes[i] = 0.5 + Math.random() * 1.6;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float twinkle = 0.75 + 0.25 * sin(uTime * 1.5 + position.x * 2.0 + position.y * 1.3);
          gl_PointSize = size * uPixelRatio * 18.0 * twinkle * (1.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float d = dot(p, p);
          if (d > 1.0) discard;
          float a = smoothstep(1.0, 0.0, d);
          a = pow(a, 1.6);
          gl_FragColor = vec4(vColor, a * 0.85);
        }
      `,
      transparent: true,
      vertexColors: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.stars = new THREE.Points(geo, mat);
    this.stars.frustumCulled = false;
    this.group.add(this.stars);
  }

  buildDust() {
    // A closer layer of soft floating motes
    const count = 160;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const speeds = new Float32Array(count);

    const c1 = new THREE.Color('#ff9fd0');
    const c2 = new THREE.Color('#c9a0ff');
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 1] = Math.random() * 5 - 1.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;

      tmp.copy(Math.random() > 0.5 ? c1 : c2);
      const b = 0.25 + Math.random() * 0.45;
      colors[i * 3] = tmp.r * b;
      colors[i * 3 + 1] = tmp.g * b;
      colors[i * 3 + 2] = tmp.b * b;

      sizes[i] = 0.6 + Math.random() * 1.4;
      speeds[i] = 0.15 + Math.random() * 0.25;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      vertexShader: `
        attribute float size;
        attribute float speed;
        attribute vec3 color;
        varying vec3 vColor;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vec3 p = position;
          // gentle drift
          p.y += mod(uTime * speed + position.y * 0.3, 6.0) - 1.5;
          p.x += sin(uTime * 0.3 + position.y) * 0.08;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float twinkle = 0.6 + 0.4 * sin(uTime * 0.8 + position.z * 3.0);
          gl_PointSize = size * uPixelRatio * 14.0 * twinkle * (1.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float d = dot(p, p);
          if (d > 1.0) discard;
          float a = smoothstep(1.0, 0.1, d);
          gl_FragColor = vec4(vColor, a * 0.35);
        }
      `,
      transparent: true,
      vertexColors: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.dust = new THREE.Points(geo, mat);
    this.dust.frustumCulled = false;
    this.group.add(this.dust);
  }

  buildGroundGlow() {
    // Soft radial glow beneath the flower garden
    const geo = new THREE.PlaneGeometry(12, 8);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - 0.5;
          p.x *= 1.4;
          float d = length(p);
          float glow = smoothstep(0.48, 0.0, d);
          glow = pow(glow, 1.8);
          float pulse = 0.85 + 0.15 * sin(uTime * 0.8);
          vec3 col = mix(vec3(0.25, 0.05, 0.18), vec3(0.55, 0.12, 0.35), smoothstep(0.35, 0.0, d));
          gl_FragColor = vec4(col * pulse, glow * 0.32);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.ground = new THREE.Mesh(geo, mat);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.set(0, -1.36, 0);
    this.group.add(this.ground);
  }

  update(elapsed) {
    if (this.stars && this.stars.material.uniforms) {
      this.stars.material.uniforms.uTime.value = elapsed;
    }
    if (this.dust && this.dust.material.uniforms) {
      this.dust.material.uniforms.uTime.value = elapsed;
    }
    if (this.ground && this.ground.material.uniforms) {
      this.ground.material.uniforms.uTime.value = elapsed;
    }
    // Very slow rotation of the whole star field
    if (this.stars) this.stars.rotation.y = elapsed * 0.006;
  }
}
