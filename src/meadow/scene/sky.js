// made by supratim gogoi
import * as THREE from 'three';

export function createSky() {
  const geom = new THREE.SphereGeometry(120, 48, 32);

  const uniforms = {
    uTime: { value: 0 },
    uTop: { value: new THREE.Color('#2F52D8') },
    uMid: { value: new THREE.Color('#8F8AD8') },
    uHorizon: { value: new THREE.Color('#FFC9AE') }
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      // 5-octave fbm for soft cumulus clouds
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.03 + vec2(13.1, 7.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.15, 1.0);

        // Vertical dusk gradient: horizon -> mid -> zenith
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
        col = mix(col, uTop, smoothstep(0.28, 0.92, h));

        // Soft drifting cumulus clouds lit peach from below
        if (d.y > 0.01) {
          vec2 uv = d.xz / (d.y + 0.18);
          uv += vec2(uTime * 0.012, uTime * 0.005);
          float n = fbm(uv * 1.15);
          float n2 = fbm(uv * 1.15 + vec2(0.0, 0.14)); // sample slightly above for bottom-lighting
          float cloudMask = smoothstep(0.48, 0.78, n) * smoothstep(0.01, 0.2, d.y);
          float underLit = clamp((n - n2) * 3.2 + 0.55, 0.0, 1.0);
          vec3 cloudDark = mix(uMid * 0.72, vec3(0.32, 0.34, 0.56), 0.45);
          vec3 cloudPeach = mix(uHorizon, vec3(1.0, 0.86, 0.76), 0.35);
          vec3 cloudCol = mix(cloudDark, cloudPeach, underLit);
          col = mix(col, cloudCol, cloudMask * 0.78);
        }

        // 3 layers of distant blue-grey mountain silhouettes fading into horizon haze
        float az = atan(d.x, -d.z);
        float m1 = 0.085 + 0.045 * sin(az * 3.1 + 0.4) + 0.022 * sin(az * 7.3);
        float m2 = 0.055 + 0.032 * sin(az * 4.7 + 2.1) + 0.016 * cos(az * 11.0);
        float m3 = 0.032 + 0.022 * cos(az * 6.2 + 1.2) + 0.011 * sin(az * 14.5);

        vec3 mCol1 = mix(vec3(0.26, 0.31, 0.52), uHorizon, 0.36);
        vec3 mCol2 = mix(vec3(0.20, 0.25, 0.44), uHorizon, 0.52);
        vec3 mCol3 = mix(vec3(0.15, 0.19, 0.36), uHorizon, 0.68);

        col = mix(col, mCol1, 1.0 - smoothstep(m1 - 0.004, m1 + 0.004, d.y));
        col = mix(col, mCol2, 1.0 - smoothstep(m2 - 0.003, m2 + 0.003, d.y));
        col = mix(col, mCol3, 1.0 - smoothstep(m3 - 0.003, m3 + 0.003, d.y));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;

  return {
    mesh,
    update(t) {
      uniforms.uTime.value = t;
    },
    dispose() {
      geom.dispose();
      mat.dispose();
    }
  };
}
