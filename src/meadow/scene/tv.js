// made by supratim gogoi
import * as THREE from 'three';
import { getHeight, TV_POS_XZ } from './terrain';

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function createTV() {
  const group = new THREE.Group();
  const baseY = getHeight(TV_POS_XZ.x, TV_POS_XZ.z) + 1.38;
  group.position.set(TV_POS_XZ.x, baseY, TV_POS_XZ.z);
  // Tilted ~8 degrees for playful retro charm
  group.rotation.z = THREE.MathUtils.degToRad(-8);
  group.rotation.y = THREE.MathUtils.degToRad(10);

  // Rounded glossy blue housing (#1636B8)
  const bodyShape = createRoundedRectShape(2.45, 1.9, 0.34);
  const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.35,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 5
  });
  bodyGeom.center();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1636B8'),
    roughness: 0.22,
    metalness: 0.25
  });
  const body = new THREE.Mesh(bodyGeom, bodyMat);
  group.add(body);

  // Rounded glowing emissive screen shader (white-hot center -> amber edge, scanlines, flicker)
  const screenUniforms = {
    uTime: { value: 0 }
  };
  const screenShape = createRoundedRectShape(1.92, 1.4, 0.22);
  const screenGeom = new THREE.ShapeGeometry(screenShape, 18);
  const screenMat = new THREE.ShaderMaterial({
    uniforms: screenUniforms,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = (position.xy / vec2(1.92, 1.4)) + 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c * vec2(0.88, 1.0));
        float flicker = 0.94 + 0.04 * sin(uTime * 27.0) + 0.02 * sin(uTime * 61.0);

        vec3 hot = vec3(1.85, 1.72, 1.45);
        vec3 amber = vec3(1.45, 0.68, 0.2);
        vec3 edge = vec3(0.75, 0.24, 0.06);

        vec3 col = mix(hot, amber, smoothstep(0.0, 0.68, r));
        col = mix(col, edge, smoothstep(0.68, 1.15, r));

        // Faint retro scanlines
        float scan = 0.92 + 0.08 * sin(vUv.y * 190.0 + uTime * 3.0);
        col *= scan * flicker;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const screen = new THREE.Mesh(screenGeom, screenMat);
  screen.position.z = 0.82;
  group.add(screen);

  // Soft warm glow halo behind the screen
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hCtx = haloCanvas.getContext('2d');
  const hg = hCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  hg.addColorStop(0.0, 'rgba(255, 224, 170, 0.65)');
  hg.addColorStop(0.45, 'rgba(255, 148, 66, 0.25)');
  hg.addColorStop(1.0, 'rgba(255, 148, 66, 0.0)');
  hCtx.fillStyle = hg;
  hCtx.fillRect(0, 0, 128, 128);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(6.4, 5.2, 1);
  halo.position.z = 0.9;
  group.add(halo);

  // Two thin antennae in a V shape
  const antMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dfe8ff'),
    roughness: 0.3,
    metalness: 0.7
  });
  const antGeom = new THREE.CylinderGeometry(0.018, 0.022, 1.45, 8);
  const antL = new THREE.Mesh(antGeom, antMat);
  antL.position.set(-0.36, 1.62, 0.1);
  antL.rotation.z = THREE.MathUtils.degToRad(26);
  const antR = new THREE.Mesh(antGeom, antMat);
  antR.position.set(0.36, 1.62, 0.1);
  antR.rotation.z = THREE.MathUtils.degToRad(-26);
  group.add(antL, antR);

  // Warm point light casting orange dusk light on the TV housing & surroundings
  const light = new THREE.PointLight('#ff9b42', 14, 18, 1.6);
  light.position.set(0, 0.1, 2.2);
  group.add(light);

  return {
    group,
    worldPos: new THREE.Vector3(TV_POS_XZ.x, baseY, TV_POS_XZ.z),
    update(t) {
      screenUniforms.uTime.value = t;
      // Float & bob slowly (amplitude 0.08, period 5s)
      const bob = Math.sin((t * Math.PI * 2) / 5.0) * 0.08;
      group.position.y = baseY + bob;
      this.worldPos.set(TV_POS_XZ.x, baseY + bob, TV_POS_XZ.z);
    },
    dispose() {
      bodyGeom.dispose();
      bodyMat.dispose();
      screenGeom.dispose();
      screenMat.dispose();
      haloTex.dispose();
      haloMat.dispose();
      antGeom.dispose();
      antMat.dispose();
    }
  };
}
