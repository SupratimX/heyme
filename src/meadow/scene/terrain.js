// made by supratim gogoi
import * as THREE from 'three';

export const TV_POS_XZ = { x: 0, z: -13.5 };

// Single source of truth for meadow terrain, grass placement & TV position
export function getHeight(x, z) {
  // Smooth central hilltop crest around (0, -13.5) for the retro TV
  const dx = x - TV_POS_XZ.x;
  const dz = (z - TV_POS_XZ.z) * 1.15;
  const hill = 2.65 * Math.exp(-(dx * dx + dz * dz) / 72.0);

  // Rolling flanking hills
  const leftHill = 1.15 * Math.exp(-((x + 14.0) ** 2 + (z + 20.0) ** 2) / 110.0);
  const rightHill = 0.95 * Math.exp(-((x - 15.0) ** 2 + (z + 18.0) ** 2) / 95.0);

  // Gentle meadow undulation + subtle micro-noise
  const waves =
    Math.sin(x * 0.16 + z * 0.09) * 0.28 +
    Math.cos(z * 0.14 - x * 0.08) * 0.22 +
    Math.sin(x * 0.42 + z * 0.37) * 0.07;

  // Flatten slightly right under the TV crest
  const crestFlat = Math.exp(-(dx * dx + dz * dz) / 12.0);
  return hill + leftHill + rightHill + waves * (1.0 - 0.55 * crestFlat);
}

export function createTerrain() {
  const width = 56;
  const depth = 56;
  const segs = 128;

  const geom = new THREE.PlaneGeometry(width, depth, segs, segs);
  geom.rotateX(-Math.PI / 2);
  // Shift plane so camera at z=4 looks across z=+8 .. z=-48
  geom.translate(0, 0, -16);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getHeight(x, z));
  }
  geom.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uRootCol: { value: new THREE.Color('#222B0F') },
      uCrestCol: { value: new THREE.Color('#3B4619') },
      uFogCol: { value: new THREE.Color('#FFC9AE') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRootCol;
      uniform vec3 uCrestCol;
      uniform vec3 uFogCol;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      void main() {
        float light = clamp(dot(vNormal, normalize(vec3(0.2, 0.9, -0.4))) * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uRootCol, uCrestCol, light * 0.85);
        float dist = length(vWorldPos.xz - vec2(0.0, 4.0));
        float fog = smoothstep(14.0, 44.0, dist);
        col = mix(col, uFogCol, fog * 0.72);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geom, mat);
  return {
    mesh,
    dispose() {
      geom.dispose();
      mat.dispose();
    }
  };
}
