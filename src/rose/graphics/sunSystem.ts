import * as THREE from "three";

export interface SunSystemHandle {
  group: THREE.Group;
  sunPos: THREE.Vector3;
  sunDir: THREE.Vector3;
  update: (time: number, active: boolean, camera: THREE.Camera) => void;
  dispose: () => void;
}

const SUN_DISC_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SUN_DISC_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    // Subtle solar surface granulation
    float gran = sin(p.x * 18.0 + uTime * 0.9) * cos(p.y * 18.0 - uTime * 0.7) * 0.03
               + sin((p.x + p.y) * 29.0 - uTime * 1.3) * 0.02;

    // Physically inspired solar limb darkening: mu = cos(theta)
    float discR = clamp(r / 0.42, 0.0, 1.0);
    float mu = sqrt(max(0.0, 1.0 - discR * discR));
    float limb = pow(mu, 0.42);

    // Core -> photosphere -> limb colors
    vec3 coreCol = vec3(1.0, 0.98, 0.90);
    vec3 midCol = vec3(1.0, 0.80, 0.36);
    vec3 limbCol = vec3(0.96, 0.46, 0.12);

    vec3 discCol = mix(limbCol, midCol, smoothstep(0.0, 0.55, limb));
    discCol = mix(discCol, coreCol, smoothstep(0.55, 1.0, limb));
    discCol *= 1.0 + gran * limb;

    // Smooth anti-aliased photosphere edge + tight inner chromosphere glow
    float discAlpha = 1.0 - smoothstep(0.39, 0.43, r);
    float innerCorona = exp(-max(0.0, r - 0.36) * 5.8) * 0.68;

    vec3 finalCol = mix(vec3(1.0, 0.62, 0.22), discCol, discAlpha);
    float alpha = clamp(discAlpha + innerCorona, 0.0, 1.0) * uOpacity;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const SUN_CORONA_FRAGMENT = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    // Multi-layered Mie atmospheric scattering halo
    float glowInner = exp(-r * 4.4) * 0.42;
    float glowOuter = exp(-r * 2.0) * 0.16;
    float edgeFade = 1.0 - smoothstep(0.65, 1.0, r);

    vec3 col = mix(vec3(0.95, 0.48, 0.14), vec3(1.0, 0.84, 0.48), exp(-r * 3.0));
    float alpha = (glowInner + glowOuter) * edgeFade * uOpacity;

    gl_FragColor = vec4(col, alpha);
  }
`;

export function createSunSystem(): SunSystemHandle {
  const group = new THREE.Group();
  group.visible = false;

  const sunPos = new THREE.Vector3(0, 4.8, -9.0);
  const sunDir = new THREE.Vector3(0, 0.48, -0.88).normalize();

  const coronaGeom = new THREE.PlaneGeometry(14.0, 14.0);
  const coronaMat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
    },
    vertexShader: SUN_DISC_VERTEX,
    fragmentShader: SUN_CORONA_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const coronaMesh = new THREE.Mesh(coronaGeom, coronaMat);
  coronaMesh.renderOrder = -2;
  coronaMesh.frustumCulled = false;

  const discGeom = new THREE.PlaneGeometry(2.8, 2.8);
  const discMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: SUN_DISC_VERTEX,
    fragmentShader: SUN_DISC_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const discMesh = new THREE.Mesh(discGeom, discMat);
  discMesh.renderOrder = -1;
  discMesh.frustumCulled = false;

  group.add(coronaMesh, discMesh);

  let currentOpacity = 0;

  return {
    group,
    sunPos,
    sunDir,
    update(time: number, active: boolean, camera: THREE.Camera) {
      const targetOpacity = active ? 1 : 0;
      currentOpacity += (targetOpacity - currentOpacity) * 0.08;

      if (currentOpacity < 0.005 && !active) {
        group.visible = false;
        return;
      }

      group.visible = true;

      // Smooth, continuous celestial arc across the sky
      const arcPhase = time * 0.17;
      const sx = Math.sin(arcPhase) * 7.6;
      const sy = 3.55 + Math.cos(arcPhase) * 1.65;
      const sz = -8.6 - Math.abs(Math.sin(arcPhase)) * 1.8;

      sunPos.set(sx, sy, sz);
      sunDir.set(sx, sy - 0.25, sz).normalize();

      group.position.copy(sunPos);
      // Billboard toward camera so the solar disc & corona stay round from every orbit angle
      group.quaternion.copy(camera.quaternion);

      discMat.uniforms.uTime.value = time;
      discMat.uniforms.uOpacity.value = currentOpacity;
      coronaMat.uniforms.uOpacity.value = currentOpacity;
    },
    dispose() {
      coronaGeom.dispose();
      coronaMat.dispose();
      discGeom.dispose();
      discMat.dispose();
    },
  };
}
