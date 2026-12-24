// made by supratim gogoi
import * as THREE from 'three';

function createSoftDot() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.65)');
  g.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

export function createMotes(count = 600) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3); // speed, phase, colorMix

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = Math.random() * 10;
    positions[i * 3 + 2] = 6 - Math.random() * 34;

    seeds[i * 3] = 0.25 + Math.random() * 0.55;
    seeds[i * 3 + 1] = Math.random() * Math.PI * 2;
    seeds[i * 3 + 2] = Math.random();
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const tex = createSoftDot();
  const uniforms = {
    uTime: { value: 0 },
    uMap: { value: tex },
    uCyan: { value: new THREE.Color('#8FE9FF') },
    uWhite: { value: new THREE.Color('#FFFFFF') }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      varying float vMix;
      varying float vAlpha;

      void main() {
        vec3 p = position;
        // GPU-animated rise with sideways sway and vertical wrap
        p.y = mod(p.y + uTime * aSeed.x * 0.42, 10.0) - 0.5;
        p.x += sin(uTime * 0.55 + aSeed.y) * 0.65;
        p.z += cos(uTime * 0.4 + aSeed.y * 1.4) * 0.35;

        vMix = aSeed.z;
        vAlpha = smoothstep(-0.5, 1.2, p.y) * (1.0 - smoothstep(7.2, 9.5, p.y));

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(24.0 / -mv.z, 2.0, 9.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uCyan;
      uniform vec3 uWhite;
      varying float vMix;
      varying float vAlpha;

      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        vec3 col = mix(uCyan, uWhite, step(0.45, vMix)) * 1.15;
        gl_FragColor = vec4(col, tex.a * vAlpha * 0.78);
      }
    `
  });

  const points = new THREE.Points(geom, mat);
  points.frustumCulled = false;

  return {
    points,
    update(t) {
      uniforms.uTime.value = t;
    },
    dispose() {
      geom.dispose();
      mat.dispose();
      tex.dispose();
    }
  };
}
