// made by supratim gogoi
import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { createSky } from './scene/sky';
import { createTerrain, getHeight, TV_POS_XZ } from './scene/terrain';
import { createCombTrail } from './interaction/comb';
import { createGrass } from './scene/grass';
import { createTV } from './scene/tv';
import { createMotes } from './scene/motes';
import { createPost } from './scene/post';
import { createLoader } from './ui/loader';
import { revealOverlay } from './ui/overlay';

async function init() {
  const loader = createLoader();
  const canvas = document.getElementById('meadow-gl');
  const fallback = document.getElementById('meadow-fallback');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile =
    window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 768;

  // Step 1: Fonts
  loader.setProgress(15);
  if ('fonts' in document) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  }
  loader.setProgress(30);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      powerPreference: 'high-performance'
    });
  } catch {
    canvas.hidden = true;
    fallback.hidden = false;
    await loader.lift(true);
    revealOverlay(true);
    return;
  }

  let W = window.innerWidth;
  let H = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();

  // Camera: fov 35, low just above grass height, horizon ~65% down the screen
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 200);
  const startCamPos = new THREE.Vector3(0, getHeight(0, 5.2) + 1.05, 5.2);
  const baseCamPos = new THREE.Vector3(0, getHeight(0, 4.2) + 1.05, 4.2);
  const baseTarget = new THREE.Vector3(0, getHeight(TV_POS_XZ.x, TV_POS_XZ.z) + 1.65, TV_POS_XZ.z);
  camera.position.copy(reducedMotion ? baseCamPos : startCamPos);
  camera.lookAt(baseTarget);

  // Subtle ambient fill so glossy blue TV housing reads richly
  scene.add(new THREE.HemisphereLight('#8F8AD8', '#2E3A14', 0.9));

  // Step 2: Sky + Terrain
  const sky = createSky();
  scene.add(sky.mesh);
  const terrain = createTerrain();
  scene.add(terrain.mesh);
  loader.setProgress(52);

  // Step 3: Comb Trail + Grass + TV + Motes
  const comb = createCombTrail(renderer);
  const grass = createGrass({ isMobile, trailTexture: comb.texture });
  scene.add(grass.mesh);
  const tv = createTV();
  scene.add(tv.group);
  const motes = createMotes(isMobile ? 260 : 600);
  scene.add(motes.points);
  loader.setProgress(78);

  // Step 4: Post-processing + shader compile
  const post = createPost({ renderer, scene, camera, width: W, height: H, isMobile });
  renderer.compile(scene, camera);
  loader.setProgress(100);

  // Pointer parallax + terrain-only raycast for grass combing
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0 };
  const smoothed = { x: 0, y: 0 };

  const handlePointer = (clientX, clientY) => {
    const nx = (clientX / Math.max(1, W)) * 2 - 1;
    const ny = (clientY / Math.max(1, H)) * 2 - 1;
    pointer.x = THREE.MathUtils.clamp(nx, -1, 1);
    pointer.y = THREE.MathUtils.clamp(ny, -1, 1);

    // Intersect terrain ONLY, never blades
    ndc.set(nx, -ny);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(terrain.mesh, false);
    if (hits.length > 0) {
      comb.stroke(hits[0].point.x, hits[0].point.z);
    }
  };

  window.addEventListener('pointermove', (e) => handlePointer(e.clientX, e.clientY), { passive: true });
  window.addEventListener('pointerdown', (e) => handlePointer(e.clientX, e.clientY), { passive: true });
  window.addEventListener('pointerup', () => comb.endStroke(), { passive: true });
  window.addEventListener('pointerleave', () => comb.endStroke(), { passive: true });

  window.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  window.addEventListener('touchend', () => comb.endStroke(), { passive: true });

  const onResize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H, false);
    post.setSize(W, H);
  };
  window.addEventListener('resize', onResize);

  // Pause rendering when tab is hidden
  let paused = document.hidden;
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
  });

  // "See your first tape" -> open the 3D scrolling letter + our book PDF page
  document.getElementById('rk-cta')?.addEventListener('click', () => {
    window.location.href = '/letter.html';
  });

  // Start render loop
  let prev = performance.now();
  const start = prev;
  const loop = (now) => {
    requestAnimationFrame(loop);
    if (paused) return;

    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const t = reducedMotion ? 0 : (now - start) / 1000;

    if (!reducedMotion) {
      smoothed.x += (pointer.x - smoothed.x) * 0.04;
      smoothed.y += (pointer.y - smoothed.y) * 0.04;
      camera.position.x = baseCamPos.x + smoothed.x * 0.3;
      camera.position.y = baseCamPos.y - smoothed.y * 0.14;
      camera.lookAt(baseTarget);
    }

    comb.update(dt);
    sky.update(t);
    tv.update(t);
    grass.update(t, tv.worldPos);
    motes.update(t);
    post.update(t);

    post.composer.render();
  };
  requestAnimationFrame(loop);

  // Intro sequence: lift curtain -> ease camera forward -> reveal viewfinder & copy
  await loader.lift(reducedMotion);
  if (!reducedMotion) {
    gsap.to(baseCamPos, { z: 3.6, duration: 1.4, ease: 'power3.out' });
  }
  revealOverlay(reducedMotion);
}

init();
