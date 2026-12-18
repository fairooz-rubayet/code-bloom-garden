import * as THREE from 'three';

export function createLights(scene) {
  const ambient = new THREE.AmbientLight(0xdcc8ff, 0.34);
  scene.add(ambient);

  // Main key light (soft magenta-pink from front-right)
  const key = new THREE.DirectionalLight(0xffc2dd, 1.15);
  key.position.set(4.5, 6.5, 5.5);
  scene.add(key);

  // Fill light (cool violet from left)
  const fill = new THREE.DirectionalLight(0xb09dff, 0.7);
  fill.position.set(-5.5, 3.5, 3.0);
  scene.add(fill);

  // Rim/back light (cyan-magenta) to make edges glow
  const rim = new THREE.DirectionalLight(0x8ff5ea, 0.75);
  rim.position.set(-2.5, 5.5, -5.0);
  scene.add(rim);

  // Under-glow to lift the stems/base subtly
  const under = new THREE.PointLight(0x5a8a4a, 0.45, 14);
  under.position.set(0, -0.5, 2.0);
  scene.add(under);

  // Soft pink points near the blooms for inner glow
  const bloomGlow = new THREE.PointLight(0xff6fb0, 1.1, 12);
  bloomGlow.position.set(0.0, 2.2, 1.5);
  scene.add(bloomGlow);

  const bloomGlow2 = new THREE.PointLight(0xcfa0ff, 0.7, 12);
  bloomGlow2.position.set(-2.0, 2.0, 0.5);
  scene.add(bloomGlow2);

  const bloomGlow3 = new THREE.PointLight(0xffc08a, 0.55, 12);
  bloomGlow3.position.set(2.2, 1.8, 0.5);
  scene.add(bloomGlow3);

  return { ambient, key, fill, rim, under, bloomGlow, bloomGlow2, bloomGlow3 };
}
