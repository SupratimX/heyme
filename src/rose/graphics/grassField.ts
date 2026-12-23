import * as THREE from "three";

export interface GrassFieldHandle {
  group: THREE.Group;
  update: (time: number, accentHex?: string, sunDir?: THREE.Vector3, sunStrength?: number) => void;
  dispose: () => void;
}

const GRASS_VERTEX_SHADER = /* glsl */ `
  attribute vec4 aBladePosScale; // x, y, z, height
  attribute vec4 aBladeRotSeed;  // yaw, width, lean, seed

  uniform float uTime;

  varying float vHeightT;
  varying float vSeed;
  varying vec3 vWorldPos;
  varying float vWindEnergy;

  void main() {
    float t = clamp(position.y, 0.0, 1.0);
    vHeightT = t;

    vec3 basePos = aBladePosScale.xyz;
    float bladeH = aBladePosScale.w;
    float yaw = aBladeRotSeed.x;
    float bladeW = aBladeRotSeed.y;
    float baseLean = aBladeRotSeed.z;
    float seed = aBladeRotSeed.w;
    vSeed = seed;

    // Taper width smoothly toward a pointed botanical tip
    float taper = (1.0 - pow(t, 1.45)) * (0.35 + 0.65 * sin(min(t * 3.14159, 1.5708)));
    float localX = position.x * bladeW * max(taper, 0.02);
    float localY = t * bladeH;

    // Rotate blade around its own Y axis
    float cy = cos(yaw);
    float sy = sin(yaw);
    vec3 p = vec3(localX * cy, localY, localX * sy);

    // Multi-layered traveling wind gusts so the meadow dances in waves
    float wave1 = sin(uTime * 1.15 + basePos.x * 0.32 + basePos.z * 0.24);
    float wave2 = cos(uTime * 1.95 - basePos.x * 0.58 + basePos.z * 0.42);
    float flutter = sin(uTime * 3.6 + seed * 19.0 + t * 2.5) * 0.14;

    float gust = wave1 * 0.62 + wave2 * 0.38 + flutter;
    float bend = pow(t, 1.75);
    vWindEnergy = clamp(gust * 0.5 + 0.5, 0.0, 1.0);

    // Natural arch + wind sway
    float swayX = (baseLean * 0.45 + gust * 0.42) * bladeH * bend;
    float swayZ = (cos(yaw) * baseLean * 0.25 + wave2 * 0.22 + sin(uTime * 1.4 + seed * 9.0) * 0.12) * bladeH * bend;

    p.x += swayX;
    p.z += swayZ;
    // Preserve arc length slightly as the blade bends
    p.y -= (swayX * swayX + swayZ * swayZ) * 0.28 / max(bladeH, 0.2);

    vec4 worldPos = modelMatrix * vec4(basePos + p, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GRASS_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uAccentColor;
  uniform vec3 uFogColor;
  uniform vec3 uSunDir;
  uniform float uSunStrength;

  varying float vHeightT;
  varying float vSeed;
  varying vec3 vWorldPos;
  varying float vWindEnergy;

  void main() {
    // Fade out blades very close to the camera so macro petal shots stay unobstructed
    float camDist = length(cameraPosition - vWorldPos);
    float nearFade = smoothstep(1.15, 2.35, camDist);
    if (nearFade < 0.02) discard;

    // Deep nocturnal root -> lush emerald body -> moonlit / accent-kissed tips
    vec3 rootCol = vec3(0.015, 0.055, 0.038);
    vec3 midCol = mix(vec3(0.045, 0.20, 0.12), vec3(0.08, 0.28, 0.16), vSeed);
    vec3 tipCol = mix(vec3(0.18, 0.52, 0.34), uAccentColor * 0.75 + vec3(0.15, 0.35, 0.22), 0.28);

    vec3 col = mix(rootCol, midCol, smoothstep(0.0, 0.52, vHeightT));
    col = mix(col, tipCol, smoothstep(0.48, 1.0, vHeightT));

    // Shimmering moonlight or warm golden sun highlight as wind catches the upper blades
    vec3 sheenCol = mix(vec3(0.10, 0.24, 0.16), vec3(0.38, 0.28, 0.10), uSunStrength);
    float sunAlign = mix(1.0, 0.65 + 0.65 * clamp(dot(normalize(vWorldPos), uSunDir), 0.0, 1.0), uSunStrength);
    col += sheenCol * pow(vHeightT, 2.0) * vWindEnergy * 0.65 * sunAlign;

    // Atmospheric distance fade into the dark nocturnal sky
    float distFromCenter = length(vWorldPos.xz - vec2(0.0, -3.5));
    float fogFactor = smoothstep(17.5, 4.5, distFromCenter);
    col = mix(uFogColor, col, fogFactor);

    float alpha = nearFade * fogFactor * mix(0.78, 0.96, vHeightT);
    if (alpha < 0.02) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

const MOTE_VERTEX_SHADER = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;

  uniform float uTime;

  varying float vAlpha;
  varying float vPhase;

  void main() {
    vPhase = aPhase;
    vec3 pos = position;

    // Gentle wind drift + vertical float
    pos.x += sin(uTime * 0.45 + aPhase * 6.28) * 0.65 + cos(uTime * 0.22 + pos.z) * 0.35;
    pos.y += sin(uTime * 0.62 + aPhase * 12.56) * 0.28;
    pos.z += cos(uTime * 0.38 + aPhase * 9.42) * 0.45;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float dist = -mvPos.z;
    float nearFade = smoothstep(1.0, 2.6, dist);
    float pulse = 0.45 + 0.55 * sin(uTime * 1.4 + aPhase * 20.0);
    vAlpha = nearFade * pulse * 0.72;

    gl_PointSize = clamp(aSize * (180.0 / max(dist, 0.5)), 2.0, 22.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MOTE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uAccentColor;

  varying float vAlpha;
  varying float vPhase;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float r = length(uv);
    if (r > 0.5) discard;

    float glow = pow(1.0 - r * 2.0, 2.2);
    vec3 col = mix(vec3(0.45, 0.92, 0.68), uAccentColor + vec3(0.25), fract(vPhase * 3.7));
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

function createSeededRng(seed = 4219) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createGrassField(isMobile = false): GrassFieldHandle {
  const group = new THREE.Group();
  const rand = createSeededRng(1973);

  const bladeCount = isMobile ? 2200 : 4200;
  const segs = 5;
  const basePlane = new THREE.PlaneGeometry(1, 1, 1, segs);
  // Shift plane so y spans [0, 1] instead of [-0.5, 0.5]
  basePlane.translate(0, 0.5, 0);

  const geom = new THREE.InstancedBufferGeometry();
  geom.index = basePlane.index;
  geom.setAttribute("position", basePlane.getAttribute("position"));
  geom.instanceCount = bladeCount;

  const posScale = new Float32Array(bladeCount * 4);
  const rotSeed = new Float32Array(bladeCount * 4);

  for (let i = 0; i < bladeCount; i++) {
    let x = 0;
    let z = 0;
    let h = 0.8;

    const band = rand();
    if (band < 0.72) {
      // Lush background meadow behind and around the flower
      x = (rand() - 0.5) * 26.0;
      z = -1.4 - Math.pow(rand(), 0.85) * 15.5;
      h = 0.75 + rand() * 1.45;
    } else if (band < 0.90) {
      // Side framing tufts
      const side = rand() < 0.5 ? -1 : 1;
      x = side * (2.4 + rand() * 9.5);
      z = -1.5 + rand() * 5.0;
      h = 0.55 + rand() * 1.05;
    } else {
      // Delicate low grass around the base of the stem (r = 0.45..2.3)
      const ang = rand() * Math.PI * 2;
      const rad = 0.45 + rand() * 1.85;
      x = Math.cos(ang) * rad;
      z = Math.sin(ang) * rad;
      h = 0.35 + rand() * 0.55;
    }

    // Subtle rolling ground contour
    const groundY = -3.42 + Math.sin(x * 0.35) * 0.08 + Math.cos(z * 0.3) * 0.08;

    posScale[i * 4] = x;
    posScale[i * 4 + 1] = groundY;
    posScale[i * 4 + 2] = z;
    posScale[i * 4 + 3] = h;

    rotSeed[i * 4] = rand() * Math.PI * 2;          // yaw
    rotSeed[i * 4 + 1] = 0.032 + rand() * 0.048;    // width
    rotSeed[i * 4 + 2] = (rand() - 0.5) * 0.55;     // natural lean
    rotSeed[i * 4 + 3] = rand();                    // seed
  }

  geom.setAttribute("aBladePosScale", new THREE.InstancedBufferAttribute(posScale, 4));
  geom.setAttribute("aBladeRotSeed", new THREE.InstancedBufferAttribute(rotSeed, 4));

  const accentColor = new THREE.Color("#f43f5e");
  const grassMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAccentColor: { value: accentColor },
      uFogColor: { value: new THREE.Color("#030305") },
      uSunDir: { value: new THREE.Vector3(0, 0.5, -0.8) },
      uSunStrength: { value: 0 },
    },
    vertexShader: GRASS_VERTEX_SHADER,
    fragmentShader: GRASS_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
  });

  const grassMesh = new THREE.Mesh(geom, grassMat);
  grassMesh.frustumCulled = false;
  grassMesh.renderOrder = -1;
  group.add(grassMesh);

  // Floating botanical motes / fireflies
  const moteCount = isMobile ? 80 : 150;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  const moteSize = new Float32Array(moteCount);

  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() - 0.5) * 16.0;
    motePos[i * 3 + 1] = -3.1 + rand() * 5.2;
    motePos[i * 3 + 2] = -10.5 + rand() * 12.0;
    motePhase[i] = rand();
    moteSize[i] = 0.45 + rand() * 0.85;
  }

  const moteGeom = new THREE.BufferGeometry();
  moteGeom.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  moteGeom.setAttribute("aPhase", new THREE.BufferAttribute(motePhase, 1));
  moteGeom.setAttribute("aSize", new THREE.BufferAttribute(moteSize, 1));

  const moteMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAccentColor: { value: accentColor },
    },
    vertexShader: MOTE_VERTEX_SHADER,
    fragmentShader: MOTE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const motes = new THREE.Points(moteGeom, moteMat);
  motes.frustumCulled = false;
  motes.renderOrder = 2;
  group.add(motes);

  return {
    group,
    update(time: number, accentHex?: string, sunDir?: THREE.Vector3, sunStrength = 0) {
      grassMat.uniforms.uTime.value = time;
      moteMat.uniforms.uTime.value = time;
      grassMat.uniforms.uSunStrength.value += (sunStrength - grassMat.uniforms.uSunStrength.value) * 0.08;
      if (sunDir) {
        grassMat.uniforms.uSunDir.value.copy(sunDir);
      }
      if (accentHex) {
        accentColor.set(accentHex);
      }
    },
    dispose() {
      basePlane.dispose();
      geom.dispose();
      grassMat.dispose();
      moteGeom.dispose();
      moteMat.dispose();
    },
  };
}
