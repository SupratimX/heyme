// made by supratim gogoi
import * as THREE from 'three';
import { PART_PETAL } from './roseGeometry';

function createSoftGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 248, 224, 1)');
  grad.addColorStop(0.32, 'rgba(255, 198, 214, 0.78)');
  grad.addColorStop(0.68, 'rgba(232, 72, 128, 0.22)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPetalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.beginPath();
  ctx.moveTo(64, 114);
  ctx.bezierCurveTo(18, 86, 12, 34, 46, 18);
  ctx.bezierCurveTo(58, 12, 62, 22, 64, 24);
  ctx.bezierCurveTo(66, 22, 70, 12, 82, 18);
  ctx.bezierCurveTo(116, 34, 110, 86, 64, 114);
  ctx.closePath();

  const grad = ctx.createLinearGradient(64, 112, 64, 14);
  grad.addColorStop(0.0, 'rgba(130, 10, 48, 0.92)');
  grad.addColorStop(0.55, 'rgba(226, 48, 98, 0.88)');
  grad.addColorStop(1.0, 'rgba(255, 184, 206, 0.86)');
  ctx.fillStyle = grad;
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface AmbientAtmosphere {
  worldGroup: THREE.Group;
  dewGroup: THREE.Group;
  update: (t: number, dt: number, bloomProgress: number) => void;
  dispose: () => void;
}

export function createAmbientAtmosphere(
  metadata: Array<{ bloomPos: THREE.Vector3; partType: number }>,
  isMobile: boolean
): AmbientAtmosphere {
  const worldGroup = new THREE.Group();
  const dewGroup = new THREE.Group();

  // --------------------------------------------------- 1. Drifting falling petals
  const petalCount = isMobile ? 12 : 18;
  const petalTex = createPetalTexture();
  const petalGeom = new THREE.PlaneGeometry(0.18, 0.18, 2, 2);
  // Subtle cup curvature so tumbling petals look organic
  const pAttr = petalGeom.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pAttr.count; i++) {
    const x = pAttr.getX(i);
    const y = pAttr.getY(i);
    pAttr.setZ(i, -(x * x + y * y) * 1.4);
  }
  petalGeom.computeVertexNormals();

  const petalMat = new THREE.MeshBasicMaterial({
    map: petalTex,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false
  });

  interface FallingPetal {
    mesh: THREE.Mesh;
    baseX: number;
    baseZ: number;
    speedY: number;
    swayAmp: number;
    swayFreq: number;
    rotSpeed: THREE.Vector3;
    phase: number;
  }

  const petals: FallingPetal[] = [];
  for (let i = 0; i < petalCount; i++) {
    const mesh = new THREE.Mesh(petalGeom, petalMat);
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.1 + Math.random() * 4.4;
    const baseX = Math.cos(angle) * radius;
    const baseZ = Math.sin(angle) * radius;
    const startY = -2.2 + Math.random() * 7.6;
    const scale = 0.65 + Math.random() * 0.85;
    mesh.position.set(baseX, startY, baseZ);
    mesh.scale.setScalar(scale);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    worldGroup.add(mesh);
    petals.push({
      mesh,
      baseX,
      baseZ,
      speedY: 0.24 + Math.random() * 0.34,
      swayAmp: 0.25 + Math.random() * 0.55,
      swayFreq: 0.45 + Math.random() * 0.7,
      rotSpeed: new THREE.Vector3(
        (Math.random() - 0.5) * 1.1,
        (Math.random() - 0.5) * 0.9,
        (Math.random() - 0.5) * 1.2
      ),
      phase: Math.random() * Math.PI * 2
    });
  }

  // --------------------------------------------------- 2. Tiny glossy dewdrops on petals
  const dewGeom = new THREE.SphereGeometry(0.022, 12, 10);
  const dewMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fff5fb'),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });

  const petalSpots = metadata.filter(
    (m) => m.partType === PART_PETAL && m.bloomPos.y > 0.05 && Math.hypot(m.bloomPos.x, m.bloomPos.z) > 0.62
  );
  const dewCount = Math.min(isMobile ? 9 : 14, petalSpots.length);
  const dewDrops: Array<{ mesh: THREE.Mesh; phase: number; baseScale: number }> = [];
  const step = Math.max(1, Math.floor(petalSpots.length / Math.max(1, dewCount)));

  for (let i = 0; i < dewCount; i++) {
    const sample = petalSpots[(i * step + 7) % petalSpots.length];
    const p = sample.bloomPos;
    const drop = new THREE.Mesh(dewGeom, dewMat);
    const out = new THREE.Vector3(p.x, 0.2, p.z).normalize();
    drop.position.copy(p).addScaledVector(out, 0.032);
    const baseScale = 0.62 + Math.random() * 0.75;
    drop.scale.set(baseScale, baseScale * 0.86, baseScale);
    dewGroup.add(drop);
    dewDrops.push({ mesh: drop, phase: Math.random() * Math.PI * 2, baseScale });
  }

  // --------------------------------------------------- 3. Floating fireflies / ambient pollen
  const fireflyCount = isMobile ? 28 : 44;
  const glowTex = createSoftGlowTexture();
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffMeta: Array<{ bx: number; by: number; bz: number; speed: number; phase: number; amp: number }> = [];

  for (let i = 0; i < fireflyCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.6 + Math.random() * 5.6;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;
    const by = -1.8 + Math.random() * 5.8;
    ffPositions[i * 3] = bx;
    ffPositions[i * 3 + 1] = by;
    ffPositions[i * 3 + 2] = bz;
    ffMeta.push({
      bx,
      by,
      bz,
      speed: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      amp: 0.16 + Math.random() * 0.34
    });
  }

  const ffGeom = new THREE.BufferGeometry();
  ffGeom.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const ffMat = new THREE.PointsMaterial({
    map: glowTex,
    color: new THREE.Color('#ffe8d8'),
    size: 0.19,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const fireflies = new THREE.Points(ffGeom, ffMat);
  fireflies.frustumCulled = false;
  worldGroup.add(fireflies);

  function update(t: number, dt: number, bloomProgress: number) {
    // 1. Update falling petals
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    for (const p of petals) {
      p.mesh.position.y -= p.speedY * safeDt;
      if (p.mesh.position.y < -2.6) {
        p.mesh.position.y = 5.4 + Math.random() * 1.4;
      }
      p.mesh.position.x = p.baseX + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
      p.mesh.position.z = p.baseZ + Math.cos(t * p.swayFreq * 0.8 + p.phase) * (p.swayAmp * 0.75);
      p.mesh.rotation.x += p.rotSpeed.x * safeDt;
      p.mesh.rotation.y += p.rotSpeed.y * safeDt;
      p.mesh.rotation.z += p.rotSpeed.z * safeDt;
    }

    // 2. Twinkle dewdrops gently once bloom opens
    const dewAppear = Math.min(1, Math.max(0, (bloomProgress - 0.65) / 0.35));
    dewMat.opacity = dewAppear * 0.82;
    for (const d of dewDrops) {
      const shimmer = 0.82 + 0.32 * Math.sin(t * 2.2 + d.phase);
      d.mesh.scale.set(d.baseScale * shimmer, d.baseScale * 0.86 * shimmer, d.baseScale * shimmer);
    }

    // 3. Gently drift & breathe fireflies
    const pos = ffGeom.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < fireflyCount; i++) {
      const m = ffMeta[i];
      pos.setXYZ(
        i,
        m.bx + Math.sin(t * m.speed + m.phase) * m.amp,
        m.by + Math.cos(t * m.speed * 0.7 + m.phase) * (m.amp * 1.15),
        m.bz + Math.sin(t * m.speed * 0.5 + m.phase * 1.3) * (m.amp * 0.7)
      );
    }
    pos.needsUpdate = true;
    ffMat.opacity = 0.55 + 0.22 * Math.sin(t * 0.9);
  }

  const dispose = () => {
    petalTex.dispose();
    petalGeom.dispose();
    petalMat.dispose();
    dewGeom.dispose();
    dewMat.dispose();
    glowTex.dispose();
    ffGeom.dispose();
    ffMat.dispose();
  };

  return { worldGroup, dewGroup, update, dispose };
}
