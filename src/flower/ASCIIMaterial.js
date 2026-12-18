import * as THREE from 'three';

/**
 * Creates a ShaderMaterial that renders ASCII glyphs (from a canvas texture)
 * over a lit, translucent petal surface. The glyphs follow the geometry UVs,
 * so they stay attached to the 3D surface.
 */
export function createASCIIMaterial({
  map,
  baseColor = new THREE.Color('#d84b8a'),
  glowColor = new THREE.Color('#ff7fbe'),
  accentColor = new THREE.Color('#7ff2e6'),
  opacity = 1.0,
  rimStrength = 1.0,
  fresnelPower = 2.4,
  uvScale = new THREE.Vector2(2.0, 2.5),
  uvOffset = new THREE.Vector2(0, 0),
  timeOffset = 0,
  doubleSide = true,
  depthWrite = true
}) {
  const uniforms = {
    uMap: { value: map },
    uTime: { value: 0 },
    uBaseColor: { value: baseColor.clone() },
    uGlowColor: { value: glowColor.clone() },
    uAccentColor: { value: accentColor.clone() },
    uOpacity: { value: opacity },
    uRimStrength: { value: rimStrength },
    uFresnelPower: { value: fresnelPower },
    uUvScale: { value: uvScale.clone() },
    uUvOffset: { value: uvOffset.clone() },
    uTimeOffset: { value: timeOffset },
    uLightDir: { value: new THREE.Vector3(0.4, 0.8, 0.5).normalize() },
    uLightDir2: { value: new THREE.Vector3(-0.6, 0.3, -0.4).normalize() },
    uCameraPos: { value: new THREE.Vector3() }
  };

  const vertexShader = /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vViewNormal;

    void main() {
      vUv = uv;
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPos.xyz;
      vNormal = normalize(mat3(modelMatrix) * normal);
      vViewNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform sampler2D uMap;
    uniform float uTime;
    uniform vec3 uBaseColor;
    uniform vec3 uGlowColor;
    uniform vec3 uAccentColor;
    uniform float uOpacity;
    uniform float uRimStrength;
    uniform float uFresnelPower;
    uniform vec2 uUvScale;
    uniform vec2 uUvOffset;
    uniform float uTimeOffset;
    uniform vec3 uLightDir;
    uniform vec3 uLightDir2;
    uniform vec3 uCameraPos;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vViewNormal;

    // Simple hash for shimmer
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCameraPos - vWorldPos);

      // Two-sided normal for petals
      if (!gl_FrontFacing) N = -N;

      // UVs that follow the surface; slow scroll to make code feel alive
      float t = uTime + uTimeOffset;
      vec2 uv = vUv * uUvScale + uUvOffset;
      uv.y += t * 0.015;
      uv.x += sin(t * 0.08 + vUv.y * 2.0) * 0.01;

      vec4 tex = texture2D(uMap, uv);
      float glyph = max(tex.r, max(tex.g, tex.b));
      float glyphAlpha = clamp(glyph * 1.4, 0.0, 1.0);

      // Lighting
      float ndl1 = max(dot(N, uLightDir), 0.0);
      float ndl2 = max(dot(N, uLightDir2), 0.0);
      float diffuse = ndl1 * 0.95 + ndl2 * 0.35;
      float ambient = 0.28;

      // Fresnel / rim glow
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), uFresnelPower);
      float rim = fresnel * uRimStrength;

      // Subsurface-like glow when backlit
      float backLight = pow(max(dot(-N, uLightDir), 0.0), 2.0) * 0.35;

      // Base petal body color (translucent)
      vec3 body = uBaseColor * (ambient + diffuse * 0.75) + uGlowColor * (backLight + 0.08);

      // Glyph coloring: mix base glyph tint with accent highlights
      vec3 glyphColor = tex.rgb;
      // Boost glyph visibility
      glyphColor = mix(glyphColor * 1.2, uAccentColor, fresnel * 0.25);

      // Shimmer / pulse across the surface
      float shimmer = 0.85 + 0.15 * sin(t * 1.6 + vUv.y * 8.0 + vUv.x * 3.0);
      float sparkle = step(0.985, hash(floor(uv * vec2(48.0, 48.0)) + floor(t * 1.5)));
      float pulse = 0.9 + 0.1 * sin(t * 1.2 + vWorldPos.y * 1.5);

      // Compose: body + glyph layer
      vec3 color = body * 0.55; // underlying petal surface
      color += glyphColor * glyphAlpha * (0.85 * shimmer);
      color += uGlowColor * rim * 0.55;
      color += uAccentColor * sparkle * 0.8;
      color += uGlowColor * glyphAlpha * 0.12 * pulse;

      // Edge darkening for depth
      float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(0.0, 0.18, 1.0 - vUv.x);
      float tipFade = smoothstep(0.0, 0.08, vUv.y);
      float edgeFactor = mix(0.55, 1.0, edge);
      color *= mix(0.75, 1.0, tipFade) * (0.85 + 0.15 * edgeFactor);

      // Overall alpha: body is semi-solid, glyphs add opacity
      float alpha = clamp(0.42 + glyphAlpha * 0.58 + rim * 0.18, 0.0, 1.0);
      alpha *= uOpacity;

      // Slight vignette toward petal edges for softness
      float vignette = smoothstep(0.0, 0.12, vUv.x) * smoothstep(0.0, 0.12, 1.0 - vUv.x);
      vignette *= smoothstep(0.0, 0.06, vUv.y) * smoothstep(0.0, 0.10, 1.0 - vUv.y);
      alpha *= mix(0.55, 1.0, vignette);

      // Tone down overall to avoid blowout
      color = clamp(color, 0.0, 1.6);

      gl_FragColor = vec4(color, alpha);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite,
    depthTest: true,
    blending: THREE.NormalBlending
  });

  material.userData.isASCIIMaterial = true;
  return material;
}

export function updateASCIIMaterial(material, time, camera) {
  if (!material || !material.uniforms) return;
  material.uniforms.uTime.value = time;
  if (camera) {
    material.uniforms.uCameraPos.value.copy(camera.position);
  }
}
