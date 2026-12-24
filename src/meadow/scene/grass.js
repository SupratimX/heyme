// made by supratim gogoi
import * as THREE from 'three';
import { MEADOW_BOUNDS } from '../interaction/comb';
import { getHeight, TV_POS_XZ } from './terrain';

// Tapered 4-segment blade strip geometry
function createBladeGeometry() {
  const segs = 4;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const width = 0.048 * (1.0 - t * 0.88);
    const y = t;
    positions.push(-width * 0.5, y, 0, width * 0.5, y, 0);
    uvs.push(0, t, 1, t);
    if (i < segs) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geom = new THREE.InstancedBufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

export function createGrass({ isMobile = false, trailTexture }) {
  const count = isMobile ? 35000 : 120000;
  const geom = createBladeGeometry();
  geom.instanceCount = count;

  const offsets = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4); // height, widthScale, rotationY, lean/tint

  // Bias placement denser near camera (z=2.. -18) and around the TV crest (0, -13.5)
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    let x;
    let z;
    if (r < 0.48) {
      // Foreground dense band
      x = (Math.random() - 0.5) * 26;
      z = 7.5 - Math.pow(Math.random(), 0.72) * 22;
    } else if (r < 0.78) {
      // Crest density ring around the TV
      const a = Math.random() * Math.PI * 2;
      const rad = Math.pow(Math.random(), 0.65) * 14.5;
      x = TV_POS_XZ.x + Math.cos(a) * rad;
      z = TV_POS_XZ.z + Math.sin(a) * rad;
    } else {
      // Full meadow fill
      x = MEADOW_BOUNDS.minX + Math.random() * (MEADOW_BOUNDS.maxX - MEADOW_BOUNDS.minX);
      z = MEADOW_BOUNDS.minZ + Math.random() * (MEADOW_BOUNDS.maxZ - MEADOW_BOUNDS.minZ);
    }

    const y = getHeight(x, z);
    offsets[i * 3] = x;
    offsets[i * 3 + 1] = y - 0.02;
    offsets[i * 3 + 2] = z;

    meta[i * 4] = 0.55 + Math.random() * 0.72; // height
    meta[i * 4 + 1] = 0.75 + Math.random() * 0.65; // width scale
    meta[i * 4 + 2] = Math.random() * Math.PI * 2; // rotation Y
    meta[i * 4 + 3] = Math.random(); // tint + phase seed
  }

  geom.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  geom.setAttribute('aMeta', new THREE.InstancedBufferAttribute(meta, 4));

  const uniforms = {
    uTime: { value: 0 },
    uTrail: { value: trailTexture },
    uTvPos: { value: new THREE.Vector3(TV_POS_XZ.x, getHeight(TV_POS_XZ.x, TV_POS_XZ.z) + 1.4, TV_POS_XZ.z) },
    uRootCol: { value: new THREE.Color('#2E3A14') },
    uTipCol: { value: new THREE.Color('#C9A33A') },
    uTvLightCol: { value: new THREE.Color('#FF9B42') },
    uFogCol: { value: new THREE.Color('#FFC9AE') },
    uBoundsMin: { value: new THREE.Vector2(MEADOW_BOUNDS.minX, MEADOW_BOUNDS.minZ) },
    uBoundsSpan: { value: new THREE.Vector2(MEADOW_BOUNDS.maxX - MEADOW_BOUNDS.minX, MEADOW_BOUNDS.maxZ - MEADOW_BOUNDS.minZ) }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aOffset;
      attribute vec4 aMeta;

      uniform float uTime;
      uniform sampler2D uTrail;
      uniform vec2 uBoundsMin;
      uniform vec2 uBoundsSpan;

      varying float vH;
      varying float vTint;
      varying vec3 vWorldPos;

      void main() {
        float h = uv.y;
        vH = h;
        vTint = aMeta.w;

        float bladeH = aMeta.x;
        float bladeW = aMeta.y;
        float rotY = aMeta.z;

        // Local scaled blade
        vec3 p = vec3(position.x * bladeW, position.y * bladeH, position.z);

        // Rotate around Y
        float c = cos(rotY);
        float s = sin(rotY);
        p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);

        // Scrolling wind (bend grows with height squared)
        float h2 = h * h;
        float wave = sin(uTime * 1.6 + aOffset.x * 0.32 + aOffset.z * 0.24 + aMeta.w * 6.28);
        float gust = sin(uTime * 0.75 + aOffset.x * 0.14 - aOffset.z * 0.18);
        float windX = (wave * 0.18 + gust * 0.12) * h2;
        float windZ = (cos(uTime * 1.3 + aOffset.z * 0.28 + aMeta.w * 4.0) * 0.12) * h2;

        // Sample cursor combing trail texture at blade root
        vec2 trailUv = (aOffset.xz - uBoundsMin) / uBoundsSpan;
        vec4 trail = texture2D(uTrail, clamp(trailUv, 0.0, 1.0));
        vec2 combDir = trail.rg;
        float combStr = trail.b;

        p.x += windX + combDir.x * combStr * 0.82 * h2;
        p.z += windZ + combDir.y * combStr * 0.82 * h2;
        p.y *= (1.0 - combStr * 0.42 * h2);

        vec3 worldPos = aOffset + p;
        vWorldPos = worldPos;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTvPos;
      uniform vec3 uRootCol;
      uniform vec3 uTipCol;
      uniform vec3 uTvLightCol;
      uniform vec3 uFogCol;

      varying float vH;
      varying float vTint;
      varying vec3 vWorldPos;

      void main() {
        vec3 baseCol = mix(uRootCol, uTipCol, smoothstep(0.05, 0.96, vH));
        // Subtle per-blade warm/cool tint variation
        baseCol *= (0.86 + vTint * 0.3);

        // Warm orange glow from the hilltop retro TV with distance falloff + tip translucency
        float dTv = length(vWorldPos - uTvPos);
        float tvFalloff = 1.0 / (1.0 + dTv * dTv * 0.065);
        float tipTrans = 0.35 + 0.65 * vH;
        baseCol += uTvLightCol * tvFalloff * tipTrans * 1.35;

        // Horizon dusk fog
        float dCam = length(vWorldPos.xz - vec2(0.0, 4.2));
        float fog = smoothstep(12.0, 42.0, dCam);
        baseCol = mix(baseCol, uFogCol, fog * 0.72);

        gl_FragColor = vec4(baseCol, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;

  return {
    mesh,
    update(t, tvWorldPos) {
      uniforms.uTime.value = t;
      if (tvWorldPos) uniforms.uTvPos.value.copy(tvWorldPos);
    },
    dispose() {
      geom.dispose();
      mat.dispose();
    }
  };
}
