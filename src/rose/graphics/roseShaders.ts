import * as THREE from 'three';

export const ROSE_VERTEX_SHADER = /* glsl */ `
  attribute vec4 aUvRect;
  attribute vec4 aScatterPosScale;
  attribute vec4 aBudPosAspect;
  attribute vec4 aBudRot;
  attribute vec4 aBloomPosLayer;
  attribute vec4 aBloomRot;
  attribute vec4 aColorPart;
  attribute vec4 aBudColorSeed;
  attribute vec2 aTiming;

  uniform float uTime;
  uniform float uGatherProgress;
  uniform float uStemProgress;
  uniform float uBloomProgress;
  uniform vec2 uSunTilt;

  varying vec2 vUv;
  varying vec2 vUvFlip;
  varying vec3 vColor;
  varying vec3 vBudColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vAlpha;
  varying float vLayerIndex;
  varying float vPartType;
  varying float vGatherFactor;
  varying float vBloomT;
  varying float vSeed;

  float quintic(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  vec3 rotateByQuat(vec3 v, vec4 q) {
    vec3 t = 2.0 * cross(q.xyz, v);
    return v + q.w * t + cross(q.xyz, t);
  }

  vec4 slerpQuat(vec4 q1, vec4 q2, float t) {
    float dotVal = dot(q1, q2);
    vec4 q2Adj = dotVal < 0.0 ? -q2 : q2;
    dotVal = abs(dotVal);
    if (dotVal > 0.9995) {
      return normalize(mix(q1, q2Adj, t));
    }
    float theta0 = acos(clamp(dotVal, -1.0, 1.0));
    float theta = theta0 * t;
    float sinTheta = sin(theta);
    float sinTheta0 = sin(theta0);
    float s0 = cos(theta) - dotVal * sinTheta / sinTheta0;
    float s1 = sinTheta / sinTheta0;
    return normalize(s0 * q1 + s1 * q2Adj);
  }

  void main() {
    vec3 aScatterPos = aScatterPosScale.xyz;
    float aQuadScale = aScatterPosScale.w;
    vec3 aBudPos = aBudPosAspect.xyz;
    float aAspect = aBudPosAspect.w;
    vec3 aBloomPos = aBloomPosLayer.xyz;
    float aLayerIndex = aBloomPosLayer.w;
    vec3 aColor = aColorPart.rgb;
    float aPartType = aColorPart.w;
    vec3 aBudColor = aBudColorSeed.rgb;
    float aSeed = aBudColorSeed.w;
    float aGatherDelay = aTiming.x;
    float aBloomDelay = aTiming.y;

    float vCoord = mix(aUvRect.y, aUvRect.w, uv.y);
    vUv = vec2(mix(aUvRect.x, aUvRect.z, uv.x), vCoord);
    vUvFlip = vec2(mix(aUvRect.z, aUvRect.x, uv.x), vCoord);

    vColor = aColor;
    vBudColor = aBudColor;
    vLayerIndex = aLayerIndex;
    vPartType = aPartType;
    vSeed = aSeed;

    bool isPetal = aPartType < 0.5;
    bool isSepal = abs(aPartType - 1.0) < 0.2;
    bool isLeaf = aPartType > 2.5;

    float gatherT = 1.0;
    float bloomT = 0.0;

    if (isPetal) {
      gatherT = quintic((uGatherProgress - aGatherDelay * 0.72) / 0.28);
      // Cohesive petal-by-petal cascade: each petal moves as one living unit over a crisp 0.22 window
      bloomT = quintic((uBloomProgress - aBloomDelay) / 0.22);
    } else if (isSepal) {
      gatherT = quintic((uStemProgress - (aGatherDelay - 0.45) * 0.85) / 0.45);
      bloomT = quintic((uBloomProgress - aBloomDelay * 0.45) / 0.55);
    } else if (isLeaf) {
      gatherT = quintic((uStemProgress - (aGatherDelay - 0.50) * 0.85) / 0.48);
      bloomT = quintic(clamp(gatherT * 0.92 + uBloomProgress * 0.08, 0.0, 1.0));
    } else {
      gatherT = quintic((uStemProgress - (aGatherDelay - 0.38) * 0.82) / 0.36);
      bloomT = 1.0;
    }

    vGatherFactor = gatherT;
    vBloomT = bloomT;

    vec3 targetPos = mix(aBudPos, aBloomPos, bloomT);
    vec4 targetQuat = slerpQuat(aBudRot, aBloomRot, bloomT);

    if (isPetal) {
      vec3 radDir = normalize(vec3(aBloomPos.x, 0.0, aBloomPos.z) + vec3(0.0001, 0.0, 0.0001));
      float arc = sin(bloomT * 3.14159265) * 0.10 * (0.25 + 0.75 * aLayerIndex);
      float lift = sin(bloomT * 3.14159265) * 0.16 * aLayerIndex;
      targetPos += radDir * arc + vec3(0.0, lift, 0.0);
    }

    float swirlAngle = (1.0 - gatherT) * (1.1 + aSeed * 1.45);
    float cS = cos(swirlAngle);
    float sS = sin(swirlAngle);
    vec3 swirledScatter = vec3(
      aScatterPos.x * cS - aScatterPos.z * sS,
      aScatterPos.y + sin((1.0 - gatherT) * 3.14159) * (aSeed - 0.5) * 0.55,
      aScatterPos.x * sS + aScatterPos.z * cS
    );

    if (!isPetal && !isSepal && !isLeaf) {
      swirledScatter = mix(aBudPos, aScatterPos * 0.25 + vec3(0.0, -0.25, 0.0), 0.32);
    }

    vec3 pos = mix(swirledScatter, targetPos, gatherT);

    vec4 scatterQuat = vec4(0.0, 0.0, sin((aSeed - 0.5) * 0.15), cos((aSeed - 0.5) * 0.15));
    vec4 quat = slerpQuat(scatterQuat, targetQuat, smoothstep(0.18, 0.95, gatherT));

    float liveAmp = smoothstep(0.4, 1.0, gatherT);

    // Heliotropism: upper stem and flower head bend organically toward the sun
    float helioLen = length(uSunTilt);
    if (helioLen > 0.0005) {
      float bendW = smoothstep(-2.8, 0.15, pos.y) * liveAmp;
      float rx = uSunTilt.y * bendW;
      float rz = -uSunTilt.x * bendW;
      vec4 qx = vec4(sin(rx * 0.5), 0.0, 0.0, cos(rx * 0.5));
      vec4 qz = vec4(0.0, 0.0, sin(rz * 0.5), cos(rz * 0.5));
      // Compose qz * qx
      vec4 qHelio = vec4(
        qz.w * qx.x + qz.x * qx.w + qz.y * qx.z - qz.z * qx.y,
        qz.w * qx.y - qz.x * qx.z + qz.y * qx.w + qz.z * qx.x,
        qz.w * qx.z + qz.x * qx.y - qz.y * qx.x + qz.z * qx.w,
        qz.w * qx.w - qz.x * qx.x - qz.y * qx.y - qz.z * qx.z
      );
      vec3 pivot = vec3(0.0, -2.5, 0.0);
      pos = pivot + rotateByQuat(pos - pivot, qHelio);
      quat = vec4(
        qHelio.w * quat.x + qHelio.x * quat.w + qHelio.y * quat.z - qHelio.z * quat.y,
        qHelio.w * quat.y - qHelio.x * quat.z + qHelio.y * quat.w + qHelio.z * quat.x,
        qHelio.w * quat.z + qHelio.x * quat.y - qHelio.y * quat.x + qHelio.z * quat.w,
        qHelio.w * quat.w - qHelio.x * quat.x - qHelio.y * quat.y - qHelio.z * quat.z
      );
    }

    // Coherent traveling wind gust across the garden
    float windPhase = uTime * 0.88 + pos.x * 0.35 + pos.z * 0.25;
    float gust = sin(windPhase) * 0.65 + sin(uTime * 1.55 + pos.x * 0.7 - pos.z * 0.4) * 0.35;
    float heightFromRoot = smoothstep(-3.35, 1.2, pos.y);
    float plantSway = gust * 0.055 * heightFromRoot * liveAmp;

    pos.x += plantSway;
    pos.z += cos(windPhase * 0.8 + 0.6) * 0.025 * heightFromRoot * liveAmp;

    if (isPetal) {
      float breath = sin(uTime * 1.15 + aLayerIndex * 3.2 + aSeed * 4.0) * 0.014 * (0.25 + 0.75 * bloomT);
      float flutter = sin(uTime * 2.4 + aSeed * 12.0 + pos.x * 1.8) * 0.011 * (0.2 + 0.8 * aLayerIndex) * bloomT;
      vec3 outDir = normalize(vec3(pos.x, 0.15, pos.z) + vec3(0.0001));
      pos += outDir * (breath + flutter) * liveAmp;
      pos.y += cos(uTime * 0.9 + aSeed * 6.28) * 0.008 * liveAmp;
    } else {
      float stemSway = sin(uTime * 0.95 + pos.y * 0.5) * 0.014 * smoothstep(-0.2, -3.2, pos.y);
      pos.x += stemSway * liveAmp;
      if (isLeaf) {
        pos.y += (sin(uTime * 1.35 + aSeed * 5.0) * 0.018 + gust * 0.02) * liveAmp;
      }
    }

    // Gentle foreground scale boost during cosmic gather (restrained so center never blobs)
    float scatterScaleBoost = isPetal ? mix(1.45, 1.0, gatherT) : mix(0.65, 1.0, gatherT);
    float qH = aQuadScale * scatterScaleBoost;
    float qW = qH * aAspect;

    vec3 localQuad = vec3(position.x * qW, position.y * qH, 0.0);
    vec3 rotatedQuad = rotateByQuat(localQuad, quat);
    vec3 finalLocalPos = pos + rotatedQuad;

    vec3 localNormal = rotateByQuat(vec3(0.0, 0.0, 1.0), quat);

    vec4 worldPos = modelMatrix * vec4(finalLocalPos, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * localNormal);

    if (isPetal) {
      vAlpha = smoothstep(0.0, 0.18, gatherT) * mix(0.72, 1.0, gatherT);
    } else {
      vAlpha = smoothstep(0.02, 0.35, gatherT);
    }

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const ROSE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uBloomProgress;
  uniform float uMacroDim;
  uniform float uTime;
  uniform vec3 uKeyDir;
  uniform float uSunWarmth;

  varying vec2 vUv;
  varying vec2 vUvFlip;
  varying vec3 vColor;
  varying vec3 vBudColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vAlpha;
  varying float vLayerIndex;
  varying float vPartType;
  varying float vGatherFactor;
  varying float vBloomT;
  varying float vSeed;

  void main() {
    // Un-mirror backfaces so underside petals & stems always read left-to-right
    vec2 sampleUv = gl_FrontFacing ? vUv : vUvFlip;
    float mask = texture2D(uAtlas, sampleUv).a;
    if (mask < 0.22 || vAlpha < 0.02) discard;

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) N = -N;
    float ndotv = clamp(dot(N, viewDir), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.2);

    // Botanical key light (dynamic sun or studio moon) + cool-indigo rim light
    vec3 keyDir = normalize(uKeyDir);
    vec3 rimDir = normalize(vec3(-0.6, 0.42, -0.75));
    float wrapDiff = clamp(dot(N, keyDir) * 0.5 + 0.5, 0.0, 1.0);
    float rimDiff = clamp(dot(N, rimDir) * 0.5 + 0.5, 0.0, 1.0);

    // Subsurface scattering when light passes through thin petals or leaves
    float sss = pow(clamp(dot(viewDir, -keyDir + N * 0.45), 0.0, 1.0), 2.4);
    vec3 halfVec = normalize(keyDir + viewDir);
    float spec = pow(max(dot(N, halfVec), 0.0), 24.0);

    bool isPetal = vPartType < 0.5;
    vec3 baseCol = vColor;

    if (isPetal) {
      float matureBlend = smoothstep(0.08, 0.72, uBloomProgress);
      baseCol = mix(vBudColor, vColor, matureBlend);

      // Deep cup ambient occlusion in the inner spiral -> luminous outer petals
      float coreAO = mix(0.70, 1.08, smoothstep(0.0, 0.88, vLayerIndex));
      float lightShade = mix(0.74, 1.18 + uSunWarmth * 0.10, wrapDiff);
      vec3 sssTint = baseCol * vec3(1.28, 1.06, 1.12) + mix(vec3(0.12, 0.04, 0.06), vec3(0.18, 0.12, 0.02), uSunWarmth);
      vec3 velvetSheen = mix(baseCol, mix(vec3(1.0, 0.92, 0.95), vec3(1.0, 0.94, 0.75), uSunWarmth), 0.42) * fresnel * (0.28 + 0.48 * vLayerIndex);

      baseCol = baseCol * coreAO * lightShade
        + sssTint * sss * (0.22 + 0.34 * vLayerIndex + uSunWarmth * 0.18)
        + velvetSheen
        + mix(vec3(0.95, 0.92, 0.98), vec3(1.0, 0.92, 0.72), uSunWarmth) * spec * 0.16
        + vec3(0.08, 0.10, 0.16) * rimDiff * fresnel * 0.35;
    } else {
      // Waxy botanical stem, sepal & leaf shading with green subsurface glow
      float lightShade = mix(0.85, 1.48, wrapDiff);
      vec3 leafSSS = vec3(0.18, 0.52, 0.30) * sss * 0.38;
      vec3 waxySpec = vec3(0.72, 0.95, 0.82) * spec * 0.22;
      baseCol = baseCol * lightShade + leafSSS + waxySpec + vec3(0.08, 0.24, 0.17) * fresnel;
    }

    // Distance-based macro separation without blowing out foreground text
    float camDist = length(cameraPosition - vWorldPos);
    float macroNearBoost = 1.0 + 0.18 * (1.0 - smoothstep(0.55, 2.0, camDist));
    float depthFalloff = mix(1.0, smoothstep(7.0, 1.35, camDist) * 0.65 + 0.35, uMacroDim);

    float gatherGlow = (1.0 - vGatherFactor) * 0.18;
    vec3 finalCol = baseCol * macroNearBoost * depthFalloff + baseCol * gatherGlow;

    // Soft anti-aliased stroke coverage while writing depth cleanly
    float strokeAlpha = smoothstep(0.22, 0.72, mask);
    float outAlpha = strokeAlpha * vAlpha * (isPetal ? 0.92 : 0.95);
    if (outAlpha < 0.02) discard;

    gl_FragColor = vec4(finalCol, outAlpha);
  }
`;

export function createRoseMaterial(atlasTexture: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTexture },
      uTime: { value: 0 },
      uGatherProgress: { value: 0 },
      uStemProgress: { value: 0 },
      uBloomProgress: { value: 0 },
      uMacroDim: { value: 0 },
      uSunTilt: { value: new THREE.Vector2(0, 0) },
      uKeyDir: { value: new THREE.Vector3(0.45, 0.82, 0.55).normalize() },
      uSunWarmth: { value: 0 },
    },
    vertexShader: ROSE_VERTEX_SHADER,
    fragmentShader: ROSE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
}
