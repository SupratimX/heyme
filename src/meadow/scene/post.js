// made by supratim gogoi
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const VignetteGrainTiltShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uEnableTilt: { value: 1.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uEnableTilt;
    varying vec2 vUv;

    float rand(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // Soft tilt-shift softness on nearest grass and upper edge (TV stays sharp)
      if (uEnableTilt > 0.5) {
        float focus = abs(vUv.y - 0.52);
        float blurAmt = smoothstep(0.24, 0.55, focus) * 0.0028;
        if (blurAmt > 0.0001) {
          col = col * 0.4 +
            texture2D(tDiffuse, vUv + vec2(blurAmt, 0.0)).rgb * 0.15 +
            texture2D(tDiffuse, vUv - vec2(blurAmt, 0.0)).rgb * 0.15 +
            texture2D(tDiffuse, vUv + vec2(0.0, blurAmt)).rgb * 0.15 +
            texture2D(tDiffuse, vUv - vec2(0.0, blurAmt)).rgb * 0.15;
        }
      }

      // Subtle vignette
      float d = length((vUv - 0.5) * vec2(1.15, 1.0));
      col *= 1.0 - smoothstep(0.45, 0.98, d) * 0.34;

      // Very light film grain
      float grain = (rand(vUv * 512.0 + fract(uTime) * 10.0) - 0.5) * 0.028;
      col += grain;

      gl_FragColor = vec4(col, 1.0);
    }
  `
};

export function createPost({ renderer, scene, camera, width, height, isMobile }) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloom = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
    0.6,
    0.5,
    0.85
  );
  composer.addPass(bloom);

  const gradePass = new ShaderPass(VignetteGrainTiltShader);
  gradePass.uniforms.uEnableTilt.value = isMobile ? 0.0 : 1.0;
  composer.addPass(gradePass);

  composer.addPass(new OutputPass());

  return {
    composer,
    update(t) {
      gradePass.uniforms.uTime.value = t;
    },
    setSize(w, h) {
      composer.setSize(w, h);
      bloom.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    },
    dispose() {
      bloom.dispose?.();
      composer.renderTarget1?.dispose();
      composer.renderTarget2?.dispose();
      composer.dispose();
    }
  };
}
