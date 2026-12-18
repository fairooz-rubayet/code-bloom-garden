import * as THREE from 'three';

export function createCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
  camera.position.set(0, 1.6, 7.8);
  camera.lookAt(0, 1.0, 0);
  return camera;
}
