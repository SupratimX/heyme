// made by supratim gogoi
import * as THREE from 'three';

export const MEADOW_BOUNDS = {
  minX: -28,
  maxX: 28,
  minZ: -44,
  maxZ: 12
};

export function createCombTrail(renderer) {
  const size = 512;
  const rtOptions = {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false
  };

  let rtA = new THREE.WebGLRenderTarget(size, size, rtOptions);
  let rtB = new THREE.WebGLRenderTarget(size, size, rtOptions);

  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uPrev: { value: null },
    uFrom: { value: new THREE.Vector2(-10, -10) },
    uTo: { value: new THREE.Vector2(-10, -10) },
    uDir: { value: new THREE.Vector2(0, 0) },
    uStrength: { value: 0 },
    uRadius: { value: 0.045 },
    uDecay: { value: 0.975 } // ~2.5s spring-back at 60fps
  };

  const quadMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPrev;
      uniform vec2 uFrom;
      uniform vec2 uTo;
      uniform vec2 uDir;
      uniform float uStrength;
      uniform float uRadius;
      uniform float uDecay;
      varying vec2 vUv;

      float distToSegment(vec2 p, vec2 a, vec2 b) {
        vec2 ab = b - a;
        float len2 = dot(ab, ab);
        if (len2 < 1e-8) return length(p - a);
        float t = clamp(dot(p - a, ab) / len2, 0.0, 1.0);
        return length(p - (a + ab * t));
      }

      void main() {
        vec4 prev = texture2D(uPrev, vUv);
        // Decay direction and strength so blades spring back gently
        vec2 dir = prev.rg * uDecay;
        float strength = prev.b * uDecay;

        if (uStrength > 0.001) {
          float d = distToSegment(vUv, uFrom, uTo);
          float brush = (1.0 - smoothstep(0.0, uRadius, d)) * uStrength;
          if (brush > 0.001) {
            dir = mix(dir, uDir, clamp(brush * 1.4, 0.0, 1.0));
            strength = clamp(max(strength, brush), 0.0, 1.0);
          }
        }

        gl_FragColor = vec4(dir, strength, 1.0);
      }
    `
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat);
  quadScene.add(quad);

  const worldToUv = (x, z, out) => {
    const u = (x - MEADOW_BOUNDS.minX) / (MEADOW_BOUNDS.maxX - MEADOW_BOUNDS.minX);
    const v = (z - MEADOW_BOUNDS.minZ) / (MEADOW_BOUNDS.maxZ - MEADOW_BOUNDS.minZ);
    out.set(u, v);
  };

  let hasPrev = false;
  let active = false;
  const lastUv = new THREE.Vector2(-10, -10);
  const curUv = new THREE.Vector2(-10, -10);
  const strokeDir = new THREE.Vector2(0, 0);

  return {
    get texture() {
      return rtA.texture;
    },
    stroke(x, z) {
      worldToUv(x, z, curUv);
      if (!hasPrev) {
        lastUv.copy(curUv);
        hasPrev = true;
        return;
      }
      const dx = curUv.x - lastUv.x;
      const dy = curUv.y - lastUv.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.0005) {
        strokeDir.set(dx / len, dy / len);
        active = true;
      }
    },
    endStroke() {
      hasPrev = false;
      active = false;
    },
    update(dt) {
      const safeDt = Math.min(0.05, Math.max(0.001, dt));
      // Decay so strength reaches ~0.04 in ~2.5s
      uniforms.uDecay.value = Math.exp(-safeDt / 0.85);
      uniforms.uPrev.value = rtA.texture;

      if (active) {
        uniforms.uFrom.value.copy(lastUv);
        uniforms.uTo.value.copy(curUv);
        uniforms.uDir.value.copy(strokeDir);
        uniforms.uStrength.value = 1.0;
        lastUv.copy(curUv);
        active = false;
      } else {
        uniforms.uStrength.value = 0.0;
      }

      const prevTarget = renderer.getRenderTarget();
      renderer.setRenderTarget(rtB);
      renderer.render(quadScene, quadCam);
      renderer.setRenderTarget(prevTarget);

      // Ping-pong swap
      const tmp = rtA;
      rtA = rtB;
      rtB = tmp;
    },
    dispose() {
      rtA.dispose();
      rtB.dispose();
      quad.geometry.dispose();
      quadMat.dispose();
    }
  };
}
