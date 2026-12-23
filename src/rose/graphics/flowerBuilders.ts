import * as THREE from "three";
import type { PhraseAtlasEntry } from "./textAtlas";
import {
  BASE_INSTANCES,
  LEAF_INSTANCES,
  PART_LEAF,
  PART_PETAL,
  PART_SEPAL,
  PART_STEM,
  PETAL_INSTANCES,
  SEPAL_INSTANCES,
  TOTAL_INSTANCES,
  buildRoseGeometryBuffers,
  clamp,
  computeSurfaceFrame,
  createBufferSet,
  createRng,
  createStemCurve,
  evalLeafSurface,
  evalPetalSurface,
  evalSepalSurface,
  lerp,
  smoothstep,
  type PackedAttributeBuffers,
  type PetalSpec,
  type RoseGeometryData,
  type RoseInstanceMetadata,
} from "./roseGeometry";

export type FlowerId = "rose" | "sunflower" | "lily" | "tulip" | "lotus" | "daisy";

export interface FlowerMeta {
  id: FlowerId;
  name: string;
  accent: string;
  quote: string;
}

export const FLOWER_LIST: FlowerMeta[] = [
  { id: "rose", name: "Rose", accent: "#f43f5e", quote: "Love has no language,<br />yet every language knows how to express it." },
  { id: "sunflower", name: "Sunflower", accent: "#facc15", quote: "Wherever there is light,<br />a thousand words of love turn toward it." },
  { id: "lily", name: "Lily", accent: "#f9a8d4", quote: "Six petals open to the night,<br />each line a quiet confession." },
  { id: "tulip", name: "Tulip", accent: "#fb7185", quote: "A chalice of crimson and coral,<br />holding love in every tongue." },
  { id: "lotus", name: "Lotus", accent: "#e879f9", quote: "Rising from still dark waters,<br />blooming in a hundred voices." },
  { id: "daisy", name: "Daisy", accent: "#fde047", quote: "Simple, radiant, and endless,<br />spoken in every corner of the earth." },
];

const GOLDEN_ANGLE = 137.50776405 * (Math.PI / 180);

const C_GREEN_DEEP = new THREE.Color("#065f46");
const C_GREEN_EMERALD = new THREE.Color("#10b981");
const C_GREEN_BRIGHT = new THREE.Color("#34d399");
const C_GREEN_MINT = new THREE.Color("#6ee7b7");
const C_GREEN_PALE = new THREE.Color("#a7f3d0");

function packBaseParts(
  base: PackedAttributeBuffers,
  metadata: RoseInstanceMetadata[],
  metaStart: number,
  atlasEntries: PhraseAtlasEntry[],
  rand: () => number,
  pickLanguage: (idx: number) => PhraseAtlasEntry
) {
  let basePtr = 0;
  let metaPtr = metaStart;

  const tmpBudPos = new THREE.Vector3();
  const tmpBloomPos = new THREE.Vector3();
  const tmpBudQuat = new THREE.Quaternion();
  const tmpBloomQuat = new THREE.Quaternion();
  const tmpColor = new THREE.Color();
  const tmpBudCol = new THREE.Color();

  const writeBase = (
    entry: PhraseAtlasEntry,
    qScale: number,
    pBud: THREE.Vector3,
    qBud: THREE.Quaternion,
    pBloom: THREE.Vector3,
    qBloom: THREE.Quaternion,
    colMature: THREE.Color,
    colBud: THREE.Color,
    layerN: number,
    gDelay: number,
    bDelay: number,
    pType: number
  ) => {
    const idx = basePtr++;
    base.uvRect[idx * 4] = entry.uvRect[0];
    base.uvRect[idx * 4 + 1] = entry.uvRect[1];
    base.uvRect[idx * 4 + 2] = entry.uvRect[2];
    base.uvRect[idx * 4 + 3] = entry.uvRect[3];

    const angle = Math.atan2(pBud.z, pBud.x) + (rand() - 0.5) * 2.4;
    const radius = lerp(4.0, 15.5, Math.pow(rand(), 0.72));
    base.scatterPosScale[idx * 4] = Math.cos(angle) * radius * 1.35 + (rand() - 0.5) * 2.8;
    base.scatterPosScale[idx * 4 + 1] = pBud.y * 0.7 + (rand() - 0.5) * 5.5 - 0.8;
    base.scatterPosScale[idx * 4 + 2] = Math.sin(angle) * radius * 0.95;
    base.scatterPosScale[idx * 4 + 3] = qScale;

    base.budPosAspect[idx * 4] = pBud.x;
    base.budPosAspect[idx * 4 + 1] = pBud.y;
    base.budPosAspect[idx * 4 + 2] = pBud.z;
    base.budPosAspect[idx * 4 + 3] = entry.aspect;

    base.budRot[idx * 4] = qBud.x;
    base.budRot[idx * 4 + 1] = qBud.y;
    base.budRot[idx * 4 + 2] = qBud.z;
    base.budRot[idx * 4 + 3] = qBud.w;

    base.bloomPosLayer[idx * 4] = pBloom.x;
    base.bloomPosLayer[idx * 4 + 1] = pBloom.y;
    base.bloomPosLayer[idx * 4 + 2] = pBloom.z;
    base.bloomPosLayer[idx * 4 + 3] = layerN;

    base.bloomRot[idx * 4] = qBloom.x;
    base.bloomRot[idx * 4 + 1] = qBloom.y;
    base.bloomRot[idx * 4 + 2] = qBloom.z;
    base.bloomRot[idx * 4 + 3] = qBloom.w;

    base.colorPart[idx * 4] = colMature.r;
    base.colorPart[idx * 4 + 1] = colMature.g;
    base.colorPart[idx * 4 + 2] = colMature.b;
    base.colorPart[idx * 4 + 3] = pType;

    base.budColorSeed[idx * 4] = colBud.r;
    base.budColorSeed[idx * 4 + 1] = colBud.g;
    base.budColorSeed[idx * 4 + 2] = colBud.b;
    base.budColorSeed[idx * 4 + 3] = rand();

    base.timing[idx * 2] = gDelay;
    base.timing[idx * 2 + 1] = bDelay;

    metadata[metaPtr++] = {
      languageIndex: entry.index,
      partType: pType,
      bloomPos: pBloom.clone(),
    };
  };

  // Sepals (650)
  const perSepal = SEPAL_INSTANCES / 5;
  for (let s = 0; s < 5; s++) {
    for (let i = 0; i < perSepal; i++) {
      const v = clamp((i + rand()) / perSepal, 0.04, 0.98);
      const u = clamp((rand() - 0.5) * 1.9, -0.95, 0.95);
      const entry = pickLanguage(basePtr);

      computeSurfaceFrame((uu, vv, out) => evalSepalSurface(s, uu, vv, 0.0, out), u, v, tmpBudPos, tmpBudQuat, true);
      computeSurfaceFrame((uu, vv, out) => evalSepalSurface(s, uu, vv, 1.0, out), u, v, tmpBloomPos, tmpBloomQuat, true);

      tmpColor.copy(C_GREEN_DEEP).lerp(C_GREEN_EMERALD, 0.35 + 0.65 * v).lerp(C_GREEN_MINT, smoothstep(0.6, 1.0, v) * 0.58);
      tmpBudCol.copy(C_GREEN_EMERALD).lerp(C_GREEN_BRIGHT, v * 0.6);

      writeBase(entry, lerp(0.034, 0.024, v), tmpBudPos, tmpBudQuat, tmpBloomPos, tmpBloomQuat, tmpColor, tmpBudCol, 0.95, lerp(0.55, 0.85, v * 0.6 + rand() * 0.4), 0.08 + v * 0.14, PART_SEPAL);
    }
  }

  // Stem (1,236)
  const stemCurve = createStemCurve();
  const stemRingRows = 103;
  const stemRingCols = 12;
  for (let r = 0; r < stemRingRows; r++) {
    const tStem = (r + 0.5) / stemRingRows;
    const center = stemCurve.getPoint(tStem);
    const tangent = stemCurve.getTangent(tStem).normalize();
    const binormal = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 0, 1)).normalize();
    const normalBase = new THREE.Vector3().crossVectors(binormal, tangent).normalize();
    const radius = lerp(0.118, 0.082, tStem) + 0.095 * Math.exp(-Math.pow((tStem - 0.04) / 0.045, 2));

    for (let c = 0; c < stemRingCols; c++) {
      const theta = ((c + (r % 2) * 0.5) / stemRingCols) * Math.PI * 2 + tStem * 4.2 + (rand() - 0.5) * 0.14;
      const radialDir = new THREE.Vector3().addScaledVector(normalBase, Math.cos(theta)).addScaledVector(binormal, Math.sin(theta)).normalize();
      tmpBloomPos.copy(center).addScaledVector(radialDir, radius);
      const circDir = new THREE.Vector3().crossVectors(radialDir, tangent).normalize();
      const upDir = new THREE.Vector3().crossVectors(radialDir, circDir).normalize();
      tmpBloomQuat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(circDir, upDir, radialDir));
      tmpBudPos.set(radialDir.x * 0.06, -0.16 - tStem * 0.25, radialDir.z * 0.06);
      tmpBudQuat.copy(tmpBloomQuat);

      tmpColor.copy(C_GREEN_EMERALD).lerp(C_GREEN_BRIGHT, 0.45).lerp(C_GREEN_MINT, (1.0 - tStem) * 0.32);
      tmpBudCol.copy(tmpColor).lerp(C_GREEN_MINT, 0.3);

      writeBase(pickLanguage(basePtr), lerp(0.036, 0.029, tStem), tmpBudPos, tmpBudQuat, tmpBloomPos, tmpBloomQuat, tmpColor, tmpBudCol, 1.0, clamp(0.45 + tStem * 0.45, 0.35, 0.96), tStem * 0.25, PART_STEM);
    }
  }

  // Leaves (1,100)
  const perLeaf = LEAF_INSTANCES / 2;
  const leafConfigs: Array<{ side: 1 | -1; stemT: number }> = [
    { side: 1, stemT: 0.36 },
    { side: -1, stemT: 0.60 },
  ];
  for (const cfg of leafConfigs) {
    const attach = stemCurve.getPoint(cfg.stemT);
    const cols = 11;
    const rowsPerLane = perLeaf / cols;
    for (let c = 0; c < cols; c++) {
      const laneU = ((c + 0.5) / cols) * 2 - 1;
      for (let r = 0; r < rowsPerLane; r++) {
        const v = clamp((r + (c % 2) * 0.5 + (rand() - 0.5) * 0.5) / rowsPerLane, 0.03, 0.98);
        const u = clamp(laneU + (rand() - 0.5) * (1.2 / cols), -0.96, 0.96);
        computeSurfaceFrame((uu, vv, out) => evalLeafSurface(cfg.side, attach, uu, vv, 0.0, out), u, v, tmpBudPos, tmpBudQuat, true);
        computeSurfaceFrame((uu, vv, out) => evalLeafSurface(cfg.side, attach, uu, vv, 1.0, out), u, v, tmpBloomPos, tmpBloomQuat, true);

        tmpColor.copy(C_GREEN_EMERALD).lerp(C_GREEN_BRIGHT, 0.42 + 0.35 * v).lerp(C_GREEN_PALE, smoothstep(0.72, 1.0, v) * 0.4);
        tmpBudCol.copy(tmpColor).lerp(C_GREEN_BRIGHT, 0.3);

        writeBase(pickLanguage(basePtr), lerp(0.035, 0.025, v * 0.65), tmpBudPos, tmpBudQuat, tmpBloomPos, tmpBloomQuat, tmpColor, tmpBudCol, 1.0, clamp(0.58 + cfg.stemT * 0.28 + v * 0.14, 0.5, 0.98), clamp(0.08 + cfg.stemT * 0.18 + v * 0.22, 0.05, 0.55), PART_LEAF);
      }
    }
  }
}

export function buildFlowerGeometryBuffers(
  atlasEntries: PhraseAtlasEntry[],
  flowerId: FlowerId
): RoseGeometryData {
  if (flowerId === "rose") {
    return buildRoseGeometryBuffers(atlasEntries);
  }

  const rand = createRng(22186 + flowerId.length * 97);
  const numLangs = atlasEntries.length;
  const pickLanguage = (idx: number): PhraseAtlasEntry => {
    const shuffled = (idx * 73 + Math.floor(rand() * 19)) % numLangs;
    return atlasEntries[shuffled];
  };

  const base = createBufferSet(BASE_INSTANCES);
  const petals = createBufferSet(PETAL_INSTANCES);
  const metadata: RoseInstanceMetadata[] = new Array(TOTAL_INSTANCES);

  let petalPtr = 0;
  const tmpBudPos = new THREE.Vector3();
  const tmpBloomPos = new THREE.Vector3();
  const tmpBudQuat = new THREE.Quaternion();
  const tmpBloomQuat = new THREE.Quaternion();

  const writePetal = (
    entry: PhraseAtlasEntry,
    qScale: number,
    pBud: THREE.Vector3,
    qBud: THREE.Quaternion,
    pBloom: THREE.Vector3,
    qBloom: THREE.Quaternion,
    colMature: THREE.Color,
    colBud: THREE.Color,
    layerN: number,
    gDelay: number,
    bDelay: number
  ) => {
    const idx = petalPtr++;
    petals.uvRect[idx * 4] = entry.uvRect[0];
    petals.uvRect[idx * 4 + 1] = entry.uvRect[1];
    petals.uvRect[idx * 4 + 2] = entry.uvRect[2];
    petals.uvRect[idx * 4 + 3] = entry.uvRect[3];

    const angle = Math.atan2(pBud.z, pBud.x) + (rand() - 0.5) * 2.4;
    const radius = lerp(4.0, 15.5, Math.pow(rand(), 0.72));
    petals.scatterPosScale[idx * 4] = Math.cos(angle) * radius * 1.35 + (rand() - 0.5) * 2.8;
    petals.scatterPosScale[idx * 4 + 1] = pBud.y * 0.7 + (rand() - 0.5) * 4.8 + 0.35;
    petals.scatterPosScale[idx * 4 + 2] = Math.sin(angle) * radius * 0.95;
    petals.scatterPosScale[idx * 4 + 3] = qScale;

    petals.budPosAspect[idx * 4] = pBud.x;
    petals.budPosAspect[idx * 4 + 1] = pBud.y;
    petals.budPosAspect[idx * 4 + 2] = pBud.z;
    petals.budPosAspect[idx * 4 + 3] = entry.aspect;

    petals.budRot[idx * 4] = qBud.x;
    petals.budRot[idx * 4 + 1] = qBud.y;
    petals.budRot[idx * 4 + 2] = qBud.z;
    petals.budRot[idx * 4 + 3] = qBud.w;

    petals.bloomPosLayer[idx * 4] = pBloom.x;
    petals.bloomPosLayer[idx * 4 + 1] = pBloom.y;
    petals.bloomPosLayer[idx * 4 + 2] = pBloom.z;
    petals.bloomPosLayer[idx * 4 + 3] = layerN;

    petals.bloomRot[idx * 4] = qBloom.x;
    petals.bloomRot[idx * 4 + 1] = qBloom.y;
    petals.bloomRot[idx * 4 + 2] = qBloom.z;
    petals.bloomRot[idx * 4 + 3] = qBloom.w;

    petals.colorPart[idx * 4] = colMature.r;
    petals.colorPart[idx * 4 + 1] = colMature.g;
    petals.colorPart[idx * 4 + 2] = colMature.b;
    petals.colorPart[idx * 4 + 3] = PART_PETAL;

    petals.budColorSeed[idx * 4] = colBud.r;
    petals.budColorSeed[idx * 4 + 1] = colBud.g;
    petals.budColorSeed[idx * 4 + 2] = colBud.b;
    petals.budColorSeed[idx * 4 + 3] = rand();

    petals.timing[idx * 2] = gDelay;
    petals.timing[idx * 2 + 1] = bDelay;

    metadata[idx] = {
      languageIndex: entry.index,
      partType: PART_PETAL,
      bloomPos: pBloom.clone(),
    };
  };

  // Optional Fibonacci center dome (Sunflower & Daisy)
  let domeCount = 0;
  let domeRadius = 0.65;
  let domeHeight = 0.25;
  let domeInnerCol = new THREE.Color("#451a03");
  let domeOuterCol = new THREE.Color("#f59e0b");

  if (flowerId === "sunflower") {
    domeCount = 4200;
    domeRadius = 0.72;
    domeHeight = 0.24;
    domeInnerCol = new THREE.Color("#451a03");
    domeOuterCol = new THREE.Color("#d97706");
  } else if (flowerId === "daisy") {
    domeCount = 3400;
    domeRadius = 0.48;
    domeHeight = 0.22;
    domeInnerCol = new THREE.Color("#f59e0b");
    domeOuterCol = new THREE.Color("#fde047");
  }

  for (let i = 0; i < domeCount; i++) {
    const frac = (i + 0.5) / domeCount;
    const r = domeRadius * Math.sqrt(frac);
    const theta = i * GOLDEN_ANGLE;
    const yDome = 0.14 + Math.sqrt(Math.max(0, 1 - frac)) * domeHeight;
    tmpBloomPos.set(Math.cos(theta) * r, yDome, Math.sin(theta) * r);
    tmpBudPos.set(Math.cos(theta) * r * 0.25, 0.08 + frac * 0.12, Math.sin(theta) * r * 0.25);

    const normal = new THREE.Vector3(tmpBloomPos.x, 0.55, tmpBloomPos.z).normalize();
    const right = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta)).normalize();
    const up = new THREE.Vector3().crossVectors(normal, right).normalize();
    tmpBloomQuat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, normal));
    tmpBudQuat.copy(tmpBloomQuat);

    const col = domeInnerCol.clone().lerp(domeOuterCol, Math.pow(frac, 0.7));
    writePetal(pickLanguage(i), lerp(0.026, 0.036, rand()), tmpBudPos, tmpBudQuat, tmpBloomPos, tmpBloomQuat, col, col, 0.1, rand() * 0.25, 0.55 + frac * 0.25);
  }

  // Build petals for the chosen flower
  const remainingPetals = PETAL_INSTANCES - domeCount;
  const specs: Array<{ spec: PetalSpec; colBase: THREE.Color; colTip: THREE.Color; colBud: THREE.Color }> = [];

  if (flowerId === "sunflower") {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const ring = i % 2;
      specs.push({
        spec: {
          index: i,
          layerNorm: 0.5 + ring * 0.4,
          angle: (i / n) * Math.PI * 2,
          baseRadius: 0.66,
          baseY: ring === 0 ? 0.04 : 0.08,
          width: 0.52,
          length: undefined as never,
          height: ring === 0 ? 1.55 : 1.38,
          budTilt: 0.12,
          bloomTilt: ring === 0 ? 1.38 : 1.24,
          cupDepth: 0.06,
          curlBack: 0.12,
          cornerCurl: 0.02,
          ruffleFreq: 0.5,
          ruffleAmp: 0.01,
          spiralTwist: 0.0,
          asymBias: 0,
          seed: rand(),
        } as PetalSpec,
        colBase: new THREE.Color("#ca8a04"),
        colTip: new THREE.Color("#fef08a"),
        colBud: new THREE.Color("#eab308"),
      });
    }
  } else if (flowerId === "lily") {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const ring = i % 2;
      specs.push({
        spec: {
          index: i,
          layerNorm: ring === 0 ? 0.85 : 0.45,
          angle: (i / n) * Math.PI * 2,
          baseRadius: ring === 0 ? 0.14 : 0.10,
          baseY: ring === 0 ? -0.05 : 0.02,
          width: ring === 0 ? 1.05 : 0.92,
          height: ring === 0 ? 2.15 : 2.0,
          budTilt: 0.08,
          bloomTilt: ring === 0 ? 1.22 : 0.98,
          cupDepth: 0.18,
          curlBack: 0.48,
          cornerCurl: 0.08,
          ruffleFreq: 1.1,
          ruffleAmp: 0.02,
          spiralTwist: 0,
          asymBias: 0,
          seed: rand(),
        },
        colBase: new THREE.Color(ring === 0 ? "#f472b6" : "#fbcfe8"),
        colTip: new THREE.Color("#ffffff"),
        colBud: new THREE.Color("#f9a8d4"),
      });
    }
  } else if (flowerId === "tulip") {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const ring = i % 2;
      specs.push({
        spec: {
          index: i,
          layerNorm: ring === 0 ? 0.8 : 0.35,
          angle: (i / n) * Math.PI * 2,
          baseRadius: ring === 0 ? 0.22 : 0.15,
          baseY: ring === 0 ? -0.08 : 0.0,
          width: 1.45,
          height: 1.95,
          budTilt: 0.06,
          bloomTilt: ring === 0 ? 0.44 : 0.28,
          cupDepth: 0.34,
          curlBack: 0.04,
          cornerCurl: 0.04,
          ruffleFreq: 0.4,
          ruffleAmp: 0.008,
          spiralTwist: 0.08,
          asymBias: 0,
          seed: rand(),
        },
        colBase: new THREE.Color(ring === 0 ? "#be123c" : "#f43f5e"),
        colTip: new THREE.Color("#ffe4e6"),
        colBud: new THREE.Color("#fb7185"),
      });
    }
  } else if (flowerId === "lotus") {
    const rings = [
      { count: 10, r: 0.38, y: -0.08, w: 0.95, h: 1.85, tilt: 1.24, c1: "#a21caf", c2: "#f5d0fe" },
      { count: 9, r: 0.24, y: 0.0, w: 0.84, h: 1.65, tilt: 0.88, c1: "#d946ef", c2: "#fae8ff" },
      { count: 7, r: 0.12, y: 0.08, w: 0.72, h: 1.4, tilt: 0.48, c1: "#f0abfc", c2: "#ffffff" },
    ];
    let idx = 0;
    rings.forEach((rg, rIdx) => {
      for (let i = 0; i < rg.count; i++) {
        specs.push({
          spec: {
            index: idx++,
            layerNorm: 1 - rIdx * 0.32,
            angle: (i / rg.count) * Math.PI * 2 + rIdx * 0.32,
            baseRadius: rg.r,
            baseY: rg.y,
            width: rg.w,
            height: rg.h,
            budTilt: 0.08,
            bloomTilt: rg.tilt,
            cupDepth: 0.24,
            curlBack: 0.08,
            cornerCurl: 0.03,
            ruffleFreq: 0.6,
            ruffleAmp: 0.01,
            spiralTwist: 0,
            asymBias: 0,
            seed: rand(),
          },
          colBase: new THREE.Color(rg.c1),
          colTip: new THREE.Color(rg.c2),
          colBud: new THREE.Color("#e879f9"),
        });
      }
    });
  } else {
    // Daisy
    const n = 28;
    for (let i = 0; i < n; i++) {
      specs.push({
        spec: {
          index: i,
          layerNorm: 0.75,
          angle: (i / n) * Math.PI * 2 + (i % 2) * 0.05,
          baseRadius: 0.44,
          baseY: 0.06 + (i % 2) * 0.03,
          width: 0.38,
          height: 1.45,
          budTilt: 0.1,
          bloomTilt: 1.38 + (i % 2) * 0.08,
          cupDepth: 0.04,
          curlBack: 0.1,
          cornerCurl: 0.01,
          ruffleFreq: 0.3,
          ruffleAmp: 0.008,
          spiralTwist: 0,
          asymBias: 0,
          seed: rand(),
        },
        colBase: new THREE.Color("#e2e8f0"),
        colTip: new THREE.Color("#ffffff"),
        colBud: new THREE.Color("#fef08a"),
      });
    }
  }

  const perSpec = Math.floor(remainingPetals / specs.length);
  specs.forEach((item, sIdx) => {
    const count = sIdx === specs.length - 1 ? PETAL_INSTANCES - petalPtr : perSpec;
    const delay = (1 - item.spec.layerNorm) * 0.65;
    for (let k = 0; k < count; k++) {
      const isRim = k < count * 0.16;
      const v = isRim ? lerp(0.9, 0.99, rand()) : lerp(0.05, 0.95, Math.pow(rand(), 0.85));
      const u = isRim ? lerp(-0.95, 0.95, rand()) : lerp(-0.92, 0.92, rand());

      computeSurfaceFrame((uu, vv, out) => evalPetalSurface(item.spec, uu, vv, 0.0, out), u, v, tmpBudPos, tmpBudQuat);
      computeSurfaceFrame((uu, vv, out) => evalPetalSurface(item.spec, uu, vv, 1.0, out), u, v, tmpBloomPos, tmpBloomQuat);

      const col = item.colBase.clone().lerp(item.colTip, smoothstep(0.15, 0.95, v));
      if (isRim) col.lerp(new THREE.Color("#ffffff"), 0.45);

      writePetal(
        pickLanguage(petalPtr),
        isRim ? 0.036 : lerp(0.038, 0.05, rand()),
        tmpBudPos,
        tmpBudQuat,
        tmpBloomPos,
        tmpBloomQuat,
        col,
        item.colBud,
        item.spec.layerNorm,
        lerp(0.06, 0.72, rand()),
        delay
      );
    }
  });

  packBaseParts(base, metadata, PETAL_INSTANCES, atlasEntries, rand, pickLanguage);
  return { base, petals, metadata };
}
