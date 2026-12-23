// made by supratim gogoi
import * as THREE from 'three';

function createWingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  // Soft translucent forewing + hindwing silhouette (right wing, mirrored for left)
  const drawShape = () => {
    ctx.beginPath();
    ctx.moveTo(12, 240);
    // Forewing sweeping upward & outward
    ctx.bezierCurveTo(60, 70, 290, 12, 430, 88);
    ctx.bezierCurveTo(498, 128, 488, 250, 340, 268);
    ctx.bezierCurveTo(220, 282, 120, 265, 12, 248);
    ctx.closePath();

    // Hindwing curving down softly
    ctx.moveTo(16, 252);
    ctx.bezierCurveTo(130, 256, 275, 272, 315, 342);
    ctx.bezierCurveTo(342, 396, 280, 474, 178, 456);
    ctx.bezierCurveTo(96, 442, 42, 355, 16, 252);
    ctx.closePath();
  };

  drawShape();
  const grad = ctx.createRadialGradient(40, 240, 10, 230, 230, 420);
  grad.addColorStop(0.0, 'rgba(255, 244, 235, 0.98)');
  grad.addColorStop(0.28, 'rgba(255, 186, 212, 0.92)');
  grad.addColorStop(0.62, 'rgba(232, 68, 118, 0.85)');
  grad.addColorStop(0.88, 'rgba(130, 14, 58, 0.82)');
  grad.addColorStop(1.0, 'rgba(255, 224, 200, 0.95)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Delicate luminous rim
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.78)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Subtle translucent wing veins
  ctx.strokeStyle = 'rgba(255, 235, 242, 0.42)';
  ctx.lineWidth = 2.4;
  const veins: [number, number, number, number][] = [
    [18, 238, 395, 102],
    [18, 240, 426, 174],
    [18, 244, 360, 238],
    [22, 254, 285, 338],
    [20, 256, 226, 422],
    [18, 258, 134, 420]
  ];
  for (const [x1, y1, x2, y2] of veins) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.45, (y1 + y2) * 0.48 - 18, x2, y2);
    ctx.stroke();
  }

  // Dreamy glowing pearl speckles near outer edge
  const dots: [number, number, number][] = [
    [418, 118, 8], [442, 154, 6], [426, 198, 7], [386, 236, 5],
    [292, 354, 7], [264, 408, 6], [208, 438, 5], [148, 426, 4]
  ];
  ctx.fillStyle = 'rgba(255, 248, 235, 0.9)';
  for (const [x, y, r] of dots) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface DreamyButterfly {
  group: THREE.Group;
  update: (t: number, dt: number, isExploring: boolean, exploreElapsed: number) => void;
  dispose: () => void;
}

export function createButterfly(): DreamyButterfly {
  const group = new THREE.Group();
  const wingTex = createWingTexture();

  // Body (delicate warm espresso-cream thorax)
  const bodyGeom = new THREE.CapsuleGeometry(0.016, 0.14, 6, 10);
  bodyGeom.rotateX(Math.PI / 2);
  const bodyMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffdce8'),
    transparent: true,
    opacity: 0.92,
    toneMapped: false
  });
  const body = new THREE.Mesh(bodyGeom, bodyMat);
  group.add(body);

  // Subtle wing geometry pivoted from the spine (x = 0)
  const wingGeom = new THREE.PlaneGeometry(0.34, 0.34);
  wingGeom.translate(0.17, 0, 0);

  const wingMat = new THREE.MeshBasicMaterial({
    map: wingTex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.NormalBlending
  });

  const rightPivot = new THREE.Group();
  const rightWing = new THREE.Mesh(wingGeom, wingMat);
  rightWing.rotation.x = -Math.PI / 2;
  rightPivot.add(rightWing);
  group.add(rightPivot);

  const leftPivot = new THREE.Group();
  const leftWing = new THREE.Mesh(wingGeom, wingMat);
  leftWing.rotation.x = -Math.PI / 2;
  leftWing.scale.x = -1;
  leftPivot.add(leftWing);
  group.add(leftPivot);

  // Soft dreamy fairy-dust sparkle trail (28 glowing motes)
  const MOTE_COUNT = 28;
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteGeom = new THREE.BufferGeometry();
  moteGeom.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: new THREE.Color('#ffe8d6'),
    size: 0.048,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const trail = new THREE.Points(moteGeom, moteMat);
  trail.frustumCulled = false;

  // Parent container holds both butterfly and its world-space sparkle trail
  const root = new THREE.Group();
  root.add(group, trail);

  const history: THREE.Vector3[] = Array.from({ length: MOTE_COUNT }, () => new THREE.Vector3(0, -10, 0));
  let trailTimer = 0;

  // Resting perch spot right on the upper rim of an outer-mid rose petal
  const perchPos = new THREE.Vector3(0.76, 1.04, 0.56);
  const curPos = new THREE.Vector3(2.2, 2.0, 2.2);
  const targetPos = new THREE.Vector3();
  const nextLook = new THREE.Vector3();
  const vel = new THREE.Vector3();
  const prevPos = new THREE.Vector3().copy(curPos);

  const smooth01 = (a: number, b: number, x: number) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };

  function update(t: number, dt: number, isExploring: boolean, exploreElapsed: number) {
    // Fade in gently once the stem starts forming
    const appear = smooth01(2.2, 4.8, t);
    wingMat.opacity = 0.92 * appear;
    bodyMat.opacity = 0.92 * appear;
    moteMat.opacity = 0.72 * appear;

    // 0 = flying freely, 1 = gently landed on the rose petal
    const landBlend = isExploring ? smooth01(0.6, 5.2, exploreElapsed) : 0;

    // Graceful figure-8 / spiral orbit around the blooming rose
    const angle = t * 0.62;
    const radius = 2.05 + 0.55 * Math.sin(t * 0.37);
    const orbitX = Math.cos(angle) * radius;
    const orbitZ = Math.sin(angle) * radius * 0.88;
    const orbitY = 1.25 + 0.78 * Math.sin(angle * 2.0) + 0.25 * Math.cos(t * 0.9);

    targetPos.set(orbitX, orbitY, orbitZ).lerp(perchPos, landBlend);

    // Smoothly approach the target (creates organic swooping flight and soft touchdown)
    const followRate = landBlend > 0.2 ? 3.2 : 4.2;
    const k = 1 - Math.exp(-Math.max(0.001, dt) * followRate);
    prevPos.copy(curPos);
    curPos.lerp(targetPos, k);
    group.position.copy(curPos);

    // Wingbeat slows from delicate flutter while flying to dreamy breathing flaps while perched
    const flapSpeed = THREE.MathUtils.lerp(13.5, 1.9, landBlend);
    const flapAmp = THREE.MathUtils.lerp(0.95, 0.36, landBlend);
    const baseOpen = THREE.MathUtils.lerp(0.1, 0.52, landBlend);
    const flap = baseOpen + Math.sin(t * flapSpeed) * flapAmp;
    rightPivot.rotation.z = flap;
    leftPivot.rotation.z = -flap;

    // Orientation: face flight direction while flying, settle gracefully on petal when landed
    if (landBlend < 0.85) {
      vel.subVectors(curPos, prevPos).multiplyScalar(18);
      nextLook.copy(curPos).add(vel);
      if (nextLook.distanceToSquared(curPos) > 0.0001) {
        group.lookAt(nextLook);
      }
      group.rotation.z += Math.sin(t * 1.4) * 0.14 * (1 - landBlend);
    } else {
      const restYaw = Math.atan2(perchPos.x, perchPos.z) + 0.55;
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, -0.26, k);
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, restYaw, k);
      group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, 0.12, k);
    }

    // Gentle floating scale pulse
    group.scale.setScalar(1.0 + 0.04 * Math.sin(t * 2.1));

    // Update trailing sparkle dust
    trailTimer += dt;
    if (trailTimer >= 0.045) {
      trailTimer = 0;
      history.pop();
      if (landBlend < 0.92) {
        history.unshift(
          new THREE.Vector3(
            curPos.x + (Math.random() - 0.5) * 0.18,
            curPos.y + (Math.random() - 0.5) * 0.14,
            curPos.z + (Math.random() - 0.5) * 0.18
          )
        );
      } else {
        // Gentle rising pollen motes right above the perched butterfly
        history.unshift(
          new THREE.Vector3(
            perchPos.x + (Math.random() - 0.5) * 0.32,
            perchPos.y + Math.random() * 0.28,
            perchPos.z + (Math.random() - 0.5) * 0.32
          )
        );
      }
      const attr = moteGeom.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < MOTE_COUNT; i++) {
        history[i].y += 0.008;
        attr.setXYZ(i, history[i].x, history[i].y, history[i].z);
      }
      attr.needsUpdate = true;
    }
  }

  const dispose = () => {
    wingTex.dispose();
    wingGeom.dispose();
    wingMat.dispose();
    bodyGeom.dispose();
    bodyMat.dispose();
    moteGeom.dispose();
    moteMat.dispose();
  };

  return { group: root, update, dispose };
}
