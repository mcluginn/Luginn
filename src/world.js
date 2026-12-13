import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CHAPTERS } from './storyData.js';

const FilmicVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    vignetteDarkness: { value: 0.36 },
    vignetteOffset: { value: 1.05 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float vignetteDarkness;
    uniform float vignetteOffset;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 uv = (vUv - vec2(0.5)) * vec2(vignetteOffset);
      float vig = clamp(1.0 - dot(uv, uv) * vignetteDarkness, 0.0, 1.0);
      vec3 graded = texel.rgb * mix(0.84, 1.0, vig);
      gl_FragColor = vec4(graded, texel.a);
    }
  `
};

// Calm matte light-oak wood planks (no harsh orange glossy reflection streaks!)
function makeMatteWoodFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b7355';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const shade = (row * 11) % 16;
    ctx.fillStyle = `rgb(${128 + shade}, ${106 + shade}, ${78 + shade})`;
    ctx.fillRect(0, row * plankH + 1, 512, plankH - 2);

    ctx.strokeStyle = 'rgba(42, 30, 18, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, row * plankH);
    ctx.lineTo(512, row * plankH);
    const joinX = (row * 173 + 90) % 512;
    ctx.moveTo(joinX, row * plankH);
    ctx.lineTo(joinX, (row + 1) * plankH);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(60, 42, 24, 0.14)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 6; g++) {
      const gy = row * plankH + 8 + g * 9;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(512, gy + ((row + g) % 3) - 1);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 3.2);
  return tex;
}

// Photo 2 geometric dark/charcoal/silver patchwork floor rug
function makeGeometricRugTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, 512, 512);

  const polys = [
    ['#111318', [0, 0, 210, 0, 145, 220, 0, 180]],
    ['#2b2f38', [210, 0, 512, 0, 390, 195, 145, 220]],
    ['#686f7c', [390, 195, 512, 0, 512, 340, 330, 310]],
    ['#15181e', [0, 180, 145, 220, 220, 410, 0, 512]],
    ['#363b46', [145, 220, 390, 195, 330, 310, 220, 410]],
    ['#20232a', [220, 410, 330, 310, 512, 340, 512, 512, 0, 512]]
  ];
  polys.forEach(([col, pts]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Crisp painted tapered bamboo frond cluster texture (replaces blocky stick leaves!)
function makeBambooFrondTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // Slender twig
  ctx.strokeStyle = '#2d4a22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 248);
  ctx.quadraticCurveTo(132, 140, 124, 34);
  ctx.stroke();

  const leaves = [
    [128, 195, -0.75, 68, 13, '#2e5c24'],
    [129, 185, 0.72, 64, 12, '#3a6e2d'],
    [128, 142, -0.62, 74, 14, '#285220'],
    [129, 135, 0.60, 72, 13, '#3b732d'],
    [126, 92, -0.52, 66, 12, '#346627'],
    [126, 86, 0.50, 66, 12, '#417d32'],
    [124, 48, -0.25, 58, 11, '#3b732d'],
    [124, 46, 0.28, 56, 11, '#2e5c24']
  ];
  leaves.forEach(([lx, ly, ang, len, wid, col]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-wid, -len * 0.45, 0, -len);
    ctx.quadraticCurveTo(wid, -len * 0.45, 0, 0);
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Trailing hanging ivy curtain texture for SW floating shelves
function makeIvyVineTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);

  [64, 128, 192].forEach((sx, si) => {
    ctx.strokeStyle = '#1f3b1a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, 10);
    ctx.bezierCurveTo(sx - 12, 160, sx + 14, 320, sx + (si - 1) * 8, 495);
    ctx.stroke();

    for (let y = 28; y < 485; y += 34) {
      const side = ((y / 34 + si) % 2 === 0) ? 1 : -1;
      ctx.save();
      ctx.translate(sx + Math.sin(y * 0.03) * 6, y);
      ctx.rotate(side * 0.45);
      ctx.fillStyle = (y % 68 === 28) ? '#2b5823' : '#3a6f2e';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(16, -6, 14, 12, 0, 18);
      ctx.bezierCurveTo(-14, 12, -16, -6, 0, -14);
      ctx.fill();
      ctx.restore();
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGoldSilhouetteFallback() {
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 420;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(120, 210, 14, 120, 210, 230);
  g.addColorStop(0, '#fde047');
  g.addColorStop(1, '#090b10');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 240, 420);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGoldLightningFallback() {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 270;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(250, 130, 10, 240, 135, 260);
  g.addColorStop(0, '#f59e0b');
  g.addColorStop(1, '#090b10');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 480, 270);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCyanAuraFallback() {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 270;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(230, 135, 16, 230, 135, 250);
  g.addColorStop(0, '#38bdf8');
  g.addColorStop(1, '#040914');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 480, 270);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLockscreenTexture(isPhone) {
  const c = document.createElement('canvas');
  c.width = isPhone ? 128 : 256;
  c.height = isPhone ? 256 : 170;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, '#1e3a8a');
  g.addColorStop(0.55, '#0ea5e9');
  g.addColorStop(1, '#10b981');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `700 ${isPhone ? 26 : 38}px system-ui, sans-serif`;
  ctx.fillText('5:00', c.width / 2, c.height * 0.34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLaptopScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, 512, 320);

  // Dark IDE top titlebar
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 24);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('engineering-notes | main.py', 14, 16);

  // Left file sidebar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 24, 98, 272);
  ctx.fillStyle = '#334155';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(12, 38 + i * 22, 54 + (i % 3) * 10, 6);
  }

  // Syntax-highlighted code lines
  const codeCols = ['#38bdf8', '#c084fc', '#fbbf24', '#34d399', '#94a3b8'];
  for (let i = 0; i < 12; i++) {
    const y = 42 + i * 20;
    const indent = (i % 4 === 1 || i % 4 === 2) ? 132 : 114;
    ctx.fillStyle = codeCols[i % codeCols.length];
    ctx.fillRect(indent, y, 52 + (i % 3) * 18, 6);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(indent + 74, y, 68 + (i % 4) * 12, 6);
  }

  // Right engineering waveform / CAD card
  ctx.fillStyle = '#11192c';
  ctx.fillRect(342, 38, 154, 150);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = 0; x <= 130; x += 5) {
    const px = 354 + x;
    const py = 112 + Math.sin(x * 0.08) * 28 * Math.cos(x * 0.025);
    if (x === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Bottom dark taskbar with cyan/amber accents
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 296, 512, 24);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(216, 303, 14, 10);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(240, 303, 14, 10);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(264, 303, 14, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDreamNeonTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 192);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#2563eb';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#3b82f6';
  ctx.font = 'italic 400 112px Georgia, serif';
  ctx.fillText('Dream', 256, 96);
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#bfdbfe';
  ctx.fillText('Dream', 256, 96);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGratefulTriptychTexture(scriptWord, subLine) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 440;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#11141b';
  ctx.fillRect(0, 0, 320, 440);
  ctx.fillStyle = '#d4d6dc';
  ctx.fillRect(14, 14, 292, 412);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#14161d';
  ctx.font = 'italic 400 52px Georgia, serif';
  ctx.fillText(scriptWord, 160, 182);

  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#272a34';
  ctx.fillText(subLine, 160, 226);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBlackFrameFallback() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8c4bc';
  ctx.fillRect(0, 0, 128, 160);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWayfarerPoints(halfW, halfH, sideSign) {
  // Asymmetric Wayfarer contour in normalized coords (u > 0 = outer temple, u < 0 = inner nose)
  const ctrl = [
    [-0.86, 0.72],
    [-0.10, 0.88],
    [0.88, 0.94],
    [1.04, 0.62],
    [0.92, -0.35],
    [0.64, -0.84],
    [-0.08, -0.92],
    [-0.76, -0.68],
    [-0.94, 0.08]
  ].map(([u, v]) => new THREE.Vector3(u * halfW * sideSign, v * halfH, 0));

  const curve = new THREE.CatmullRomCurve3(ctrl, true, 'centripetal', 0.4);
  return curve.getPoints(44).map((p) => new THREE.Vector2(p.x, p.y));
}

function buildBlackTintedGoggles() {
  // Sculpted Wayfarer shades aligned to mc_luginn_shades.glb at 1.85m height
  // Measured nose bridge: (0.065, 1.717, 0.063), subtle head yaw ~+0.05 rad
  const shadesGroup = new THREE.Group();
  shadesGroup.name = 'ProfessorBlackTintedGoggles';
  shadesGroup.position.set(0.065, 1.717, 0.062);
  shadesGroup.rotation.set(-0.03, 0.05, -0.012);

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0c10,
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.20
  });

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d1118,
    roughness: 0.11,
    metalness: 0.12,
    clearcoat: 0.80,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.50,
    opacity: 0.92,
    transparent: true,
    depthWrite: true
  });

  const nosePadMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    roughness: 0.72,
    metalness: 0.05
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.92,
    roughness: 0.22
  });

  [-1, 1].forEach((side) => {
    const lensGroup = new THREE.Group();
    lensGroup.position.set(side * 0.030, 0, -0.004);
    lensGroup.rotation.y = side * -0.16;

    const outerPts = createWayfarerPoints(0.026, 0.020, side);
    if (THREE.ShapeUtils.isClockWise(outerPts)) outerPts.reverse();
    const frameShape = new THREE.Shape(outerPts);

    const innerPts = createWayfarerPoints(0.0225, 0.0165, side);
    if (!THREE.ShapeUtils.isClockWise(innerPts)) innerPts.reverse();
    frameShape.holes.push(new THREE.Path(innerPts));

    const rimGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.0038,
      bevelEnabled: true,
      bevelThickness: 0.0010,
      bevelSize: 0.0008,
      bevelSegments: 3,
      curveSegments: 24
    });
    rimGeo.translate(0, 0, -0.0019);
    const rimMesh = new THREE.Mesh(rimGeo, frameMat);
    rimMesh.castShadow = true;
    lensGroup.add(rimMesh);

    const lensOutlinePts = createWayfarerPoints(0.0228, 0.0168, side);
    if (THREE.ShapeUtils.isClockWise(lensOutlinePts)) lensOutlinePts.reverse();
    const lensGeo = new THREE.ExtrudeGeometry(new THREE.Shape(lensOutlinePts), {
      depth: 0.0014,
      bevelEnabled: false,
      curveSegments: 24
    });
    lensGeo.translate(0, 0, -0.0007);
    const lPos = lensGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const x = lPos.getX(i);
      const y = lPos.getY(i);
      const z = lPos.getZ(i);
      const bulge = 0.0024 * Math.max(0, 1 - (x / 0.026) ** 2 - (y / 0.020) ** 2);
      lPos.setZ(i, z + bulge);
    }
    lPos.needsUpdate = true;
    lensGeo.computeVertexNormals();
    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    lensGroup.add(lensMesh);

    // Subtle brushed-silver horizontal brow rivet at upper outer corner
    const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.0042, 0.0014, 0.0014), metalMat);
    rivet.position.set(side * 0.0242, 0.0148, 0.0028);
    lensGroup.add(rivet);

    shadesGroup.add(lensGroup);

    // Nose pad tucked behind inner rim
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.0068, 0.0032), nosePadMat);
    pad.position.set(side * 0.0095, -0.0015, -0.0072);
    pad.rotation.y = side * -0.35;
    shadesGroup.add(pad);

    // Curved tapered temple arm hugging the cheekbone & hooking over the ear
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.056, 0.011, -0.010),
      new THREE.Vector3(side * 0.068, 0.010, -0.048),
      new THREE.Vector3(side * 0.072, 0.008, -0.084),
      new THREE.Vector3(side * 0.070, -0.015, -0.106)
    ]);
    const armGeo = new THREE.TubeGeometry(armCurve, 24, 0.0023, 8, false);
    const armMesh = new THREE.Mesh(armGeo, frameMat);
    armMesh.castShadow = true;
    shadesGroup.add(armMesh);

    // Micro gunmetal hinge pin at brow-to-temple corner
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.0052, 8), metalMat);
    hinge.position.set(side * 0.055, 0.011, -0.009);
    shadesGroup.add(hinge);
  });

  // Curved keyhole nose bridge connecting inner rims seamlessly
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.012, 0.0075, -0.0022),
    new THREE.Vector3(-0.006, 0.0102, -0.0005),
    new THREE.Vector3(0.0, 0.0110, 0.0002),
    new THREE.Vector3(0.006, 0.0102, -0.0005),
    new THREE.Vector3(0.012, 0.0075, -0.0022)
  ]);
  const bridgeGeo = new THREE.TubeGeometry(bridgeCurve, 16, 0.0024, 8, false);
  const bridgeMesh = new THREE.Mesh(bridgeGeo, frameMat);
  bridgeMesh.scale.set(1, 0.92, 0.85);
  shadesGroup.add(bridgeMesh);

  return shadesGroup;
}

function buildHingedBedroomDoor() {
  const pivot = new THREE.Group();
  pivot.position.set(1.85, 0, 2.65);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xbac0ca, roughness: 0.72, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xa2a9b4, roughness: 0.78 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.85, roughness: 0.25 });

  // Door leaf spanning hinge x=0 to latch x=-0.90 (fills gap x in [0.95, 1.85])
  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.12, 0.044), whiteMat);
  slab.position.set(-0.45, 1.06, 0);
  slab.castShadow = true;
  slab.receiveShadow = true;
  pivot.add(slab);

  [
    [-0.64, 1.54, 0.30, 0.72],
    [-0.26, 1.54, 0.30, 0.72],
    [-0.64, 0.62, 0.30, 0.66],
    [-0.26, 0.62, 0.30, 0.66]
  ].forEach(([px, py, pw, ph]) => {
    const pan = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.008), trimMat);
    pan.position.set(px, py, -0.023);
    pivot.add(pan);
  });

  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.055), handleMat);
  lever.position.set(-0.80, 1.02, -0.032);
  pivot.add(lever);

  return pivot;
}

function makeBlueprintPrintTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 96);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, 112, 80);
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(44, 48, 22, 0, Math.PI * 2);
  ctx.moveTo(22, 48);
  ctx.lineTo(108, 48);
  ctx.moveTo(44, 24);
  ctx.lineTo(44, 72);
  ctx.stroke();
  ctx.strokeRect(72, 28, 34, 40);
  ctx.fillStyle = '#334155';
  ctx.fillRect(78, 74, 34, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDesktopPrinter() {
  const root = new THREE.Group();
  root.name = 'DesktopEcoTankPrinter';

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.48, metalness: 0.14 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.42, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b4250, roughness: 0.36, metalness: 0.45 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.88, metalness: 0.04 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 0.8,
    opacity: 0.42,
    transparent: true
  });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.85, metalness: 0.0 });

  // Four rubber feet grounded at y = 0
  [
    [-0.145, 0.003, -0.105],
    [0.145, 0.003, -0.105],
    [-0.145, 0.003, 0.105],
    [0.145, 0.003, 0.105]
  ].forEach(([fx, fy, fz]) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.006, 0.026), rubberMat);
    foot.position.set(fx, fy, fz);
    root.add(foot);
  });

  // Main printer chassis
  const baseBody = new THREE.Mesh(new RoundedBoxGeometry(0.35, 0.132, 0.265, 4, 0.012), bodyMat);
  baseBody.position.set(0, 0.072, 0);
  root.add(baseBody);

  // Dark output recess bay in front
  const outputBay = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.046, 0.045), rubberMat);
  outputBay.position.set(-0.02, 0.054, 0.114);
  root.add(outputBay);

  // Extended output paper tray + freshly printed CAD sheet
  const outputTray = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.006, 0.105, 2, 0.002), trimMat);
  outputTray.position.set(-0.02, 0.028, 0.175);
  outputTray.rotation.x = 0.05;
  root.add(outputTray);

  const printedSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.185, 0.125),
    new THREE.MeshStandardMaterial({ map: makeBlueprintPrintTexture(), roughness: 0.82 })
  );
  printedSheet.position.set(-0.02, 0.034, 0.174);
  printedSheet.rotation.x = -Math.PI / 2 + 0.04;
  root.add(printedSheet);

  // Flatbed scanner lid + silver seam trim
  const scannerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.346, 0.004, 0.262), trimMat);
  scannerTrim.position.set(0, 0.140, 0);
  root.add(scannerTrim);

  const scannerLid = new THREE.Mesh(new RoundedBoxGeometry(0.344, 0.020, 0.260, 3, 0.005), lidMat);
  scannerLid.position.set(0, 0.151, 0);
  root.add(scannerLid);

  // Integrated 4-color EcoTank ink block on front-right
  const tankHousing = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.094, 0.048, 3, 0.006), bodyMat);
  tankHousing.position.set(0.132, 0.056, 0.122);
  root.add(tankHousing);

  const inkColors = [0x111827, 0x06b6d4, 0xec4899, 0xfacc15];
  inkColors.forEach((hex, idx) => {
    const colX = 0.105 + idx * 0.018;
    const fillFrac = [0.78, 0.65, 0.72, 0.58][idx];
    const barH = 0.054 * fillFrac;
    const inkBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.011, barH, 0.006),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.25, metalness: 0.1 })
    );
    inkBar.position.set(colX, 0.030 + barH * 0.5, 0.144);
    root.add(inkBar);
  });

  const tankGlass = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.060, 0.003), glassMat);
  tankGlass.position.set(0.132, 0.056, 0.147);
  root.add(tankGlass);

  // Front-left angled control panel with status micro-LEDs
  const ctrlPanel = new THREE.Mesh(new RoundedBoxGeometry(0.115, 0.026, 0.022, 2, 0.003), trimMat);
  ctrlPanel.position.set(-0.082, 0.120, 0.129);
  ctrlPanel.rotation.x = -0.45;
  root.add(ctrlPanel);

  const powerLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.0024, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.0 })
  );
  powerLed.position.set(-0.124, 0.124, 0.138);
  root.add(powerLed);

  const wifiLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.0020, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.8 })
  );
  wifiLed.position.set(-0.110, 0.124, 0.138);
  root.add(wifiLed);

  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.007, 0.004), rubberMat);
    btn.position.set(-0.085 + b * 0.018, 0.122, 0.139);
    btn.rotation.x = -0.45;
    root.add(btn);
  }

  // Rear angled vertical paper feed tray + A4 sheet stack
  const feedSupport = new THREE.Mesh(new RoundedBoxGeometry(0.228, 0.115, 0.012, 2, 0.003), lidMat);
  feedSupport.position.set(-0.01, 0.175, -0.105);
  feedSupport.rotation.x = -0.32;
  root.add(feedSupport);

  const paperStack = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.108, 0.013), paperMat);
  paperStack.position.set(-0.01, 0.184, -0.095);
  paperStack.rotation.x = -0.32;
  root.add(paperStack);

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return root;
}

function buildPS4Controller(bodyHex, accentHex, lightBarHex) {
  const root = new THREE.Group();
  root.name = 'PS4DualShockController';
  const body = new THREE.Group();
  root.add(body);

  const shellMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.56, metalness: 0.08 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.78, metalness: 0.04 });
  const touchMat = new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.50, metalness: 0.10 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: lightBarHex,
    emissive: lightBarHex,
    emissiveIntensity: 2.2,
    roughness: 0.25
  });

  // Central chassis
  const centerBridge = new THREE.Mesh(new RoundedBoxGeometry(0.096, 0.025, 0.068, 3, 0.008), shellMat);
  centerBridge.position.set(0, 0.020, -0.004);
  body.add(centerBridge);

  // Sculpted dual grip horns, side pads, triggers & thumbsticks

  [-1, 1].forEach((side) => {
    const island = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.030, 0.024, 18), shellMat);
    island.position.set(side * 0.045, 0.020, -0.002);
    body.add(island);

    const horn = new THREE.Mesh(new THREE.CapsuleGeometry(0.0155, 0.048, 8, 16), shellMat);
    horn.position.set(side * 0.056, 0.0155, 0.024);
    horn.rotation.order = 'YXZ';
    horn.rotation.y = side * -0.34;
    horn.rotation.x = Math.PI / 2 - 0.16;
    body.add(horn);

    // Underside dark grip inlay
    const underGrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.042, 6, 12), darkMat);
    underGrip.position.set(side * 0.056, 0.0125, 0.025);
    underGrip.rotation.order = 'YXZ';
    underGrip.rotation.y = side * -0.34;
    underGrip.rotation.x = Math.PI / 2 - 0.16;
    body.add(underGrip);

    // Shoulder bumper L1 / R1 + trigger L2 / R2
    const bumper = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.008, 0.014, 2, 0.003), darkMat);
    bumper.position.set(side * 0.046, 0.028, -0.033);
    bumper.rotation.y = side * 0.12;
    body.add(bumper);

    const trigger = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.012, 0.015, 2, 0.004), rubberMat);
    trigger.position.set(side * 0.046, 0.018, -0.039);
    trigger.rotation.x = 0.25;
    body.add(trigger);

    // Concave analog thumbstick
    const stickStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.006, 0.009, 12), rubberMat);
    stickStem.position.set(side * 0.023, 0.034, 0.016);
    body.add(stickStem);

    const stickCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0095, 0.0045, 16), rubberMat);
    stickCap.position.set(side * 0.023, 0.0395, 0.016);
    body.add(stickCap);
  });

  // Angled top Touchpad + glowing front Light Bar
  const touchpad = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.006, 0.030, 2, 0.002), touchMat);
  touchpad.position.set(0, 0.0325, -0.014);
  body.add(touchpad);

  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.005, 0.004), lightMat);
  lightBar.position.set(0, 0.027, -0.0365);
  lightBar.rotation.x = -0.35;
  body.add(lightBar);

  // Share & Options pills + center PS Home button
  [-0.030, 0.030].forEach((ox) => {
    const micro = new THREE.Mesh(new THREE.CapsuleGeometry(0.002, 0.004, 4, 8), darkMat);
    micro.position.set(ox, 0.033, -0.018);
    micro.rotation.x = Math.PI / 2;
    body.add(micro);
  });

  const psBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.003, 12), darkMat);
  psBtn.position.set(0, 0.033, 0.014);
  body.add(psBtn);

  // Left 4-way segmented D-pad
  const dpadOffsets = [
    [0, -0.0085],
    [0, 0.0085],
    [-0.0085, 0],
    [0.0085, 0]
  ];
  dpadOffsets.forEach(([dx, dz]) => {
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.0072, 0.0035, 0.0072, 2, 0.001), darkMat);
    pad.position.set(-0.046 + dx, 0.033, -0.003 + dz);
    body.add(pad);
  });

  // Right 4 PlayStation face buttons with subtle colored tops
  const faceButtons = [
    [0, -0.010, 0x34d399], // Triangle green
    [0.010, 0, 0xf87171],  // Circle red
    [0, 0.010, 0x60a5fa],  // Cross blue
    [-0.010, 0, 0xf472b6]  // Square pink
  ];
  faceButtons.forEach(([bx, bz, col]) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0044, 0.0035, 12), darkMat);
    btn.position.set(0.046 + bx, 0.033, -0.003 + bz);
    body.add(btn);

    const pip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0021, 0.0021, 0.0008, 10),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.35 })
    );
    pip.position.set(0.046 + bx, 0.035, -0.003 + bz);
    body.add(pip);
  });

  // Ensure exact flush rest at local y = 0
  const bBox = new THREE.Box3().setFromObject(body);
  body.position.y -= bBox.min.y;

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return root;
}

function buildCameraDrone() {
  const root = new THREE.Group();
  root.name = 'CameraQuadcopterDrone';
  const drone = new THREE.Group();
  root.add(drone);

  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x7c8594, roughness: 0.38, metalness: 0.25 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.56, metalness: 0.16 });
  const motorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.26, metalness: 0.82 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.42, metalness: 0.22 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.20 });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x09111e,
    roughness: 0.06,
    metalness: 0.20,
    clearcoat: 1.0
  });

  // Streamlined fuselage canopy & lower belly
  const upperHull = new THREE.Mesh(new RoundedBoxGeometry(0.066, 0.026, 0.148, 3, 0.009), canopyMat);
  upperHull.position.set(0, 0.036, 0);
  drone.add(upperHull);

  const lowerHull = new THREE.Mesh(new RoundedBoxGeometry(0.060, 0.016, 0.134, 3, 0.005), bellyMat);
  lowerHull.position.set(0, 0.019, -0.004);
  drone.add(lowerHull);

  // Rear battery cartridge + green status micro-LEDs
  const battery = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.018, 0.048, 2, 0.004), canopyMat);
  battery.position.set(0, 0.044, -0.046);
  drone.add(battery);

  for (let i = 0; i < 4; i++) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.0025, 0.0012, 0.0025),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x4ade80, emissiveIntensity: 1.8 })
    );
    led.position.set(-0.009 + i * 0.006, 0.0535, -0.046);
    drone.add(led);
  }

  // Forward obstacle eyes + 3-axis camera gimbal under nose
  [-0.014, 0.014].forEach((sx) => {
    const sensor = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.004, 12), lensGlassMat);
    sensor.rotation.x = Math.PI / 2;
    sensor.position.set(sx, 0.036, 0.074);
    drone.add(sensor);
  });

  const gimbalArm = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.018, 0.014, 2, 0.003), motorMat);
  gimbalArm.position.set(0, 0.019, 0.062);
  drone.add(gimbalArm);

  const camHousing = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.019, 0.022, 2, 0.004), bellyMat);
  camHousing.position.set(0, 0.018, 0.072);
  drone.add(camHousing);

  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0078, 0.007, 16), lensGlassMat);
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 0.018, 0.084);
  drone.add(camLens);

  // 4 unfolded diagonal arms, brushless motors & dual-blade propellers
  const arms = [
    { start: [-0.028, 0.036, 0.042], end: [-0.105, 0.041, 0.105], isFront: true, rotY: 0.42 },
    { start: [0.028, 0.036, 0.042], end: [0.105, 0.041, 0.105], isFront: true, rotY: -0.42 },
    { start: [-0.026, 0.026, -0.044], end: [-0.102, 0.032, -0.104], isFront: false, rotY: 0.95 },
    { start: [0.026, 0.026, -0.044], end: [0.102, 0.032, -0.104], isFront: false, rotY: -0.95 }
  ];

  const droneProps = [];

  arms.forEach(({ start, end, isFront, rotY }) => {
    const p1 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);

    const armBar = new THREE.Mesh(new RoundedBoxGeometry(0.011, 0.0085, len, 2, 0.002), canopyMat);
    armBar.position.copy(mid);
    armBar.lookAt(p2);
    drone.add(armBar);

    if (isFront) {
      // Front landing leg extending down flush with belly skid bottom (y = 0)
      const leg = new THREE.Mesh(new RoundedBoxGeometry(0.009, 0.042, 0.012, 2, 0.002), bellyMat);
      leg.position.set(end[0], 0.021, end[2]);
      drone.add(leg);
    } else {
      // Tiny rear skid foot under belly so frame rests level
      const rearFoot = new THREE.Mesh(new RoundedBoxGeometry(0.008, 0.012, 0.020, 2, 0.002), bellyMat);
      rearFoot.position.set(Math.sign(end[0]) * 0.022, 0.006, -0.042);
      drone.add(rearFoot);
    }

    // Brushless motor bell & silver shaft cap
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.013, 18), motorMat);
    motor.position.set(end[0], end[1] + 0.007, end[2]);
    drone.add(motor);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.005, 12), tipMat);
    cap.position.set(end[0], end[1] + 0.015, end[2]);
    drone.add(cap);

    // Front-red / Rear-green micro nav LED beneath each motor
    const navHex = isFront ? 0xef4444 : 0x22c55e;
    const navLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.0026, 8, 8),
      new THREE.MeshStandardMaterial({ color: navHex, emissive: navHex, emissiveIntensity: 1.9 })
    );
    navLed.position.set(end[0], end[1] - 0.004, end[2]);
    drone.add(navLed);

    // Dual propeller blades with silver-white safety tips
    const propGroup = new THREE.Group();
    propGroup.position.set(end[0], end[1] + 0.0155, end[2]);
    propGroup.rotation.y = rotY;
    [-1, 1].forEach((bSide) => {
      const blade = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.0016, 0.064, 2, 0.0006), carbonMat);
      blade.position.set(0, 0, bSide * 0.032);
      blade.rotation.z = bSide * 0.08;
      propGroup.add(blade);

      const bladeTip = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0017, 0.009), tipMat);
      bladeTip.position.set(0, 0, bSide * 0.060);
      bladeTip.rotation.z = bSide * 0.08;
      propGroup.add(bladeTip);
    });
    drone.add(propGroup);
    droneProps.push(propGroup);
  });

  // Ground flush on landing feet at local y = 0
  const dBox = new THREE.Box3().setFromObject(drone);
  drone.position.y -= dBox.min.y;
  root.userData.props = droneProps;

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return root;
}

// Sculpted wide curved blades for electric stand fan & PC rotors
function buildFanBladeRotor(radius, bladesCount, colorHex, opacity = 0.88, wideStandBlades = false) {
  const rotor = new THREE.Group();
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.4, metalness: 0.35 });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.32,
    metalness: 0.12,
    transparent: opacity < 1,
    opacity,
    side: THREE.DoubleSide
  });

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, 0.018, 16), hubMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const bladeShape = new THREE.Shape();
  if (wideStandBlades) {
    bladeShape.moveTo(0, 0);
    bladeShape.bezierCurveTo(-radius * 0.34, radius * 0.32, -radius * 0.42, radius * 0.78, 0, radius * 0.94);
    bladeShape.bezierCurveTo(radius * 0.42, radius * 0.78, radius * 0.34, radius * 0.32, 0, 0);
  } else {
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(-radius * 0.22, radius * 0.48, 0, radius * 0.92);
    bladeShape.quadraticCurveTo(radius * 0.22, radius * 0.48, 0, 0);
  }
  const bladeGeo = new THREE.ShapeGeometry(bladeShape);

  for (let i = 0; i < bladesCount; i++) {
    const a = (i / bladesCount) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.rotation.z = a;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.y = 0.34;
    arm.add(blade);
    rotor.add(arm);
  }
  return rotor;
}

function addLushBambooLeaves(parent, x, z, frondMat) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const geo = new THREE.PlaneGeometry(0.42, 0.42);
  geo.translate(0, 0.20, 0);
  const heights = [0.84, 0.96, 1.08, 1.20, 1.32, 1.44, 1.54, 1.62, 1.70, 1.78];
  heights.forEach((h, i) => {
    const yaw = (i / heights.length) * Math.PI * 2 + 0.28;
    const r = 0.025 + (i % 3) * 0.008;
    const card = new THREE.Mesh(geo, frondMat);
    card.position.set(Math.cos(yaw) * r, h, Math.sin(yaw) * r);
    card.rotation.order = 'YXZ';
    card.rotation.y = -yaw + Math.PI * 0.5;
    card.rotation.x = 0.44 + (i % 3) * 0.11;
    g.add(card);
  });
  parent.add(g);
}

function applyWarmTanToAvatarTexture(tex) {
  const img = tex?.image;
  if (!img || !img.width || !img.height) return tex;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;
  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const wSkin =
      smoothstep(18, 36, r - g) *
      smoothstep(32, 62, r - b) *
      smoothstep(5, 22, g - b) *
      smoothstep(75, 115, r) *
      (1 - smoothstep(235, 250, r));
    if (wSkin > 0.001) {
      d[i] = Math.round(r * (1 - 0.16 * wSkin));
      d[i + 1] = Math.round(g * (1 - 0.23 * wSkin));
      d[i + 2] = Math.round(b * (1 - 0.30 * wSkin));
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const tanTex = new THREE.CanvasTexture(c);
  tanTex.flipY = tex.flipY;
  tanTex.colorSpace = tex.colorSpace || THREE.SRGBColorSpace;
  tanTex.wrapS = tex.wrapS;
  tanTex.wrapT = tex.wrapT;
  tanTex.anisotropy = 4;
  tanTex.needsUpdate = true;
  return tanTex;
}

function fitToHeight(root, targetHeight, { centerXZ = true, rotY = 0, castShadow = true } = {}) {
  root.rotation.set(0, rotY, 0);
  root.scale.setScalar(1);
  root.position.set(0, 0, 0);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const scale = targetHeight / Math.max(0.01, size.y);
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);

  const b2 = new THREE.Box3().setFromObject(root);
  const c2 = new THREE.Vector3();
  b2.getCenter(c2);
  if (centerXZ) {
    root.position.x -= c2.x;
    root.position.z -= c2.z;
  }
  root.position.y -= b2.min.y;
  root.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = castShadow;
      c.receiveShadow = true;
    }
  });
  return { height: targetHeight, box: new THREE.Box3().setFromObject(root) };
}

function enableShadows(root) {
  root.traverse((c) => {
    if (c.isMesh) {
      const isTransparent = c.material && c.material.transparent;
      c.castShadow = !isTransparent;
      c.receiveShadow = true;
    }
  });
}

export class StoryWorld {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070a12);
    this.scene.fog = new THREE.FogExp2(0x070a12, 0.018);

    this.camera = new THREE.PerspectiveCamera(
      this._getResponsiveFov(window.innerWidth, window.innerHeight),
      window.innerWidth / window.innerHeight,
      0.08,
      120
    );
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.90;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this._initPostProcessing();

    this.raycaster = new THREE.Raycaster();
    this.interactables = [];
    this.diegeticGlints = new Map();
    this.completedChapters = new Set();
    this.activeChapterId = 'past';
    this.balconyUnlocked = false;
    this.endingActive = false;

    this.rainDrops = [];
    this.candleFlames = [];
    this.cakeSparks = [];
    this.skyLanterns = [];
    this.fireworkRockets = [];
    this.fireworkBursts = [];
    this.fireworksActive = false;
    this.fireworkElapsed = 0;
    this.fireworkNextSpawn = 0;
    this.fireworkGrandDuration = 18;
    this._fireworkCallbacks = { onLaunch: null, onBurst: null };
    this._sparkSpriteTex = null;
    this.telescopeGroup = null;
    this.pcFanRotors = [];
    this.standFanRotor = null;
    this.droneProp = null;
    this.droneBaseY = 0.754;
    this.droneHoverTarget = 0;
    this.droneHoverProgress = 0;
    this.dustMotes = null;
    this.doorProgress = 0;

    // Storyteller rig state
    this.storytellerGroup = null;
    this.storytellerBody = null;
    this.storytellerSpot = null;
    this.storytellerBasePos = new THREE.Vector3(-0.25, 0, 0.15);
    this.storytellerTargetPos = new THREE.Vector3(-0.25, 0, 0.15);
    this.storytellerBaseYaw = 0.70;
    this.storytellerCurrentYaw = 0.70;
    this.storytellerNodTime = -999;

    this._texLoader = new THREE.TextureLoader();

    this._initEnvironment();
    this._buildRealRoomAndTerrace();
    this._buildStorytellerHost();
    this._buildAtmosphereParticles();

    window.addEventListener('resize', () => this._onResize());
  }

  _initPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // High threshold (1.18) prevents white desks, speakers, walls & frames from ever blooming
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.24,
      0.42,
      1.18
    );
    this.composer.addPass(bloom);
    this.bloomPass = bloom;

    this.vignettePass = new ShaderPass(FilmicVignetteShader);
    this.composer.addPass(this.vignettePass);
    this.composer.addPass(new OutputPass());
  }

  _getResponsiveFov(w, h) {
    const aspect = w / Math.max(1, h);
    return aspect < 0.85 ? 72 : 58;
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.fov = this._getResponsiveFov(w, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    if (this.bloomPass) this.bloomPass.setSize(w, h);
  }

  _initEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.defaultEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.defaultEnvTex;
    this.scene.environmentIntensity = 0.18;
    pmrem.dispose();

    // Moody gaming ambience matching Photo 1 & 2 (never washed out!)
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x111520, 0.18);
    this.scene.add(this.hemiLight);

    this.keyDir = new THREE.DirectionalLight(0xffe6cc, 0.36);
    this.keyDir.position.set(1.8, 4.8, 1.8);
    this.keyDir.castShadow = true;
    this.keyDir.shadow.mapSize.set(2048, 2048);
    this.keyDir.shadow.bias = -0.0005;
    this.keyDir.shadow.camera.near = 0.4;
    this.keyDir.shadow.camera.far = 18;
    this.keyDir.shadow.camera.left = -5.5;
    this.keyDir.shadow.camera.right = 5.5;
    this.keyDir.shadow.camera.top = 5.5;
    this.keyDir.shadow.camera.bottom = -5.5;
    this.scene.add(this.keyDir);

    // Calibrated physical decay=2 accent pools for rich localized color
    const ceilingBluePool = new THREE.PointLight(0x3b82f6, 1.4, 8.5, 2.0);
    ceilingBluePool.position.set(-0.10, 2.85, 0.05);
    this.scene.add(ceilingBluePool);

    // Iconic CYAN + SUNSET-ORANGE dual wash behind Loft-Bed Study Desk (Photo 1 & 2!)
    const cyanWash = new THREE.PointLight(0x06b6d4, 2.4, 4.2, 2.0);
    cyanWash.position.set(-2.05, 1.32, -0.58);
    this.scene.add(cyanWash);

    const orangeBarGlow = new THREE.PointLight(0xf97316, 2.5, 4.0, 2.0);
    orangeBarGlow.position.set(-2.18, 1.32, 0.42);
    this.scene.add(orangeBarGlow);

    // NW Bamboo warm amber uplight + Dream blue neon glow
    const bambooWarm = new THREE.PointLight(0xfb923c, 0.55, 2.6, 1.8);
    bambooWarm.position.set(-1.92, 0.92, -1.85);
    this.scene.add(bambooWarm);

    const dreamNeonGlow = new THREE.PointLight(0x3b82f6, 0.95, 2.6, 2.0);
    dreamNeonGlow.position.set(-2.35, 1.72, -1.42);
    this.scene.add(dreamNeonGlow);

    // North Gaming Desk warm golden-amber rear wash + NE Bamboo warm uplight
    const gamingAmberWash = new THREE.PointLight(0xf59e0b, 0.65, 3.2, 1.8);
    gamingAmberWash.position.set(0.18, 1.38, -2.26);
    this.scene.add(gamingAmberWash);

    const neBambooGlow = new THREE.PointLight(0xfde047, 0.45, 2.6, 1.8);
    neBambooGlow.position.set(1.92, 0.90, -1.95);
    this.scene.add(neBambooGlow);

    // Gaming Rig & Interior PC RGB Glow
    this.deskGlowLight = new THREE.PointLight(0xfbbf24, 0.25, 3.0, 2.0);
    this.deskGlowLight.position.set(0.18, 1.45, -1.45);
    this.scene.add(this.deskGlowLight);

    this.pcInternalGlow = new THREE.PointLight(0xfde68a, 0.35, 0.85, 2.0);
    this.pcInternalGlow.position.set(0.84, 1.02, -1.98);
    this.scene.add(this.pcInternalGlow);

    // Back-wall Basketball Hoop & SE Triptych soft warm pools
    const pastPool = new THREE.PointLight(0xffb45c, 1.15, 4.4, 2.0);
    pastPool.position.set(-0.35, 2.25, 1.88);
    this.scene.add(pastPool);

    const sePool = new THREE.PointLight(0xfef3c7, 0.85, 4.2, 2.0);
    sePool.position.set(1.68, 2.15, -0.45);
    this.scene.add(sePool);

    // South Rooftop Terrace Mood & Candle Glow
    this.balconyMoodLight = new THREE.PointLight(0xf6be6b, 2.2, 12, 1.6);
    this.balconyMoodLight.position.set(1.40, 2.7, 5.35);
    this.scene.add(this.balconyMoodLight);

    this.candleGlowLight = new THREE.PointLight(0xffa73b, 1.4, 4.5, 1.8);
    this.candleGlowLight.position.set(1.40, 1.45, 5.35);
    this.scene.add(this.candleGlowLight);

    this.activeSpot = new THREE.SpotLight(0xffe8bd, 1.1, 7.5, Math.PI / 4, 0.65, 2.0);
    this.activeSpot.position.set(-0.25, 2.8, 1.05);
    this.scene.add(this.activeSpot, this.activeSpot.target);

    this.fireworkFlashLight = new THREE.PointLight(0xffd275, 0, 46, 1.3);
    this.fireworkFlashLight.position.set(1.0, 10.5, 17.5);
    this.scene.add(this.fireworkFlashLight);
  }

  _registerTarget(mesh, meta) {
    mesh.userData.storyTarget = meta;
    this.interactables.push(mesh);
  }

  _loadPersonalTex(path, fallbackTex, { emissiveScreen = false } = {}) {
    const mat = emissiveScreen
      ? new THREE.MeshBasicMaterial({ map: fallbackTex })
      : new THREE.MeshStandardMaterial({ map: fallbackTex, roughness: 0.85, color: 0xc8ccd4 });
    this._texLoader.load(
      path,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        mat.map = tex;
        mat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
    return mat;
  }

  _loadPbrMaterial(prefix, repeatX, repeatY, fallbackColor, roughness = 0.72, metalness = 0.04) {
    const mat = new THREE.MeshStandardMaterial({
      color: fallbackColor,
      roughness,
      metalness
    });

    const setupTex = (tex, isColor) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = 4;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    this._texLoader.load(
      `./assets/textures/${prefix}_diff.jpg`,
      (tex) => {
        mat.map = setupTex(tex, true);
        mat.color.setHex(0xffffff);
        mat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
    this._texLoader.load(
      `./assets/textures/${prefix}_nor.jpg`,
      (tex) => {
        mat.normalMap = setupTex(tex, false);
        mat.normalScale.set(0.65, 0.65);
        mat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
    this._texLoader.load(
      `./assets/textures/${prefix}_rough.jpg`,
      (tex) => {
        mat.roughnessMap = setupTex(tex, false);
        mat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
    return mat;
  }

  _buildRealRoomAndTerrace() {
    // Calm matte wood plank floor (zero glossy orange streaks) + darker exterior deck
    const floorMat = new THREE.MeshStandardMaterial({
      map: makeMatteWoodFloorTexture(),
      roughness: 0.86,
      metalness: 0.0
    });
    const deckMat = this._loadPbrMaterial('deck', 3.0, 2.8, 0x2f231b, 0.80, 0.04);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x8b93a0, roughness: 0.90, metalness: 0.02 });

    // Expanded 5.20m x 5.20m Bedroom Floor (X in [-2.70, +2.50], Z in [-2.55, +2.65])
    const roomFloor = new THREE.Mesh(new THREE.BoxGeometry(5.20, 0.14, 5.20), floorMat);
    roomFloor.position.set(-0.10, -0.07, 0.05);
    roomFloor.receiveShadow = true;
    this.scene.add(roomFloor);

    // Photo 2 Geometric Black/Charcoal/Silver Patchwork Rug
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.014, 1.72),
      new THREE.MeshStandardMaterial({ map: makeGeometricRugTexture(), roughness: 0.94 })
    );
    rug.position.set(0.08, 0.007, 0.18);
    rug.receiveShadow = true;
    this.scene.add(rug);

    // Ceiling
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(5.20, 5.20),
      new THREE.MeshStandardMaterial({ color: 0x7b8390, roughness: 0.92 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(-0.10, 3.15, 0.05);
    this.scene.add(ceiling);

    // Perimeter Walls
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.15, 5.20), wallMat);
    westWall.position.set(-2.79, 1.575, 0.05);
    westWall.receiveShadow = true;
    this.scene.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.15, 5.20), wallMat);
    eastWall.position.set(2.59, 1.575, 0.05);
    eastWall.receiveShadow = true;
    this.scene.add(eastWall);

    // North Wall (Zebra Blinds gap at x in [-0.86, +1.22])
    const northLeft = new THREE.Mesh(new THREE.BoxGeometry(1.84, 3.15, 0.18), wallMat);
    northLeft.position.set(-1.78, 1.575, -2.64);
    northLeft.receiveShadow = true;
    const northRight = new THREE.Mesh(new THREE.BoxGeometry(1.28, 3.15, 0.18), wallMat);
    northRight.position.set(1.86, 1.575, -2.64);
    northRight.receiveShadow = true;
    const northSill = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.78, 0.18), wallMat);
    northSill.position.set(0.18, 0.39, -2.64);
    const northHead = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.42, 0.18), wallMat);
    northHead.position.set(0.18, 2.94, -2.64);
    this.scene.add(northLeft, northRight, northSill, northHead);

    // Rainy night backdrop outside North Zebra Window
    const rainBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x050912 })
    );
    rainBackdrop.position.set(0.18, 1.72, -2.86);
    this.scene.add(rainBackdrop);

    const dropGeo = new THREE.BoxGeometry(0.008, 0.22, 0.008);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.36 });
    for (let i = 0; i < 24; i++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      drop.position.set(-0.76 + Math.random() * 1.88, 0.88 + Math.random() * 1.75, -2.74);
      drop.userData.speed = 2.6 + Math.random() * 1.5;
      this.scene.add(drop);
      this.rainDrops.push(drop);
    }

    // South Back Wall (Entry Doorway gap at x in [0.95, 1.85])
    const southLeft = new THREE.Mesh(new THREE.BoxGeometry(3.65, 3.15, 0.18), wallMat);
    southLeft.position.set(-0.875, 1.575, 2.74);
    southLeft.receiveShadow = true;
    const southRight = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.15, 0.18), wallMat);
    southRight.position.set(2.175, 1.575, 2.74);
    southRight.receiveShadow = true;
    const southHeader = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.90, 0.18), wallMat);
    southHeader.position.set(1.40, 2.70, 2.74);
    this.scene.add(southLeft, southRight, southHeader);

    // Hinged White Bedroom Entry Door (opens outward onto South Terrace)
    this.entryDoorPivot = buildHingedBedroomDoor();
    this.scene.add(this.entryDoorPivot);

    // Blender Architectural Shell Anchor
    this.archAnchor = new THREE.Group();
    this.scene.add(this.archAnchor);

    // Spinning Sculpted Curved Blades inside East Wall Electric Stand Fan Cage
    const fanYaw = -1.02;
    this.standFanRotorPivot = new THREE.Group();
    this.standFanRotorPivot.position.set(2.06, 1.12, -0.35);
    this.standFanRotorPivot.rotation.y = fanYaw;
    this.standFanRotor = buildFanBladeRotor(0.182, 3, 0x161922, 0.92, true);
    this.standFanRotor.position.set(0, 0, 0.005);
    this.standFanRotorPivot.add(this.standFanRotor);
    this.scene.add(this.standFanRotorPivot);

    // Lush Organic Alpha-Textured Bamboo Fronds for BOTH NW & NE Vases
    const frondMat = new THREE.MeshStandardMaterial({
      map: makeBambooFrondTexture(),
      alphaTest: 0.35,
      roughness: 0.65,
      side: THREE.DoubleSide
    });
    addLushBambooLeaves(this.scene, -2.14, -2.06, frondMat);
    addLushBambooLeaves(this.scene, 2.14, -2.12, frondMat);

    // Cascading Trailing Ivy Curtains off SW Floating Shelves (positioned clear of action figures)
    const ivyMat = new THREE.MeshStandardMaterial({
      map: makeIvyVineTexture(),
      alphaTest: 0.35,
      roughness: 0.72,
      side: THREE.DoubleSide
    });
    const ivyCard = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.08), ivyMat);
    ivyCard.position.set(-2.40, 1.32, 0.68);
    ivyCard.rotation.y = Math.PI / 2 - 0.12;
    this.scene.add(ivyCard);

    // === REAL ROOM FURNITURE, ANGLED LOOK-ALIKE PC & 1:1 TEXTURES ===
    // 1. North Built-in Gaming Desk (0.22, 0, -2.08)
    this.presentDeskAnchor = new THREE.Group();
    this.presentDeskAnchor.position.set(0.22, 0, -2.08);
    this.scene.add(this.presentDeskAnchor);

    this.presentDeskProps = new THREE.Group();
    this.presentDeskProps.position.set(0.22, 0, -2.08);
    this.scene.add(this.presentDeskProps);

    // Killua & Zenitsu Monitors: ALL BRIGHT & AWAKE FROM START!
    this.portScreenMat = this._loadPersonalTex('./assets/personal/room_tex/tex_killua.jpg?v=2', makeGoldSilhouetteFallback(), { emissiveScreen: true });
    this.portScreenUI = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.55), this.portScreenMat);
    this.portScreenUI.position.set(-0.68 + Math.sin(0.10) * 0.015, 1.12, -0.16 + Math.cos(0.10) * 0.015);
    this.portScreenUI.rotation.y = 0.10;
    this.presentDeskProps.add(this.portScreenUI);

    this.landScreenMat = this._loadPersonalTex('./assets/personal/room_tex/tex_zenitsu.jpg?v=2', makeGoldLightningFallback(), { emissiveScreen: true });
    this.landScreenUI = new THREE.Mesh(new THREE.PlaneGeometry(0.70, 0.39), this.landScreenMat);
    this.landScreenUI.position.set(-0.08, 1.09, -0.185);
    this.presentDeskProps.add(this.landScreenUI);

    // DSLR Camera prop on Gaming Desk (clear of controller dock & speaker)
    this.dslrAnchor = new THREE.Group();
    this.dslrAnchor.position.set(-0.66, 0.755, 0.18);
    this.presentDeskProps.add(this.dslrAnchor);

    // 2. ANGLED LOOK-ALIKE PC SYSTEM UNIT (0.84, 0.75, -1.98, rotY = +1.05 ~+60 deg so glass faces viewer!)
    this.pcGroup = new THREE.Group();
    this.pcGroup.position.set(0.84, 0.75, -1.98);
    this.pcGroup.rotation.y = 1.05;
    this.scene.add(this.pcGroup);

    const moboDetailMat = this._loadPersonalTex('./assets/personal/room_tex/tex_pc_mobo.jpg', makeBlackFrameFallback(), { emissiveScreen: true });
    moboDetailMat.color.setHex(0xb8bcc8);
    const moboDetailPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.25), moboDetailMat);
    moboDetailPlane.position.set(0.058, 0.27, -0.025);
    moboDetailPlane.rotation.y = -Math.PI / 2;
    this.pcGroup.add(moboDetailPlane);

    const rearRotor = buildFanBladeRotor(0.048, 7, 0xfef3c7, 0.68, false);
    rearRotor.position.set(0.005, 0.305, -0.184);
    this.pcGroup.add(rearRotor);
    this.pcFanRotors.push(rearRotor);

    const cpuRotor = buildFanBladeRotor(0.044, 7, 0x1e2430, 0.92, false);
    cpuRotor.position.set(0.018, 0.305, -0.035);
    cpuRotor.rotation.y = -Math.PI / 2;
    this.pcGroup.add(cpuRotor);
    this.pcFanRotors.push(cpuRotor);

    // 3. West Loft Bed (Gray Bedding) & Fixed Non-Mirrored Desk (-2.02, 0, -0.40)
    this.loftBedAnchor = new THREE.Group();
    this.loftBedAnchor.position.set(-2.02, 0, -0.40);
    this.scene.add(this.loftBedAnchor);

    // Gojo Cyan Monitor (BRIGHT FROM START!) + Tablet + Phone
    this.cyanScreenMat = this._loadPersonalTex('./assets/personal/room_tex/tex_gojo.jpg?v=2', makeCyanAuraFallback(), { emissiveScreen: true });
    this.cyanScreenUI = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.38), this.cyanScreenMat);
    this.cyanScreenUI.position.set(-2.425, 1.09, -0.45);
    this.cyanScreenUI.rotation.y = Math.PI / 2;
    this.scene.add(this.cyanScreenUI);

    const tabletUI = new THREE.Mesh(
      new THREE.PlaneGeometry(0.205, 0.135),
      new THREE.MeshBasicMaterial({ map: makeLockscreenTexture(false) })
    );
    tabletUI.position.set(-2.332, 0.842, -0.46);
    tabletUI.rotation.order = 'YXZ';
    tabletUI.rotation.y = Math.PI / 2;
    tabletUI.rotation.x = -0.24;
    this.scene.add(tabletUI);

    const phoneUI = new THREE.Mesh(
      new THREE.PlaneGeometry(0.062, 0.132),
      new THREE.MeshBasicMaterial({ map: makeLockscreenTexture(true) })
    );
    phoneUI.position.set(-2.332, 0.837, -0.72);
    phoneUI.rotation.order = 'YXZ';
    phoneUI.rotation.y = Math.PI / 2 + 0.18;
    phoneUI.rotation.x = -0.18;
    this.scene.add(phoneUI);

    // Open Laptop Screen UI mounted flush to welded lid facing +X
    const laptopUI = new THREE.Mesh(
      new THREE.PlaneGeometry(0.282, 0.172),
      new THREE.MeshBasicMaterial({ map: makeLaptopScreenTexture() })
    );
    laptopUI.position.set(-2.3739, 0.9189, 0.0145);
    laptopUI.rotation.order = 'YXZ';
    laptopUI.rotation.y = Math.PI / 2 - 0.22;
    laptopUI.rotation.x = -0.24;
    this.scene.add(laptopUI);

    // Printer, 2 PS4 DualShock Controllers & Camera Drone on White Loft Desk (Y = 0.754)
    const printer = buildDesktopPrinter();
    printer.position.set(-2.36, 0.754, -1.46);
    printer.rotation.y = Math.PI / 2 - 0.08;
    this.scene.add(printer);

    const drone = buildCameraDrone();
    drone.position.set(-2.37, 0.754, -1.03);
    drone.rotation.y = Math.PI / 2 + 0.28;
    this.scene.add(drone);
    this.droneProp = drone;
    this.droneBaseY = 0.754;

    const ps4Primary = buildPS4Controller(0x181a20, 0x272a34, 0x3b82f6);
    ps4Primary.position.set(-2.06, 0.754, -1.02);
    ps4Primary.rotation.y = Math.PI / 2 + 0.34;
    this.scene.add(ps4Primary);

    const ps4Second = buildPS4Controller(0x8f1d22, 0x1c1e24, 0xef4444);
    ps4Second.position.set(-2.05, 0.754, -1.24);
    ps4Second.rotation.y = Math.PI / 2 - 0.26;
    this.scene.add(ps4Second);

    // Real 1:1 Sir Sena & Bochog Portrait Frame atop 6-Binder Cabinet
    const coupleMat = this._loadPersonalTex('./assets/personal/room_tex/tex_couple_frame.jpg?v=3', makeBlackFrameFallback());
    const couplePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.21), coupleMat);
    couplePlane.position.set(-2.307, 0.96, 1.037);
    couplePlane.rotation.y = Math.PI / 2 + 0.25;
    this.scene.add(couplePlane);

    // 4. NW Corner Keepsakes (-1.68, 0, -1.96) + Real 1:1 Cat & Clay Paw Frame
    this.cornerKeepsakesAnchor = new THREE.Group();
    this.cornerKeepsakesAnchor.position.set(-1.68, 0, -1.96);
    this.scene.add(this.cornerKeepsakesAnchor);

    const catMat = this._loadPersonalTex('./assets/personal/room_tex/tex_cat_frame.jpg?v=3', makeBlackFrameFallback());
    const catPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), catMat);
    catPlane.position.set(-1.62 + Math.sin(0.45) * 0.014, 0.84, -1.72 + Math.cos(0.45) * 0.014);
    catPlane.rotation.y = 0.45;
    this.scene.add(catPlane);

    // Giannis Charcoal Sketch cleanly positioned to LEFT of bookshelf inside a slim dark 3D frame
    const giannisFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.50, 0.016),
      new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.72, metalness: 0.06 })
    );
    giannisFrame.position.set(-1.90, 1.66, -2.534);
    this.scene.add(giannisFrame);
    const giannisMat = this._loadPersonalTex('./assets/personal/room_tex/tex_giannis.jpg?v=2', makeBlackFrameFallback());
    const giannisPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.47), giannisMat);
    giannisPlane.position.set(-1.90, 1.66, -2.524);
    this.scene.add(giannisPlane);

    // Electric-Blue "Dream" Neon Wall Sign (vivid blue additive glow!)
    const dreamSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.21),
      new THREE.MeshBasicMaterial({ map: makeDreamNeonTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    dreamSign.position.set(-2.66, 1.72, -1.42);
    dreamSign.rotation.y = Math.PI / 2;
    this.scene.add(dreamSign);

    // SE Minimalist 3-Panel "grateful / for / everything" Triptych (matte StandardMaterial -> ZERO glare!)
    const triptych = [
      ['grateful', 'FOR THE SMALL THINGS', -0.81],
      ['for', 'THE BIG THINGS AND', -0.47],
      ['everything', 'IN BETWEEN', -0.13]
    ];
    triptych.forEach(([word, sub, pz]) => {
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.30, 0.44),
        new THREE.MeshStandardMaterial({
          map: makeGratefulTriptychTexture(word, sub),
          roughness: 0.88,
          metalness: 0.0
        })
      );
      panel.position.set(2.48, 2.18, pz);
      panel.rotation.y = -Math.PI / 2;
      this.scene.add(panel);
    });

    // === ACT INTERACTION TARGETS (100% REAL ROOM, OPTION A) ===
    // Act I: Real Basketball Rim on South Back Wall + Basketball below
    this.hoopAnchor = new THREE.Group();
    this.hoopAnchor.position.set(-0.35, 2.06, 2.56);
    this.hoopAnchor.rotation.y = 0;
    this.scene.add(this.hoopAnchor);

    this.pastBallAnchor = new THREE.Group();
    this.pastBallAnchor.position.set(-0.35, 0, 2.26);
    this.scene.add(this.pastBallAnchor);

    const pastHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.4, 1.0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    pastHit.position.set(-0.35, 1.25, 2.34);
    this.scene.add(pastHit);
    this._registerTarget(pastHit, { type: 'chapter', id: 'past' });

    // Act II: Under Loft-Bed Study Desk
    const turnHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.7, 2.0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    turnHit.position.set(-2.05, 0.9, -0.45);
    this.scene.add(turnHit);
    this._registerTarget(turnHit, { type: 'chapter', id: 'turning' });

    // Act III: Gaming Desk & Angled Look-Alike PC System Unit
    const presentHit = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 1.6, 1.0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    presentHit.position.set(0.32, 1.0, -1.96);
    this.scene.add(presentHit);
    this._registerTarget(presentHit, { type: 'chapter', id: 'present' });

    // === EPILOGUE: SOUTH STARLIT ROOFTOP TERRACE ===
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 4.55), deckMat);
    deck.position.set(1.20, -0.08, 4.90);
    deck.receiveShadow = true;
    this.scene.add(deck);

    this.balconyPlantL = new THREE.Group();
    this.balconyPlantL.position.set(-0.90, 0, 3.10);
    this.scene.add(this.balconyPlantL);

    this.balconyPlantR = new THREE.Group();
    this.balconyPlantR.position.set(3.30, 0, 3.10);
    this.scene.add(this.balconyPlantR);

    this.lanternAnchors = [];
    [
      [-0.95, 1.09, 6.75],
      [3.35, 1.09, 6.75]
    ].forEach(([lx, ly, lz]) => {
      const a = new THREE.Group();
      a.position.set(lx, ly, lz);
      this.scene.add(a);
      this.lanternAnchors.push(a);
    });

    this._buildNightSkyAndMoon();
    this._buildTerraceTelescope();

    this.cakeTableAnchor = new THREE.Group();
    this.cakeTableAnchor.position.set(1.40, 0, 5.35);
    this.scene.add(this.cakeTableAnchor);

    this.cakeAnchor = new THREE.Group();
    this.cakeAnchor.position.set(1.40, 0.74, 5.35);
    this.scene.add(this.cakeAnchor);

    const candleOffsets = [[0, 0], [-0.075, -0.045], [0.075, -0.045], [-0.055, 0.065], [0.055, 0.065]];
    candleOffsets.forEach(([cx, cz], idx) => {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.014, 0.048, 10),
        new THREE.MeshBasicMaterial({ color: 0xffd275 })
      );
      flame.position.set(cx, 0.545, cz);
      flame.userData.baseY = 0.545;
      flame.userData.phase = idx * 1.3;
      this.cakeAnchor.add(flame);
      this.candleFlames.push(flame);
    });

    const cakeHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 1.6, 18),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    cakeHit.position.set(1.40, 0.85, 5.35);
    this.scene.add(cakeHit);
    this._registerTarget(cakeHit, { type: 'chapter', id: 'finale' });

    const glintPos = {
      past: new THREE.Vector3(-0.35, 1.62, 2.34),
      turning: new THREE.Vector3(-1.95, 1.62, -0.45),
      present: new THREE.Vector3(0.84, 1.48, -1.96),
      finale: new THREE.Vector3(1.40, 1.68, 5.35)
    };
    CHAPTERS.forEach((ch) => {
      const glint = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.046, 0),
        new THREE.MeshBasicMaterial({ color: 0xf4c468, transparent: true, opacity: 0.9 })
      );
      glint.position.copy(glintPos[ch.id]);
      glint.userData.baseY = glint.position.y;
      this.scene.add(glint);
      this.diegeticGlints.set(ch.id, glint);
    });
  }

  _buildNightSkyAndMoon() {
    const moonMat = new THREE.MeshStandardMaterial({
      color: 0xeef2f7,
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x334155,
      emissiveIntensity: 0.35
    });
    this._texLoader.load(
      './assets/textures/moon_diff.png',
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        moonMat.map = t;
        moonMat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
    this._texLoader.load(
      './assets/textures/moon_bump.png',
      (t) => {
        moonMat.bumpMap = t;
        moonMat.bumpScale = 0.06;
        moonMat.needsUpdate = true;
      },
      undefined,
      () => {}
    );

    const moon = new THREE.Mesh(new THREE.SphereGeometry(2.3, 36, 36), moonMat);
    moon.position.set(-7.5, 11.5, 34);
    this.scene.add(moon);

    const moonLight = new THREE.DirectionalLight(0xcbdcff, 0.40);
    moonLight.position.set(-7, 12, 30);
    this.scene.add(moonLight);

    const starCount = 340;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 42 + Math.random() * 10;
      positions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r * 0.7 + 3.0;
      positions[i * 3 + 2] = 10 + Math.sin(theta) * Math.sin(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xf8f0dc, size: 0.16, transparent: true, opacity: 0.8 })
    );
    this.scene.add(this.starPoints);

    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x0b0f18, roughness: 0.92 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xf3c677 });
    for (let i = -8; i <= 8; i++) {
      const h = 4 + ((Math.abs(i * 7) + 3) % 8);
      const zPos = 24 + (Math.abs(i) % 3) * 3.0;
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.6), bldgMat);
      b.position.set(i * 2.4 + 1.2, h / 2 - 3.5, zPos);
      this.scene.add(b);
      for (let w = 0; w < 3; w++) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), winMat);
        win.rotation.y = Math.PI;
        win.position.set(i * 2.4 + 1.2 + (w - 1) * 0.38, h * 0.45 - 2.0 + (w % 2) * 0.8, zPos - 0.82);
        this.scene.add(win);
      }
    }
  }

  _buildStorytellerHost() {
    this.storytellerGroup = new THREE.Group();
    this.storytellerGroup.name = 'ShadedMcLuginnGroup';
    this.storytellerGroup.position.copy(this.storytellerBasePos);
    this.storytellerGroup.rotation.y = this.storytellerBaseYaw;
    this.scene.add(this.storytellerGroup);

    this.storytellerBody = new THREE.Group();
    this.storytellerBody.name = 'StorytellerBodyHierarchy';
    this.storytellerGroup.add(this.storytellerBody);

    const hitProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 1.88, 12),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitProxy.position.y = 0.94;
    this.storytellerGroup.add(hitProxy);
    this._registerTarget(hitProxy, { type: 'storyteller', id: 'mcluginn' });

    this.storytellerSpot = new THREE.SpotLight(0xffdfb8, 1.35, 6.5, Math.PI / 4, 0.65, 2.0);
    this.storytellerSpot.position.set(this.storytellerBasePos.x, 2.9, this.storytellerBasePos.z + 0.95);
    this.storytellerSpot.target = this.storytellerGroup;
    this.scene.add(this.storytellerSpot);
  }

  _buildTerraceTelescope() {
    const telescopeGroup = new THREE.Group();
    telescopeGroup.position.set(-0.42, 0, 5.65);
    telescopeGroup.rotation.y = Math.PI - 0.24;
    this.scene.add(telescopeGroup);
    this.telescopeGroup = telescopeGroup;

    const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x34190c, roughness: 0.32, metalness: 0.16 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.22, metalness: 0.92 });
    const tubeBlueMat = new THREE.MeshStandardMaterial({ color: 0x0f1d38, roughness: 0.28, metalness: 0.62 });
    const lensGlassMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      roughness: 0.08,
      metalness: 0.18,
      emissive: 0x0e7490,
      emissiveIntensity: 0.3
    });
    const eyecupMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

    // Surveyor Tripod (3 Mahogany Legs + Brass Ferrules & Spreader)
    for (let i = 0; i < 3; i++) {
      const legAngle = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 1.44, 12), mahoganyMat);
      leg.position.set(Math.cos(legAngle) * 0.36, 0.71, Math.sin(legAngle) * 0.36);
      leg.rotation.z = Math.cos(legAngle) * 0.27;
      leg.rotation.x = Math.sin(legAngle) * 0.27;
      leg.castShadow = true;
      leg.receiveShadow = true;
      telescopeGroup.add(leg);

      const footTip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.07, 10), brassMat);
      footTip.position.set(Math.cos(legAngle) * 0.54, 0.035, Math.sin(legAngle) * 0.54);
      telescopeGroup.add(footTip);
    }

    const spreader = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 8, 20), brassMat);
    spreader.rotation.x = Math.PI / 2;
    spreader.position.y = 0.60;
    telescopeGroup.add(spreader);

    // Equatorial Brass Mount Head
    const mountHead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.21, 16), brassMat);
    mountHead.position.y = 1.40;
    mountHead.castShadow = true;
    telescopeGroup.add(mountHead);

    // Optical Tube Assembly angled up toward Moon & fireworks sky
    const tubeGroup = new THREE.Group();
    tubeGroup.position.set(0, 1.56, 0);
    tubeGroup.rotation.x = 0.34;
    telescopeGroup.add(tubeGroup);

    const mainTube = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.12, 24), tubeBlueMat);
    mainTube.rotation.x = Math.PI / 2;
    mainTube.castShadow = true;
    tubeGroup.add(mainTube);

    const frontLensCell = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.02, 12, 24), brassMat);
    frontLensCell.position.z = -0.56;
    tubeGroup.add(frontLensCell);

    const objectiveGlass = new THREE.Mesh(new THREE.CircleGeometry(0.124, 24), lensGlassMat);
    objectiveGlass.position.z = -0.55;
    objectiveGlass.rotation.y = Math.PI;
    tubeGroup.add(objectiveGlass);

    const rearCollar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 10, 24), brassMat);
    rearCollar.position.z = 0.55;
    tubeGroup.add(rearCollar);

    const eyepieceFocuser = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 16), brassMat);
    eyepieceFocuser.position.set(0, 0.075, 0.60);
    eyepieceFocuser.rotation.x = 0.42;
    tubeGroup.add(eyepieceFocuser);

    const eyecup = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 16), eyecupMat);
    eyecup.position.set(0, 0.11, 0.68);
    eyecup.rotation.x = 0.42;
    tubeGroup.add(eyecup);

    // Brass Finderscope + Mounting Rings
    const finderScope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 12), brassMat);
    finderScope.position.set(0.11, 0.145, -0.02);
    finderScope.rotation.x = Math.PI / 2;
    tubeGroup.add(finderScope);

    [-0.10, 0.06].forEach((fz) => {
      const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 14), brassMat);
      fRing.position.set(0.11, 0.145, fz);
      tubeGroup.add(fRing);
    });

    // Mahogany Observing Stool beside eyepiece
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.56, 16), mahoganyMat);
    stool.position.set(-0.48, 0.28, 0.42);
    stool.castShadow = true;
    stool.receiveShadow = true;
    telescopeGroup.add(stool);

    const stoolCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 16), eyecupMat);
    stoolCushion.position.set(-0.48, 0.575, 0.42);
    telescopeGroup.add(stoolCushion);

    const telescopeHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.70, 0.70, 1.85, 12),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    telescopeHit.position.y = 0.92;
    telescopeGroup.add(telescopeHit);
    this._registerTarget(telescopeHit, {
      type: 'telescope',
      id: 'terrace_telescope',
      label: 'Look Through Telescope'
    });
  }

  _buildAtmosphereParticles() {
    const count = 30;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = -0.10 + (Math.random() - 0.5) * 3.8;
      pos[i * 3 + 1] = 0.5 + Math.random() * 1.9;
      pos[i * 3 + 2] = 0.2 + (Math.random() - 0.5) * 3.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dustMotes = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xf7e1b5, size: 0.015, transparent: true, opacity: 0.14 })
    );
    this.scene.add(this.dustMotes);
  }

  async loadAssets(onProgress) {
    const gltfLoader = new GLTFLoader();
    const hdrLoader = new HDRLoader();

    const loadGlb = (url) =>
      new Promise((resolve) => {
        gltfLoader.load(url, (gltf) => resolve(gltf), undefined, () => resolve(null));
      });

    const loadHdr = (url) =>
      new Promise((resolve) => {
        hdrLoader.load(url, (tex) => resolve(tex), undefined, () => resolve(null));
      });

    onProgress?.(10, 'Shaded Mc Luginn');
    const profGltf = await loadGlb('./assets/characters/mc_luginn_shades.glb?v=6');
    if (profGltf?.scene) {
      const model = profGltf.scene;
      const tannedMats = new Set();
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          const mName = child.material?.name || '';
          const isIdPart =
            child.name.startsWith('Avatar_ID') ||
            child.name.startsWith('Avatar_Clean') ||
            child.name.startsWith('Avatar_Shirt') ||
            mName.startsWith('AvatarID') ||
            mName.startsWith('AvatarShirt') ||
            mName.startsWith('AvatarButton');
          if (child.material && !isIdPart) {
            if (child.material.map && !tannedMats.has(child.material)) {
              tannedMats.add(child.material);
              child.material.map = applyWarmTanToAvatarTexture(child.material.map);
            }
            child.material.roughness = 0.84;
            child.material.metalness = 0.02;
            child.material.needsUpdate = true;
          }
        }
      });
      // Exact 1.85m scale so ProfessorBlackTintedGoggles sit dead-center on his eyes & nose!
      const box = new THREE.Box3().setFromObject(model);
      const scale = 1.85 / Math.max(0.1, box.max.y - box.min.y);
      model.scale.setScalar(scale);
      const scaledBox = new THREE.Box3().setFromObject(model);
      model.position.set(0, -scaledBox.min.y, 0);
      this.storytellerBody.add(model);
      this.storytellerBody.add(buildBlackTintedGoggles());
    }

    onProgress?.(32, 'Your Room & PC Setup');
    const [shellGltf, gamingDeskGltf, myPcGltf, loftBedDeskGltf, cornerGltf] = await Promise.all([
      loadGlb('./assets/blender/my_room_shell.glb?v=3'),
      loadGlb('./assets/blender/my_room_gaming_desk.glb?v=5'),
      loadGlb('./assets/blender/hero_my_pc.glb?v=3'),
      loadGlb('./assets/blender/my_room_loft_bed_desk.glb?v=6'),
      loadGlb('./assets/blender/my_room_corner_keepsakes.glb?v=5')
    ]);

    if (shellGltf?.scene) {
      enableShadows(shellGltf.scene);
      this.archAnchor.add(shellGltf.scene);
    }

    let usedPersonalDesk = false;
    try {
      const deskHead = await fetch('./assets/personal/my_desk.glb', { method: 'HEAD' });
      if (deskHead.ok) {
        const customDesk = await loadGlb('./assets/personal/my_desk.glb');
        if (customDesk?.scene) {
          usedPersonalDesk = true;
          const dm = customDesk.scene;
          const box = new THREE.Box3().setFromObject(dm);
          const size = new THREE.Vector3();
          box.getSize(size);
          dm.scale.setScalar(2.2 / Math.max(0.01, size.x, size.z));
          dm.updateMatrixWorld(true);
          const b2 = new THREE.Box3().setFromObject(dm);
          dm.position.y -= b2.min.y;
          this.presentDeskAnchor.add(dm);
          this.presentDeskProps.visible = false;
        }
      }
    } catch {}
    if (!usedPersonalDesk && gamingDeskGltf?.scene) {
      enableShadows(gamingDeskGltf.scene);
      this.presentDeskAnchor.add(gamingDeskGltf.scene);
    }

    if (myPcGltf?.scene) {
      enableShadows(myPcGltf.scene);
      myPcGltf.scene.traverse((c) => {
        if (!c.isMesh || !c.material) return;
        const mName = c.material.name || '';
        if (c.name.includes('Glass') || mName.includes('PCTempGlass')) {
          c.material.transparent = true;
          c.material.opacity = 0.14;
          c.material.roughness = 0.05;
          c.material.metalness = 0.12;
          c.material.depthWrite = false;
          c.material.needsUpdate = true;
          c.renderOrder = 3;
          c.castShadow = false;
        } else if (c.name.includes('FrontMesh') || mName.includes('PCFrontMesh')) {
          c.material.transparent = true;
          c.material.depthWrite = false;
          c.material.needsUpdate = true;
          c.renderOrder = 2;
        }
      });
      this.pcGroup.add(myPcGltf.scene);
    }
    if (loftBedDeskGltf?.scene) {
      enableShadows(loftBedDeskGltf.scene);
      this.loftBedAnchor.add(loftBedDeskGltf.scene);
    }
    if (cornerGltf?.scene) {
      enableShadows(cornerGltf.scene);
      this.cornerKeepsakesAnchor.add(cornerGltf.scene);
    }

    onProgress?.(64, 'Keepsake Details');
    const [
      hoopGltf,
      ballGltf,
      cakeGltf,
      lanternKhronos,
      dslrGltf,
      plant4Gltf,
      cakeTableGltf
    ] = await Promise.all([
      loadGlb('./assets/blender/hero_basketball.glb'),
      loadGlb('./assets/blender/hero_ball.glb'),
      loadGlb('./assets/blender/hero_birthday_cake.glb'),
      loadGlb('./assets/github/Lantern.glb?v=2'),
      loadGlb('./assets/blender/ph_Camera_01.glb'),
      loadGlb('./assets/blender/ph_potted_plant_04.glb'),
      loadGlb('./assets/blender/ph_coffee_table_round_01.glb')
    ]);

    if (hoopGltf?.scene) {
      fitToHeight(hoopGltf.scene, 0.72);
      this.hoopAnchor.add(hoopGltf.scene);
    }
    if (ballGltf?.scene) {
      fitToHeight(ballGltf.scene, 0.24);
      this.pastBallAnchor.add(ballGltf.scene);
    }
    if (dslrGltf?.scene) {
      fitToHeight(dslrGltf.scene, 0.125, { rotY: 0.45 });
      this.dslrAnchor.add(dslrGltf.scene);
    }
    if (plant4Gltf?.scene) {
      const pL = plant4Gltf.scene.clone(true);
      fitToHeight(pL, 0.80);
      this.balconyPlantL.add(pL);
      const pR = plant4Gltf.scene.clone(true);
      fitToHeight(pR, 0.80);
      this.balconyPlantR.add(pR);
    }
    if (lanternKhronos?.scene) {
      this.lanternAnchors.forEach((anchor) => {
        const l = lanternKhronos.scene.clone(true);
        fitToHeight(l, 0.42);
        anchor.add(l);
      });
    }
    if (cakeTableGltf?.scene) {
      const { box } = fitToHeight(cakeTableGltf.scene, 0.74);
      this.cakeTableAnchor.add(cakeTableGltf.scene);
      this.cakeAnchor.position.y = box.max.y;
    }
    if (cakeGltf?.scene) {
      fitToHeight(cakeGltf.scene, 0.52);
      this.cakeAnchor.add(cakeGltf.scene);
    }

    onProgress?.(88, 'Night Lighting');
    this.hdrCache = {};
    const [loftHdr, nightHdr] = await Promise.all([
      loadHdr('./assets/github/royal_esplanade_1k.hdr'),
      loadHdr('./assets/github/moonless_golf_1k.hdr')
    ]);

    const bakeEnv = (hdrTex) => {
      if (!hdrTex) return null;
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      const rt = pmrem.fromEquirectangular(hdrTex);
      hdrTex.dispose();
      pmrem.dispose();
      return rt.texture;
    };

    this.hdrCache.loft = bakeEnv(loftHdr);
    this.hdrCache.starlight = bakeEnv(nightHdr);
    if (this.hdrCache.loft) {
      this.scene.environment = this.hdrCache.loft;
    }

    onProgress?.(100, 'Room ready.');
  }

  moveStorytellerTo(pos, yaw, immediate = false) {
    this.storytellerTargetPos.set(pos.x, 0, pos.z);
    this.storytellerBaseYaw = yaw;
    if (immediate) {
      this.storytellerBasePos.set(pos.x, 0, pos.z);
      if (this.storytellerGroup) {
        this.storytellerGroup.position.set(pos.x, 0, pos.z);
      }
      if (this.storytellerSpot) {
        this.storytellerSpot.position.set(pos.x, 2.9, pos.z + 0.95);
      }
    }
  }

  triggerStorytellerNod() {
    this.storytellerNodTime = performance.now() * 0.001;
  }

  setActiveChapter(chapterId) {
    this.activeChapterId = chapterId;
    const ch = CHAPTERS.find((c) => c.id === chapterId);
    if (ch && this.activeSpot) {
      this.activeSpot.position.set(ch.jumpPos.x, 2.8, ch.jumpPos.z);
      this.activeSpot.target.position.set(ch.pos.x, 0.9, ch.pos.z);
    }
  }

  markChapterCompleted(chapterId) {
    this.completedChapters.add(chapterId);
  }

  setDeskPowered(powered) {
    const on = Boolean(powered);
    if (this.deskGlowLight) this.deskGlowLight.intensity = on ? 0.56 : 0.25;
    if (this.pcInternalGlow) this.pcInternalGlow.intensity = on ? 0.72 : 0.35;
  }

  setDeskRgbTheme(colorHex) {
    const col = new THREE.Color(colorHex);
    if (this.deskGlowLight) this.deskGlowLight.color.copy(col);
    if (this.pcInternalGlow) this.pcInternalGlow.color.copy(col);
  }

  setDroneHover(active) {
    this.droneHoverTarget = active ? 1 : 0;
  }

  resetProgress() {
    this.completedChapters.clear();
    this.activeChapterId = 'past';
    this.balconyUnlocked = false;
    this.endingActive = false;
    this.doorProgress = 0;
    this.droneHoverTarget = 0;
    this.droneHoverProgress = 0;
    this.setDeskRgbTheme(0xfbbf24);
    this.setDeskPowered(false);
    this.candleFlames.forEach((f) => {
      f.visible = true;
    });
    this.candleGlowLight.intensity = 1.4;
    this.skyLanterns.forEach((l) => this.scene.remove(l));
    this.skyLanterns = [];
    this.stopFireworks();
    this.scene.background = new THREE.Color(0x070a12);
    this.scene.fog = new THREE.FogExp2(0x070a12, 0.018);
    if (this.hdrCache?.loft) this.scene.environment = this.hdrCache.loft;
    this.moveStorytellerTo({ x: -0.25, z: 0.15 }, 0.42);
  }

  unlockBalcony() {
    this.balconyUnlocked = true;
  }

  activateBirthdayFinale() {
    this.endingActive = true;
    this.skyLanterns.forEach((l) => this.scene.remove(l));
    this.skyLanterns = [];

    this.scene.background = new THREE.Color(0x080c18);
    this.scene.fog = new THREE.FogExp2(0x080c18, 0.017);
    this.balconyMoodLight.color.set(0xf4b942);
    this.balconyMoodLight.intensity = 2.6;
    if (this.hdrCache?.starlight) this.scene.environment = this.hdrCache.starlight;

    for (let i = 0; i < 20; i++) {
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.11, 0.26, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfbbf24 : 0xf4976c, transparent: true, opacity: 0.85 })
      );
      lantern.position.set(
        1.2 + (Math.random() - 0.5) * 16,
        1.4 + Math.random() * 8,
        9.4 + Math.random() * 11
      );
      lantern.userData.speed = 0.22 + Math.random() * 0.26;
      lantern.userData.sway = Math.random() * Math.PI * 2;
      this.scene.add(lantern);
      this.skyLanterns.push(lantern);
    }
  }

  capturePhotoDataUrl() {
    this.composer.render();
    return this.renderer.domElement.toDataURL('image/jpeg', 0.86);
  }

  releasePersonalLantern() {
    const hero = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.13, 0.34, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd275, transparent: true, opacity: 0.94 })
    );
    const glow = new THREE.PointLight(0xffb84d, 1.8, 6.5, 1.6);
    hero.add(body, glow);
    hero.position.set(1.40, 1.35, 6.70);
    hero.userData.speed = 0.36;
    hero.userData.sway = 0.4;
    this.scene.add(hero);
    this.skyLanterns.push(hero);
  }

  extinguishCandles(count) {
    const litTarget = Math.max(0, this.candleFlames.length - count);
    this.candleFlames.forEach((flame, idx) => {
      const shouldBeLit = idx >= count;
      if (flame.visible && !shouldBeLit) {
        this._spawnSparks(flame.getWorldPosition(new THREE.Vector3()), 12);
      }
      flame.visible = shouldBeLit;
    });
    this.candleGlowLight.intensity = (litTarget / 5) * 1.4;
    if (litTarget === 0) {
      this._spawnSparks(new THREE.Vector3(1.40, this.cakeAnchor.position.y + 0.56, 5.35), 36);
    }
  }

  _spawnSparks(origin, count) {
    for (let i = 0; i < count; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 6, 6),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde68a : 0xfb7185, transparent: true, opacity: 1 })
      );
      spark.position.copy(origin);
      spark.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 1.3,
        0.5 + Math.random() * 1.1,
        (Math.random() - 0.5) * 1.3
      );
      spark.userData.life = 1.0;
      this.scene.add(spark);
      this.cakeSparks.push(spark);
    }
  }

  _getSparkSpriteTexture() {
    if (this._sparkSpriteTex) return this._sparkSpriteTex;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.28, 'rgba(255, 255, 255, 0.9)');
    g.addColorStop(0.65, 'rgba(255, 255, 255, 0.25)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._sparkSpriteTex = tex;
    return tex;
  }

  startFireworksShow({ duration = 18, onLaunch = null, onBurst = null } = {}) {
    this.fireworksActive = true;
    this.fireworkElapsed = 0;
    this.fireworkGrandDuration = duration;
    this._fireworkCallbacks = { onLaunch, onBurst };

    // Opening 3-rocket staggered salvo framing the terrace moon & skyline
    const opening = [
      { x: -3.6, y: 10.6, z: 21.5, fuse: 0.72, delay: 0 },
      { x: 1.2, y: 13.0, z: 23.0, fuse: 0.88, delay: 0.14 },
      { x: 5.8, y: 9.8, z: 20.5, fuse: 0.76, delay: 0.28 }
    ];
    opening.forEach((spec) => this._launchFireworkRocket(spec));
    this.fireworkNextSpawn = 0.85;
  }

  _launchFireworkRocket(opts = {}) {
    const palettes = [
      [0xffd166, 0xfff3c4],
      [0xfb7185, 0xfde68a],
      [0x38bdf8, 0xe0f2fe],
      [0xc084fc, 0xfbbf24],
      [0x34d399, 0xfef3c7],
      [0xf97316, 0xfef08a]
    ];
    const palette = palettes[Math.floor(Math.random() * palettes.length)];
    const startX = opts.x ?? -7.5 + Math.random() * 17.5;
    const z = opts.z ?? 18.5 + Math.random() * 9.0;
    const targetY = opts.y ?? 8.2 + Math.random() * 6.0;
    const fuse = opts.fuse ?? (0.78 + Math.random() * 0.36);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: palette[1], transparent: true, opacity: 0.95 })
    );
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.55, 6),
      new THREE.MeshBasicMaterial({ color: palette[0], transparent: true, opacity: 0.55 })
    );
    tail.position.y = -0.32;
    head.add(tail);

    const startY = 1.2;
    head.position.set(startX + (Math.random() - 0.5) * 1.4, startY, z);
    head.visible = !(opts.delay > 0);
    this.scene.add(head);

    const vy = (targetY - startY) / fuse + 1.1 * fuse;
    const vx = ((opts.x ?? startX) - head.position.x) / fuse;

    this.fireworkRockets.push({
      mesh: head,
      vel: new THREE.Vector3(vx, vy, 0),
      age: -(opts.delay || 0),
      fuse,
      targetY,
      palette,
      announcedLaunch: false
    });
  }

  _explodeFirework(origin, palette) {
    const count = 84;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const vels = [];

    const cOuter = new THREE.Color(palette[0]);
    const cInner = new THREE.Color(palette[1]);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const isInner = i >= 64;
      const col = isInner ? cInner : cOuter;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      const theta = Math.random() * Math.PI * 2;
      const cosPhi = Math.random() * 2 - 1;
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
      const speed = isInner ? 1.6 + Math.random() * 1.4 : 3.8 + Math.random() * 2.8;

      vels.push(
        new THREE.Vector3(
          Math.cos(theta) * sinPhi * speed,
          cosPhi * speed + 0.65,
          Math.sin(theta) * sinPhi * speed
        )
      );
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.42,
      map: this._getSparkSpriteTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const points = new THREE.Points(geom, mat);
    this.scene.add(points);

    this.fireworkBursts.push({
      points,
      geom,
      mat,
      vels,
      life: 1.85,
      maxLife: 1.85
    });

    if (this.fireworkFlashLight) {
      this.fireworkFlashLight.color.setHex(palette[0]);
      this.fireworkFlashLight.position.set(origin.x * 0.45, Math.min(13, origin.y), 16.5);
      this.fireworkFlashLight.intensity = 4.2;
    }

    this._fireworkCallbacks.onBurst?.();
  }

  stopFireworks() {
    this.fireworksActive = false;
    this.fireworkElapsed = 0;
    this.fireworkNextSpawn = 0;
    this._fireworkCallbacks = { onLaunch: null, onBurst: null };

    for (const r of this.fireworkRockets) {
      this.scene.remove(r.mesh);
      r.mesh.traverse((child) => {
        child.geometry?.dispose?.();
        child.material?.dispose?.();
      });
    }
    this.fireworkRockets = [];

    for (const b of this.fireworkBursts) {
      this.scene.remove(b.points);
      b.geom?.dispose?.();
      b.mat?.dispose?.();
    }
    this.fireworkBursts = [];

    if (this.fireworkFlashLight) {
      this.fireworkFlashLight.intensity = 0;
    }
  }

  clampPosition(x, z) {
    let cx = x;
    let cz = z;

    if (!this.balconyUnlocked) {
      cx = Math.max(-2.38, Math.min(2.15, cx));
      cz = Math.max(-2.22, Math.min(2.30, cz));
    } else if (cz > 2.30) {
      if (cz < 3.10 && (cx < 1.02 || cx > 1.78)) {
        cx = Math.max(1.02, Math.min(1.78, cx));
      }
      cx = Math.max(-1.05, Math.min(3.45, cx));
      cz = Math.max(-2.22, Math.min(6.75, cz));
    } else {
      cx = Math.max(-2.38, Math.min(2.15, cx));
      cz = Math.max(-2.22, cz);
    }

    // Gaming Desk + L-Bridge collider (North wall)
    if (cx > -1.35 && cx < 1.50 && cz < -1.52) {
      cz = -1.52;
    }
    // Loft-Bed, Chair & 6-Binder Shelf collider (West wall)
    if (cz > -1.75 && cz < 1.55 && cx < -1.12) {
      cx = -1.12;
    }
    // Stand Fan & NE Bamboo corner collider (East wall)
    if (cx > 1.72 && cz < 0.05) {
      cx = 1.72;
    }

    // South Terrace Cake Table collider (1.40, 5.35)
    const cakeDx = cx - 1.40;
    const cakeDz = cz - 5.35;
    const cakeDist = Math.hypot(cakeDx, cakeDz);
    if (cakeDist < 0.90 && cakeDist > 0.001) {
      cx = 1.40 + (cakeDx / cakeDist) * 0.90;
      cz = 5.35 + (cakeDz / cakeDist) * 0.90;
    }

    // South Terrace Telescope Tripod collider (-0.42, 5.65)
    if (this.balconyUnlocked) {
      const telDx = cx - -0.42;
      const telDz = cz - 5.65;
      const telDist = Math.hypot(telDx, telDz);
      if (telDist < 0.62 && telDist > 0.001) {
        cx = -0.42 + (telDx / telDist) * 0.62;
        cz = 5.65 + (telDz / telDist) * 0.62;
      }
    }

    return { x: cx, z: cz };
  }

  findNearestTarget(playerPos) {
    let best = null;
    let bestDist = Infinity;

    for (const ch of CHAPTERS) {
      if (ch.id === 'finale' && !this.balconyUnlocked) continue;
      const d = Math.hypot(playerPos.x - ch.pos.x, playerPos.z - ch.pos.z);
      const radius = ch.id === 'finale' ? 2.2 : 2.35;
      if (d < radius && d < bestDist) {
        bestDist = d;
        best = { type: 'chapter', id: ch.id, label: ch.interactLabel, distance: d };
      }
    }

    if (!best && this.balconyUnlocked) {
      const td = Math.hypot(playerPos.x - -0.42, playerPos.z - 5.65);
      if (td < 1.65) {
        best = {
          type: 'telescope',
          id: 'terrace_telescope',
          label: 'Look Through Telescope',
          distance: td
        };
      }
    }

    if (!best && this.storytellerGroup) {
      const sd = Math.hypot(
        playerPos.x - this.storytellerGroup.position.x,
        playerPos.z - this.storytellerGroup.position.z
      );
      if (sd < 2.0) {
        best = { type: 'storyteller', id: 'mcluginn', label: 'Talk to Mc Luginn', distance: sd };
      }
    }

    return best;
  }

  pickAtScreenPoint(clientX, clientY) {
    const ndc = new THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);
    for (const hit of hits) {
      if (hit.distance > 9.0) continue;
      const target = hit.object.userData?.storyTarget;
      if (target) return target;
    }
    return null;
  }

  update(dt, controls) {
    const elapsed = performance.now() * 0.001;

    this.camera.position.set(controls.pos.x, controls.pos.y, controls.pos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = controls.yaw;
    this.camera.rotation.x = controls.pitch;

    // Spin PC RGB Exhaust & AMD CPU Cooler fans live
    for (const rotor of this.pcFanRotors) {
      rotor.rotation.z -= dt * 15.0;
    }

    // Spin East Wall Electric Stand Fan Blades live inside stationary cage
    if (this.standFanRotor) {
      this.standFanRotor.rotation.z -= dt * 12.0;
    }

    // Loft Desk Camera Drone hover test animation
    if (this.droneProp) {
      this.droneHoverProgress += (this.droneHoverTarget - this.droneHoverProgress) * Math.min(1, dt * 4.5);
      const lift = this.droneHoverProgress * 0.52;
      const bob = this.droneHoverProgress > 0.02 ? Math.sin(elapsed * 4.2) * 0.028 * this.droneHoverProgress : 0;
      this.droneProp.position.y = this.droneBaseY + lift + bob;
      this.droneProp.rotation.z = this.droneHoverProgress > 0.02 ? Math.sin(elapsed * 2.4) * 0.04 * this.droneHoverProgress : 0;
      const props = this.droneProp.userData?.props;
      if (Array.isArray(props) && this.droneHoverProgress > 0.02) {
        props.forEach((p, idx) => {
          p.rotation.y += (idx % 2 === 0 ? 1 : -1) * dt * (18 + 26 * this.droneHoverProgress);
        });
      }
    }

    // Swing White Bedroom Entry Door outward onto South Rooftop Terrace
    const targetDoor = this.balconyUnlocked ? 1 : 0;
    this.doorProgress += (targetDoor - this.doorProgress) * Math.min(1, dt * 3.8);
    if (this.entryDoorPivot) {
      this.entryDoorPivot.rotation.y = this.doorProgress * 1.65;
    }

    // Rain streaks outside North window
    for (const drop of this.rainDrops) {
      drop.position.y -= drop.userData.speed * dt;
      if (drop.position.y < 0.88) drop.position.y = 2.65;
    }

    if (this.dustMotes) {
      this.dustMotes.rotation.y = elapsed * 0.015;
    }

    // Candle flicker
    let anyLit = false;
    for (const flame of this.candleFlames) {
      if (!flame.visible) continue;
      anyLit = true;
      const flick = Math.sin(elapsed * 12 + flame.userData.phase) * 0.14;
      flame.scale.set(1 + flick * 0.4, 1 + flick, 1 + flick * 0.4);
      flame.position.y = flame.userData.baseY + flick * 0.012;
    }
    if (anyLit && this.candleGlowLight) {
      this.candleGlowLight.intensity = 1.25 + Math.sin(elapsed * 9.5) * 0.18;
    }

    // Sparks
    for (let i = this.cakeSparks.length - 1; i >= 0; i--) {
      const sp = this.cakeSparks[i];
      sp.userData.life -= dt * 0.9;
      sp.position.addScaledVector(sp.userData.vel, dt);
      sp.userData.vel.y -= dt * 1.3;
      sp.material.opacity = Math.max(0, sp.userData.life);
      if (sp.userData.life <= 0) {
        this.scene.remove(sp);
        this.cakeSparks.splice(i, 1);
      }
    }

    // South sky lanterns rising toward the Moon
    for (const lan of this.skyLanterns) {
      lan.position.y += lan.userData.speed * dt;
      lan.position.x += Math.sin(elapsed * 0.7 + lan.userData.sway) * dt * 0.14;
      if (lan.position.y > 12) lan.position.y = 1.0;
    }

    // Fireworks sky celebration above the terrace
    if (this.fireworkFlashLight) {
      this.fireworkFlashLight.intensity = Math.max(0, this.fireworkFlashLight.intensity - dt * 9.5);
    }

    if (this.fireworksActive) {
      this.fireworkElapsed += dt;
      this.fireworkNextSpawn -= dt;
      if (this.fireworkNextSpawn <= 0) {
        this._launchFireworkRocket();
        if (this.fireworkElapsed < this.fireworkGrandDuration && Math.random() < 0.42) {
          this._launchFireworkRocket({ delay: 0.18 });
        }
        this.fireworkNextSpawn =
          this.fireworkElapsed < this.fireworkGrandDuration
            ? 0.65 + Math.random() * 0.60
            : 3.2 + Math.random() * 2.0;
      }
    }

    for (let i = this.fireworkRockets.length - 1; i >= 0; i--) {
      const r = this.fireworkRockets[i];
      r.age += dt;
      if (r.age < 0) continue;
      if (!r.announcedLaunch) {
        r.announcedLaunch = true;
        r.mesh.visible = true;
        this._fireworkCallbacks.onLaunch?.();
      }
      r.mesh.position.addScaledVector(r.vel, dt);
      r.vel.y -= dt * 2.2;
      if (r.age >= r.fuse || r.mesh.position.y >= r.targetY) {
        const origin = r.mesh.position.clone();
        const palette = r.palette;
        this.scene.remove(r.mesh);
        r.mesh.traverse((child) => {
          child.geometry?.dispose?.();
          child.material?.dispose?.();
        });
        this.fireworkRockets.splice(i, 1);
        this._explodeFirework(origin, palette);
      }
    }

    for (let i = this.fireworkBursts.length - 1; i >= 0; i--) {
      const b = this.fireworkBursts[i];
      b.life -= dt;
      const posAttr = b.geom.getAttribute('position');
      const arr = posAttr.array;
      const drag = Math.max(0, 1 - dt * 1.35);
      for (let p = 0; p < b.vels.length; p++) {
        const v = b.vels[p];
        v.multiplyScalar(drag);
        v.y -= dt * 2.2;
        arr[p * 3] += v.x * dt;
        arr[p * 3 + 1] += v.y * dt;
        arr[p * 3 + 2] += v.z * dt;
      }
      posAttr.needsUpdate = true;
      const ratio = Math.max(0, b.life / b.maxLife);
      const shimmer = ratio < 0.38 ? 0.72 + Math.sin(elapsed * 26 + i * 2.1) * 0.28 : 1;
      b.mat.opacity = ratio * shimmer;
      if (b.life <= 0) {
        this.scene.remove(b.points);
        b.geom?.dispose?.();
        b.mat?.dispose?.();
        this.fireworkBursts.splice(i, 1);
      }
    }

    // Diegetic subtle gold glint only above the active chapter
    this.diegeticGlints.forEach((glint, id) => {
      const show = id === this.activeChapterId && (id !== 'finale' || this.balconyUnlocked);
      glint.visible = show;
      if (show) {
        glint.position.y = glint.userData.baseY + Math.sin(elapsed * 2.4) * 0.05;
        glint.rotation.y = elapsed * 1.4;
      }
    });

    // Storyteller organic motion & player awareness
    if (this.storytellerGroup && this.storytellerBody) {
      this.storytellerBasePos.lerp(this.storytellerTargetPos, Math.min(1, dt * 3.0));
      this.storytellerGroup.position.copy(this.storytellerBasePos);
      if (this.storytellerSpot) {
        this.storytellerSpot.position.set(this.storytellerBasePos.x, 2.9, this.storytellerBasePos.z + 0.95);
      }

      const dx = this.camera.position.x - this.storytellerGroup.position.x;
      const dz = this.camera.position.z - this.storytellerGroup.position.z;
      const targetYaw = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : this.storytellerCurrentYaw;

      const stepYaw = Math.atan2(
        Math.sin(targetYaw - this.storytellerCurrentYaw),
        Math.cos(targetYaw - this.storytellerCurrentYaw)
      );
      this.storytellerCurrentYaw += stepYaw * Math.min(1, dt * 6.5);
      this.storytellerGroup.rotation.y = this.storytellerCurrentYaw;

      const swayT = elapsed * ((Math.PI * 2) / 6.2);
      const shiftX = Math.sin(swayT) * 0.018;
      const shiftZ = Math.cos(swayT * 2.0) * 0.007;
      const balanceRoll = -Math.sin(swayT) * 0.016;

      const breathPeriod = 5.0;
      const breathPhase = (elapsed % breathPeriod) / breathPeriod;
      let breathFactor = 0;
      if (breathPhase < 0.42) {
        breathFactor = 0.5 - 0.5 * Math.cos((breathPhase / 0.42) * Math.PI);
      } else if (breathPhase < 0.86) {
        breathFactor = 0.5 + 0.5 * Math.cos(((breathPhase - 0.42) / 0.44) * Math.PI);
      }
      const breathY = breathFactor * 0.009;
      const breathPitch = breathFactor * 0.012;

      let nodPitch = 0;
      let nodDropY = 0;
      const sinceNod = elapsed - this.storytellerNodTime;
      if (sinceNod >= 0 && sinceNod < 1.8) {
        const nodFreq = 6.2;
        const nodDecay = Math.exp(-sinceNod * 1.8);
        nodPitch = Math.sin(sinceNod * nodFreq) * nodDecay * 0.09;
        nodDropY = Math.max(0, Math.sin(sinceNod * nodFreq)) * nodDecay * 0.006;
      }

      this.storytellerBody.position.set(shiftX, breathY - nodDropY, shiftZ);
      this.storytellerBody.rotation.set(breathPitch + nodPitch, 0, balanceRoll);
    }

    this.composer.render();
  }
}
