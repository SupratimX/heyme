// made by supratim gogoi
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { LANGUAGES } from './data/languages';
import { createLanguageTextAtlas } from './graphics/textAtlas';
import { PART_PETAL } from './graphics/roseGeometry';
import { buildFlowerGeometryBuffers } from './graphics/flowerBuilders';
import { createRoseMaterial } from './graphics/roseShaders';
import { createGrassField } from './graphics/grassField';
import { createSunSystem } from './graphics/sunSystem';
import { createButterfly } from './graphics/butterfly';
import { createAmbientAtmosphere } from './graphics/ambientAtmosphere';
import { evaluateTimeline, sampleCameraCurve } from './graphics/timeline';

// Spotlight zoom-in languages (exact order requested)
const SPOT_LANGS = ['Assamese', 'Hindi', 'English', 'Nepali', 'Bengali'];
const SPOT_START = 20.2;
const SPOT_DUR = 1.9;
const SPOT_END = SPOT_START + SPOT_LANGS.length * SPOT_DUR;
const ROSE_END = 20.0;
const DURATION = 35.0;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

function phraseTexture(lang) {
  const fs = 96;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `500 ${fs}px ${lang.fontFamily}`;
  const textW = Math.ceil(ctx.measureText(lang.phrase).width);
  const padX = 140;
  const H = Math.round(fs * 2.8);
  c.width = textW + padX * 2;
  c.height = H;

  ctx.filter = 'blur(28px)';
  ctx.fillStyle = 'rgba(6, 1, 4, 0.9)';
  ctx.fillRect(padX * 0.55, H * 0.2, c.width - padX * 1.1, H * 0.6);
  ctx.filter = 'none';
  ctx.font = `500 ${fs}px ${lang.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = lang.rtl ? 'rtl' : 'ltr';
  ctx.shadowColor = 'rgba(255, 70, 135, 1)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#fff';
  ctx.fillText(lang.phrase, c.width / 2, H * 0.53);
  ctx.shadowBlur = 0;
  ctx.fillText(lang.phrase, c.width / 2, H * 0.53);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: c.width / H, textFrac: textW / c.width, textH: (fs * 1.25) / H };
}

function makeSpot(metadata, roseGroup, langIndex, wantAz) {
  const lang = LANGUAGES[langIndex];
  const pick = (strict) => {
    let best = null;
    let bestScore = -Infinity;
    for (const m of metadata) {
      if (m.languageIndex !== langIndex) continue;
      if (strict && m.partType !== PART_PETAL) continue;
      const p = m.bloomPos;
      const rh = Math.hypot(p.x, p.z);
      if (strict && (p.y < -0.1 || rh < 0.6)) continue;
      let d = Math.abs(Math.atan2(p.z, p.x) - wantAz) % (Math.PI * 2);
      if (d > Math.PI) d = Math.PI * 2 - d;
      const score = rh * 0.8 + p.y * 0.3 - d * 0.7;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    return best;
  };
  const best = pick(true) || pick(false) || new THREE.Vector3(1, 0.5, 0);
  const normal = new THREE.Vector3(best.x, 0, best.z);
  if (normal.lengthSq() < 1e-6) normal.set(1, 0, 0);
  normal.normalize();
  normal.y = 0.45;
  normal.normalize();

  const { tex, aspect, textFrac, textH } = phraseTexture(lang);
  let tw = 0.5;
  const th = (tw / textFrac / aspect) * textH;
  if (th > 0.15) tw *= 0.15 / th;
  const w = tw / textFrac;
  const h = w / aspect;
  const frame = tw / 0.43;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      color: new THREE.Color('#ffe3ec'),
      opacity: 0
    })
  );
  mesh.position.copy(best).addScaledVector(normal, 0.05);
  mesh.lookAt(mesh.position.clone().add(normal));
  mesh.renderOrder = 10;
  mesh.visible = false;
  roseGroup.add(mesh);
  return { lang, langIndex, mesh, normal, frame };
}

export async function createRoseScene(canvas, container, callbacks = {}) {
  const { onSpot, onProgress, onPhase, onReady } = callbacks;
  let disposed = false;

  const getSize = () => [Math.max(1, container.clientWidth), Math.max(1, container.clientHeight)];
  let [W, H] = getSize();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050304');
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.02, 80);

  const isMobile = window.matchMedia('(pointer: coarse)').matches && Math.min(W, H) < 900;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
  renderer.setSize(W, H, false);
  renderer.setClearColor(new THREE.Color('#050304'), 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(W / 2)), Math.max(1, Math.floor(H / 2))),
    0.24,
    0.45,
    0.62
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const roseGroup = new THREE.Group();
  scene.add(roseGroup);

  const grassField = createGrassField(isMobile);
  scene.add(grassField.group);

  const sunSystem = createSunSystem();
  scene.add(sunSystem.group);

  const butterfly = createButterfly();
  roseGroup.add(butterfly.group);

  const atlas = await createLanguageTextAtlas(renderer);
  if (disposed) {
    renderer.dispose();
    return { replay: () => {}, skip: () => {}, dispose: () => {} };
  }

  const data = buildFlowerGeometryBuffers(atlas.entries, 'rose');

  const atmosphere = createAmbientAtmosphere(data.metadata, isMobile);
  scene.add(atmosphere.worldGroup);
  roseGroup.add(atmosphere.dewGroup);
  const plane = new THREE.PlaneGeometry(1, 1);
  const mkGeom = (buf) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = plane.index;
    g.setAttribute('position', plane.getAttribute('position'));
    g.setAttribute('uv', plane.getAttribute('uv'));
    g.instanceCount = buf.count;
    const set = (n, a, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(a, k));
    set('aUvRect', buf.uvRect, 4);
    set('aScatterPosScale', buf.scatterPosScale, 4);
    set('aBudPosAspect', buf.budPosAspect, 4);
    set('aBudRot', buf.budRot, 4);
    set('aBloomPosLayer', buf.bloomPosLayer, 4);
    set('aBloomRot', buf.bloomRot, 4);
    set('aColorPart', buf.colorPart, 4);
    set('aBudColorSeed', buf.budColorSeed, 4);
    set('aTiming', buf.timing, 2);
    return g;
  };

  const material = createRoseMaterial(atlas.texture);
  const baseGeom = mkGeom(data.base);
  const petalGeom = mkGeom(data.petals);
  const baseMesh = new THREE.Mesh(baseGeom, material);
  const petalMesh = new THREE.Mesh(petalGeom, material);
  baseMesh.frustumCulled = petalMesh.frustumCulled = false;
  baseMesh.renderOrder = 0;
  petalMesh.renderOrder = 1;
  roseGroup.add(baseMesh, petalMesh);

  const spots = SPOT_LANGS.map((name, i) => {
    const langIndex = LANGUAGES.findIndex((l) => l.name === name);
    const s = makeSpot(data.metadata, roseGroup, langIndex >= 0 ? langIndex : 0, 0.9 + i * 1.25);
    s.start = SPOT_START + i * SPOT_DUR;
    return s;
  });

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  // Safe minDistance prevents extreme petal overdraw & WebGL context loss when zooming close
  controls.minDistance = 1.15;
  controls.maxDistance = 15;
  controls.enabled = false;

  const desiredPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const wp = new THREE.Vector3();
  const wn = new THREE.Vector3();
  const DEFAULT_KEY_DIR = new THREE.Vector3(0.45, 0.82, 0.55).normalize();
  const settledSnap = evaluateTimeline(ROSE_END);

  let mode = 'intro';
  let start = performance.now();
  let exploreStart = 0;
  let lastT = null;
  let flying = false;
  const flyPos = new THREE.Vector3();
  const flyTarget = new THREE.Vector3();
  let rafId = 0;
  let lastSpotName = '';
  let lastPhase = '';

  const setFov = (fov) => {
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  };

  const fovAt = (t) => {
    const portraitBoost = W < H * 0.85 ? 9 : 0;
    return 30 + 12 * smooth(6.0, 9.0, t) - 8 * smooth(SPOT_END, SPOT_END + 2.5, t) + 4 + portraitBoost;
  };

  const roseRotAt = (t) => (t >= 16.5 ? (t - 16.5) * 0.068 : Math.sin(t * 0.25) * 0.03);

  function setUniforms(t, snap) {
    const u = material.uniforms;
    sunSystem.update(t, false, camera);
    u.uTime.value = t;
    u.uGatherProgress.value = snap.gatherProgress;
    u.uStemProgress.value = snap.stemProgress;
    u.uBloomProgress.value = snap.bloomProgress;
    u.uMacroDim.value = snap.macroDim;
    u.uSunWarmth.value *= 0.92;
    u.uSunTilt.value.x *= 0.9;
    u.uSunTilt.value.y *= 0.9;
    u.uKeyDir.value.lerp(DEFAULT_KEY_DIR, 0.1).normalize();
    grassField.update(t, '#c70230', sunSystem.sunDir, 0.0);
  }

  function renderAt(t) {
    const snap = evaluateTimeline(Math.min(t, ROSE_END));
    setUniforms(t, snap);
    roseGroup.rotation.y = roseRotAt(t);
    // Gentle organic night-breeze sway coupling stem, petals, dewdrops & butterfly
    roseGroup.rotation.z = Math.sin(t * 0.55) * 0.022 + Math.sin(t * 1.15) * 0.008;
    roseGroup.rotation.x = Math.cos(t * 0.42) * 0.016;
    roseGroup.updateMatrixWorld(true);

    let follow = 5.8;
    let spotInfo = null;

    if (t < ROSE_END) {
      sampleCameraCurve(t, desiredPos, desiredTarget);
    } else if (t < SPOT_END) {
      const i = Math.min(spots.length - 1, Math.floor((t - SPOT_START) / SPOT_DUR));
      const s = spots[Math.max(0, i)];
      const local = clamp01((t - s.start) / SPOT_DUR);
      s.mesh.getWorldPosition(wp);
      wn.copy(s.normal).transformDirection(roseGroup.matrixWorld);
      const dist = s.frame * (1.12 - 0.2 * smooth(0, 1, local));
      desiredPos.copy(wp).addScaledVector(wn, dist).add(new THREE.Vector3(0, 0.04, 0));
      desiredTarget.copy(wp);
      follow = 3.6;
    } else {
      sampleCameraCurve(25, desiredPos, desiredTarget);
      follow = 1.7;
    }

    for (const s of spots) {
      const a =
        smooth(s.start - 0.15, s.start + 0.45, t) *
        (1 - smooth(s.start + SPOT_DUR - 0.35, s.start + SPOT_DUR + 0.05, t));
      s.mesh.visible = a > 0.001;
      s.mesh.material.opacity = a;
      s.mesh.scale.setScalar(0.85 + 0.15 * a);
      if (a > 0.001 && (!spotInfo || a > spotInfo.alpha)) {
        spotInfo = { name: s.lang.name, phrase: s.lang.phrase, fontFamily: s.lang.fontFamily, alpha: a };
      }
    }

    const dt = lastT === null ? -1 : t - lastT;
    if (dt <= 0 || dt > 0.25) {
      camera.position.copy(desiredPos);
      lookAt.copy(desiredTarget);
    } else {
      const k = 1.0 - Math.exp(-dt * follow);
      camera.position.lerp(desiredPos, k);
      lookAt.lerp(desiredTarget, k);
    }
    const safeDt = dt > 0 && dt < 0.25 ? dt : 0.016;
    butterfly.update(t, safeDt, false, 0);
    atmosphere.update(t, safeDt, snap.bloomProgress);
    lastT = t;
    setFov(fovAt(t));
    camera.lookAt(lookAt);
    composer.render();

    const pct = Math.min(100, (t / DURATION) * 100);
    onProgress?.(pct);

    const nextPhase = t >= DURATION ? 'explore' : snap.activePhase;
    if (nextPhase !== lastPhase) {
      lastPhase = nextPhase;
      onPhase?.(nextPhase);
    }

    const nextSpotKey = spotInfo ? `${spotInfo.name}:${spotInfo.alpha.toFixed(2)}` : '';
    if (nextSpotKey !== lastSpotName) {
      lastSpotName = nextSpotKey;
      onSpot?.(spotInfo);
    }
  }

  function enterExplore() {
    if (mode === 'explore') return;
    mode = 'explore';
    exploreStart = performance.now();
    const p0 = camera.position.clone();
    const l0 = lookAt.clone();
    renderAt(DURATION);
    for (const s of spots) s.mesh.visible = false;
    camera.position.copy(p0);
    controls.target.copy(l0);
    camera.lookAt(l0);
    sampleCameraCurve(25, desiredPos, desiredTarget);
    flyPos.copy(desiredPos);
    flyTarget.copy(desiredTarget);
    flying = true;
    controls.enabled = false;
    onSpot?.(null);
    onPhase?.('explore');
  }

  function replay() {
    mode = 'intro';
    flying = false;
    controls.enabled = false;
    start = performance.now();
    lastT = null;
    lastSpotName = '';
    onSpot?.(null);
  }

  const onResize = () => {
    [W, H] = getSize();
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H, false);
    composer.setSize(W, H);
    bloomPass.setSize(Math.max(1, Math.floor(W / 2)), Math.max(1, Math.floor(H / 2)));
  };
  window.addEventListener('resize', onResize);

  onReady?.();

  let prev = performance.now();
  const loop = (now) => {
    if (disposed) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (mode === 'intro') {
      const t = (now - start) / 1000;
      if (t >= DURATION) enterExplore();
      else renderAt(t);
    } else {
      const t = DURATION + (now - start) / 1000;
      setUniforms(t, settledSnap);
      if (flying) {
        const k = 1 - Math.exp(-dt * 3.2);
        camera.position.lerp(flyPos, k);
        controls.target.lerp(flyTarget, k);
        camera.lookAt(controls.target);
        if (camera.position.distanceTo(flyPos) < 0.01 && controls.target.distanceTo(flyTarget) < 0.01) {
          flying = false;
          controls.enabled = true;
        }
      } else {
        controls.update();
      }
      // Keep gentle night-breeze sway alive in explore mode too
      roseGroup.rotation.z = Math.sin(t * 0.55) * 0.022 + Math.sin(t * 1.15) * 0.008;
      roseGroup.rotation.x = Math.cos(t * 0.42) * 0.016;
      butterfly.update(t, dt, true, (now - exploreStart) / 1000);
      atmosphere.update(t, dt, settledSnap.bloomProgress);
      setFov(fovAt(DURATION));
      composer.render();
    }

    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  const dispose = () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    controls.dispose();
    baseGeom.dispose();
    petalGeom.dispose();
    plane.dispose();
    material.dispose();
    for (const s of spots) {
      s.mesh.geometry.dispose();
      s.mesh.material.map?.dispose();
      s.mesh.material.dispose();
    }
    atlas.dispose?.();
    butterfly.dispose();
    atmosphere.dispose();
    grassField.dispose?.();
    sunSystem.dispose?.();
    bloomPass.dispose?.();
    composer.renderTarget1?.dispose();
    composer.renderTarget2?.dispose();
    composer.dispose();
    renderer.dispose();
  };

  return { replay, skip: enterExplore, dispose };
}
