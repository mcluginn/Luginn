import * as THREE from 'three';
import { sound } from '../audio.js';
import { createMiniStage3D } from './miniStage3d.js';

function createRoundedBoxGeometry(width, height, depth, radius = 0.03) {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.012, depth * 0.25),
    bevelSize: Math.min(0.01, radius * 0.35),
    bevelSegments: 2
  });
  geom.center();
  return geom;
}

function createGearMesh(teethCount, pitchRadius, thickness, color, metalness = 0.8, roughness = 0.32) {
  const shape = new THREE.Shape();
  const rootR = pitchRadius * 0.84;
  const tipR = pitchRadius * 1.11;
  const step = (Math.PI * 2) / teethCount;

  for (let i = 0; i < teethCount; i++) {
    const base = i * step;
    const a0 = base;
    const a1 = base + step * 0.2;
    const a2 = base + step * 0.3;
    const a3 = base + step * 0.62;
    const a4 = base + step * 0.72;

    if (i === 0) {
      shape.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    } else {
      shape.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    }
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, pitchRadius * 0.26, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1
  });
  geom.rotateX(-Math.PI / 2);
  geom.computeBoundingBox();
  const yMin = geom.boundingBox?.min.y ?? 0;
  geom.translate(0, -yMin, 0);

  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(pitchRadius * 0.34, pitchRadius * 0.36, thickness + 0.018, 20),
    new THREE.MeshStandardMaterial({ color: 0x333945, metalness: 0.85, roughness: 0.28 })
  );
  hub.position.y = (thickness + 0.018) * 0.5;
  hub.castShadow = true;
  mesh.add(hub);

  return mesh;
}

function drawPhoneLcd(ctx, w, h, state) {
  const sx = w / 256;
  const sy = h / 192;
  ctx.save();
  ctx.scale(sx, sy);
  const vw = 256;
  const vh = 192;

  const grad = ctx.createLinearGradient(0, 0, 0, vh);
  grad.addColorStop(0, '#a3bc7d');
  grad.addColorStop(1, '#829c60');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, vw, vh);

  // Pixel matrix grid
  ctx.fillStyle = 'rgba(20, 32, 16, 0.07)';
  for (let x = 0; x < vw; x += 5) {
    ctx.fillRect(x, 0, 1, vh);
  }
  for (let y = 0; y < vh; y += 5) {
    ctx.fillRect(0, y, vw, 1);
  }

  // Signal + battery bars
  ctx.fillStyle = '#152410';
  for (let b = 0; b < 4; b++) {
    const bh = 8 + b * 5;
    ctx.fillRect(14 + b * 7, 30 - bh, 5, bh);
  }
  ctx.strokeStyle = '#152410';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(vw - 44, 12, 26, 14);
  ctx.fillRect(vw - 41, 15, 20, 8);
  ctx.fillRect(vw - 18, 16, 4, 6);

  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`MENU ${state.exploredCount}/3`, vw * 0.5, 26);

  ctx.fillRect(12, 38, vw - 24, 2);

  ctx.textAlign = 'center';
  if (state.mode === 'ringtone') {
    ctx.font = 'bold 19px monospace';
    ctx.fillText('RINGTONE COMPOSER', vw * 0.5, 72);
    ctx.font = 'bold 26px monospace';
    const seq = state.notes.length ? state.notes.join(' ') : '_  _  _';
    ctx.fillText(seq, vw * 0.5, 118);
    ctx.font = 'bold 15px monospace';
    ctx.fillText(state.done.ringtone ? 'SAVED TO PHONE!' : 'TAP Mi  Re  Sol', vw * 0.5, 158);
  } else if (state.mode === 'calc') {
    ctx.font = 'bold 19px monospace';
    ctx.fillText('POCKET CALCULATOR', vw * 0.5, 72);
    ctx.font = 'bold 26px monospace';
    ctx.fillText(state.calcLine, vw * 0.5, 118);
    ctx.font = 'bold 15px monospace';
    ctx.fillText(state.done.calc ? 'MATH CHECKED!' : 'SOLVE ON KEYPAD', vw * 0.5, 158);
  } else {
    ctx.font = 'bold 19px monospace';
    ctx.fillText('SERVICE CODE', vw * 0.5, 72);
    ctx.font = 'bold 26px monospace';
    ctx.fillText(state.secretLine, vw * 0.5, 118);
    ctx.font = 'bold 15px monospace';
    ctx.fillText(state.done.secret ? 'MODEL 3310 READY' : 'ENTER *#06#', vw * 0.5, 158);
  }

  ctx.restore();
}

function createWoodDeskTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const base = ctx.createLinearGradient(0, 0, 512, 512);
  base.addColorStop(0, '#5a3a24');
  base.addColorStop(0.5, '#4c301d');
  base.addColorStop(1, '#3f2717');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plank seams
  ctx.fillStyle = 'rgba(20, 10, 4, 0.38)';
  for (let y = 64; y < 512; y += 64) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Organic wood grain striations
  for (let i = 0; i < 240; i++) {
    const y = (i / 240) * 512;
    const tone = i % 3 === 0 ? 'rgba(24, 12, 5, 0.16)' : 'rgba(138, 92, 56, 0.12)';
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 64; x <= 512; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 0.7) * 3.5);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 1.5);
  return tex;
}

function createKeycapTexture(mainLabel, subLabel = '') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 96);
  bg.addColorStop(0, '#eef2f6');
  bg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 96);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 122, 90);

  ctx.fillStyle = '#0f172a';
  ctx.textBaseline = 'middle';
  if (subLabel) {
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(mainLabel, 14, 49);
    ctx.font = '600 21px sans-serif';
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'right';
    ctx.fillText(subLabel, 114, 52);
  } else {
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mainLabel, 64, 50);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPhoneBadgeTexture(text, bgColor = '#cbd5e1', fgColor = '#0f172a') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = fgColor;
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawBlueprintSheet(ctx, w, h, solvedCount, activeTitle) {
  ctx.fillStyle = '#153459';
  ctx.fillRect(0, 0, w, h);

  // Fine blueprint grid
  ctx.strokeStyle = 'rgba(186, 222, 255, 0.14)';
  ctx.lineWidth = 1.2;
  for (let x = 24; x < w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 24; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(219, 238, 255, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Dashed target gear circles
  const circles = [
    [w * 0.25, h * 0.52, 56],
    [w * 0.52, h * 0.52, 76],
    [w * 0.80, h * 0.52, 62]
  ];
  circles.forEach(([cx, cy, r], idx) => {
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = idx < solvedCount ? 'rgba(251, 191, 36, 0.88)' : 'rgba(219, 238, 255, 0.48)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  ctx.fillStyle = 'rgba(235, 245, 255, 0.92)';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DRAFTING PAD · GEAR TRAIN NO. 1', 34, 52);

  ctx.textAlign = 'right';
  ctx.fillStyle = solvedCount >= 3 ? '#fde68a' : 'rgba(186, 222, 255, 0.85)';
  ctx.fillText(`${solvedCount} / 3 GEARS`, w - 34, 52);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(226, 241, 255, 0.82)';
  ctx.font = '600 17px monospace';
  ctx.fillText(activeTitle, w * 0.5, h - 34);
}

const PUZZLES = [
  {
    kicker: 'MATH 1 / 3 · QUICK CHECK',
    prompt: '12 × 8 + 4 = ?',
    choices: ['96', '100', '104', '112'],
    correct: '100',
    blueprintLabel: 'DRIVE GEAR · 12 TEETH'
  },
  {
    kicker: 'MATH 2 / 3 · DRAFTING ANGLES',
    prompt: 'Right triangle: 90° and 35°. Missing angle?',
    choices: ['45°', '55°', '65°', '75°'],
    correct: '55°',
    blueprintLabel: 'IDLER GEAR · 18 TEETH'
  },
  {
    kicker: 'MATH 3 / 3 · GEAR RATIO',
    prompt: '12-tooth gear turns a 24-tooth gear twice. Big gear turns?',
    choices: ['1 turn', '2 turns', '3 turns', '4 turns'],
    correct: '1 turn',
    blueprintLabel: 'OUTPUT GEAR · 24 TEETH'
  }
];

export function mountCuriousKidGame(container, { onStageChange, onComplete }) {
  let destroyed = false;
  const timers = new Set();
  const scheduleTimer = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  };

  container.innerHTML = `
    <div class="ck-wrap">
      <div class="ck-stage-bar">
        <span class="exp-micro-label" id="ck-kicker">BORROWED PHONE · 0 / 3 MENUS</span>
        <span class="shift-status" id="ck-status">Borrowing Tito’s phone</span>
      </div>
      <div id="ck-3d-mount"></div>
      <div id="ck-controls-mount"></div>
    </div>
  `;

  const kickerEl = container.querySelector('#ck-kicker');
  const statusEl = container.querySelector('#ck-status');
  const stageMount = container.querySelector('#ck-3d-mount');
  const controlsMount = container.querySelector('#ck-controls-mount');

  const stage = createMiniStage3D(stageMount, {
    fov: 38,
    bg: 0x110e0c,
    fogColor: 0x110e0c,
    fogDensity: 0.045,
    exposure: 1.12
  });

  // Warm lamp-lit wooden study table
  stage.scene.add(new THREE.HemisphereLight(0xf3d8b0, 0x1e1612, 0.72));

  const lampLight = new THREE.SpotLight(0xffcb82, 16, 12, Math.PI * 0.34, 0.55, 1.4);
  lampLight.position.set(-0.9, 2.35, 1.15);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.bias = -0.0005;
  stage.scene.add(lampLight);
  stage.scene.add(lampLight.target);

  const windowRim = new THREE.DirectionalLight(0xf97316, 0.85);
  windowRim.position.set(-2.5, 1.4, -1.6);
  stage.scene.add(windowRim);

  const blueprintFill = new THREE.PointLight(0x60a5fa, 0.9, 4.5);
  blueprintFill.position.set(1.25, 0.9, 0.25);
  stage.scene.add(blueprintFill);

  const tableMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.14, 3.6),
    new THREE.MeshStandardMaterial({ map: createWoodDeskTexture(), roughness: 0.74, metalness: 0.06 })
  );
  tableMesh.position.set(0.45, -0.07, 0);
  tableMesh.receiveShadow = true;
  stage.scene.add(tableMesh);

  // Subtle back study wall
  const wallMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x241c17, roughness: 0.94 })
  );
  wallMesh.position.set(0.45, 1.45, -1.55);
  wallMesh.receiveShadow = true;
  stage.scene.add(wallMesh);

  // Small closed notebook resting beside the phone on the left
  const sideNotebook = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.036, 0.74),
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.78 })
  );
  sideNotebook.position.set(-1.38, 0.018, 0.14);
  sideNotebook.rotation.y = 0.22;
  sideNotebook.castShadow = true;
  sideNotebook.receiveShadow = true;
  stage.scene.add(sideNotebook);

  const sidePages = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.024, 0.70),
    new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.9 })
  );
  sidePages.position.set(-1.37, 0.018, 0.14);
  sidePages.rotation.y = 0.22;
  stage.scene.add(sidePages);

  // =========================================================================
  // PROP 1 (Left x = -0.78): Iconic Navy-and-Silver 3310 Keypad Phone
  // =========================================================================
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-0.78, 0.42, 0.06);
  phoneGroup.rotation.set(-Math.PI * 0.34, 0.08, 0.0);
  stage.scene.add(phoneGroup);

  const phoneBody = new THREE.Mesh(
    createRoundedBoxGeometry(0.56, 1.24, 0.14, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x1b263b, roughness: 0.44, metalness: 0.18 })
  );
  phoneBody.castShadow = true;
  phoneBody.receiveShadow = true;
  phoneGroup.add(phoneBody);

  // Classic curved metallic silver faceplate
  const phoneFaceplate = new THREE.Mesh(
    createRoundedBoxGeometry(0.46, 0.62, 0.022, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.62 })
  );
  phoneFaceplate.position.set(0, 0.25, 0.086);
  phoneGroup.add(phoneFaceplate);

  // Dark charcoal recessed LCD surround
  const lcdBezel = new THREE.Mesh(
    createRoundedBoxGeometry(0.41, 0.315, 0.008, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.15 })
  );
  lcdBezel.position.set(0, 0.265, 0.105);
  phoneGroup.add(lcdBezel);

  // Three earpiece slits above the LCD
  [-0.028, 0, 0.028].forEach((offsetX) => {
    const slit = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.016, 0.006),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 })
    );
    slit.position.set(offsetX, 0.515, 0.106);
    phoneGroup.add(slit);
  });

  // Model badge strip above screen
  const modelStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.036),
    new THREE.MeshStandardMaterial({
      map: createPhoneBadgeTexture('3310', '#1e293b', '#e2e8f0'),
      roughness: 0.45
    })
  );
  modelStrip.position.set(0, 0.448, 0.106);
  phoneGroup.add(modelStrip);

  // Live CanvasTexture monochrome olive-green LCD (placed proud of bezel at z = 0.114)
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 320;
  lcdCanvas.height = 240;
  const lcdCtx = lcdCanvas.getContext('2d');
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;

  const lcdMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.37, 0.275),
    new THREE.MeshStandardMaterial({
      map: lcdTex,
      emissive: 0x9ec16b,
      emissiveMap: lcdTex,
      emissiveIntensity: 0.48,
      roughness: 0.28
    })
  );
  lcdMesh.position.set(0, 0.265, 0.114);
  phoneGroup.add(lcdMesh);

  // Classic Navi bar + Left C key + Right Up/Down key
  const naviMesh = new THREE.Mesh(
    createRoundedBoxGeometry(0.18, 0.062, 0.022, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.5 })
  );
  naviMesh.position.set(0, 0.038, 0.094);
  const naviFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15, 0.034),
    new THREE.MeshStandardMaterial({
      map: createPhoneBadgeTexture('───', '#2563eb', '#eff6ff'),
      roughness: 0.38
    })
  );
  naviFace.position.z = 0.0175;
  naviMesh.add(naviFace);
  phoneGroup.add(naviMesh);

  [
    { x: -0.155, label: 'C' },
    { x: 0.155, label: '▲ ▼' }
  ].forEach((soft) => {
    const keyMesh = new THREE.Mesh(
      createRoundedBoxGeometry(0.095, 0.056, 0.02, 0.018),
      new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.38, metalness: 0.25 })
    );
    keyMesh.position.set(soft.x, 0.032, 0.09);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.084, 0.046),
      new THREE.MeshStandardMaterial({
        map: createKeycapTexture(soft.label, ''),
        roughness: 0.42
      })
    );
    face.position.z = 0.016;
    keyMesh.add(face);
    phoneGroup.add(keyMesh);
  });

  // 3x4 tactile rubber keypad buttons with crisp printed legends
  const KEY_DEFS = [
    ['1', '∞'], ['2', 'abc'], ['3', 'def'],
    ['4', 'ghi'], ['5', 'jkl'], ['6', 'mno'],
    ['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz'],
    ['*', '+'], ['0', '␣'], ['#', '⇧']
  ];
  const keypadMeshes = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const [mainLabel, subLabel] = KEY_DEFS[r * 3 + c];
      const btnMesh = new THREE.Mesh(
        createRoundedBoxGeometry(0.125, 0.076, 0.024, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.24 })
      );
      btnMesh.position.set((c - 1) * 0.152, -0.105 - r * 0.112, 0.086);
      btnMesh.userData.baseZ = 0.086;

      const capFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.114, 0.066),
        new THREE.MeshStandardMaterial({
          map: createKeycapTexture(mainLabel, subLabel),
          roughness: 0.38,
          metalness: 0.08
        })
      );
      capFace.position.z = 0.019;
      btnMesh.add(capFace);

      phoneGroup.add(btnMesh);
      keypadMeshes.push(btnMesh);
    }
  }

  // Ground the phone cleanly above the wooden desktop (zero clipping)
  phoneGroup.updateMatrixWorld(true);
  const phoneBox = new THREE.Box3().setFromObject(phoneGroup);
  phoneGroup.position.y += 0.014 - phoneBox.min.y;
  phoneGroup.updateMatrixWorld(true);
  phoneBox.setFromObject(phoneGroup);

  const phoneCenter = new THREE.Vector3();
  phoneBox.getCenter(phoneCenter);

  // Small dark walnut cradle wedge supporting the phone on the desk
  const cradleBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.028, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.72 })
  );
  cradleBase.position.set(phoneCenter.x, 0.014, phoneCenter.z - 0.04);
  cradleBase.rotation.y = 0.08;
  cradleBase.castShadow = true;
  cradleBase.receiveShadow = true;
  stage.scene.add(cradleBase);

  // =========================================================================
  // PROP 2 (Right x = 1.25): Engineering Blueprint Pad & Meshing Brass Gears
  // =========================================================================
  const deskStageGroup = new THREE.Group();
  deskStageGroup.position.set(1.25, 0.0, 0.05);
  stage.scene.add(deskStageGroup);

  const bpCanvas = document.createElement('canvas');
  bpCanvas.width = 640;
  bpCanvas.height = 420;
  const bpCtx = bpCanvas.getContext('2d');
  const bpTex = new THREE.CanvasTexture(bpCanvas);
  bpTex.colorSpace = THREE.SRGBColorSpace;

  const bpMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.016, 1.15),
    new THREE.MeshStandardMaterial({ map: bpTex, roughness: 0.72, metalness: 0.04 })
  );
  bpMesh.position.y = 0.008;
  bpMesh.receiveShadow = true;
  deskStageGroup.add(bpMesh);

  // Brass pencil resting beside blueprint
  const pencil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 })
  );
  pencil.rotation.set(Math.PI * 0.5, 0, -0.26);
  pencil.position.set(-0.74, 0.032, 0.42);
  pencil.castShadow = true;
  deskStageGroup.add(pencil);

  // Three physical 3D steel pins + gears that drop & spin when solved
  const gearSpecs = [
    { x: -0.44, z: 0.03, teeth: 12, r: 0.22, color: 0xd8a657, ratio: 1.0 },
    { x: 0.03, z: 0.03, teeth: 18, r: 0.29, color: 0x94a3b8, ratio: -12 / 18 },
    { x: 0.51, z: 0.03, teeth: 24, r: 0.23, color: 0xb86b35, ratio: 12 / 24 }
  ];

  const gears = gearSpecs.map((spec) => {
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.038, 0.09, 16),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 })
    );
    pin.position.set(spec.x, 0.045, spec.z);
    pin.castShadow = true;
    deskStageGroup.add(pin);

    const gearMesh = createGearMesh(spec.teeth, spec.r, 0.055, spec.color);
    gearMesh.position.set(spec.x, 0.42, spec.z);
    gearMesh.visible = false;
    deskStageGroup.add(gearMesh);

    return { mesh: gearMesh, ratio: spec.ratio, active: false, dropY: 0.42 };
  });

  // =========================================================================
  // STATE & STAGE ORCHESTRATION
  // =========================================================================
  let currentStage = 'phone';
  let pulseKeyTimer = 0;

  const phoneState = {
    mode: 'ringtone',
    notes: [],
    calcLine: '10×4+5 = ?',
    secretLine: '_ _ _ _ _',
    secretSteps: 0,
    done: { ringtone: false, calc: false, secret: false },
    get exploredCount() {
      return Number(this.done.ringtone) + Number(this.done.calc) + Number(this.done.secret);
    }
  };

  let puzzleIdx = 0;
  let solvedGears = 0;
  let transitionLock = false;

  const redrawPhoneLcd = () => {
    drawPhoneLcd(lcdCtx, lcdCanvas.width, lcdCanvas.height, phoneState);
    lcdTex.needsUpdate = true;
  };

  const redrawBlueprint = () => {
    const label =
      solvedGears >= PUZZLES.length
        ? 'GEAR TRAIN ASSEMBLED · ALL SYSTEMS SYNCED'
        : PUZZLES[puzzleIdx].blueprintLabel;
    drawBlueprintSheet(bpCtx, bpCanvas.width, bpCanvas.height, solvedGears, label);
    bpTex.needsUpdate = true;
  };

  const pulsePhoneKey = (keyIdx) => {
    const k = keypadMeshes[keyIdx % keypadMeshes.length];
    if (k) k.position.z = k.userData.baseZ - 0.014;
    pulseKeyTimer = 0.14;
  };

  // Camera targets smoothly lerp between phone (left) and blueprint (right)
  const camPos = new THREE.Vector3(phoneCenter.x, phoneCenter.y + 1.02, phoneCenter.z + 1.38);
  const camLook = new THREE.Vector3(phoneCenter.x, phoneCenter.y + 0.01, phoneCenter.z);
  const camGoalPos = camPos.clone();
  const camGoalLook = camLook.clone();
  lampLight.target.position.copy(phoneCenter);

  stage.camera.position.copy(camPos);
  stage.camera.lookAt(camLook);

  stage.startLoop((dt, elapsed) => {
    camPos.lerp(camGoalPos, Math.min(1, dt * 4.2));
    camLook.lerp(camGoalLook, Math.min(1, dt * 4.2));
    stage.camera.position.copy(camPos);
    stage.camera.lookAt(camLook);

    if (currentStage === 'phone') {
      phoneGroup.rotation.y = 0.08 + Math.sin(elapsed * 1.3) * 0.03;
    }

    if (pulseKeyTimer > 0) {
      pulseKeyTimer -= dt;
      if (pulseKeyTimer <= 0) {
        keypadMeshes.forEach((k) => {
          k.position.z = k.userData.baseZ;
        });
      }
    }

    gears.forEach((g) => {
      if (!g.active) return;
      g.dropY += (0.018 - g.dropY) * Math.min(1, dt * 11);
      g.mesh.position.y = g.dropY;
      const speedScale = solvedGears >= 3 ? 2.15 : 1.35;
      g.mesh.rotation.y += dt * speedScale * g.ratio;
    });
  });

  // =========================================================================
  // STAGE 1: TITO'S BORROWED KEYPAD PHONE
  // =========================================================================
  const renderPhoneControls = () => {
    const count = phoneState.exploredCount;
    kickerEl.textContent = `BORROWED PHONE · ${count} / 3 MENUS`;
    statusEl.textContent = count >= 3 ? 'All 3 menus explored!' : 'Explore every menu';
    statusEl.classList.toggle('ready', count >= 3);

    let actionRowHtml = '';
    if (phoneState.mode === 'ringtone') {
      actionRowHtml = `
        <div class="ck-keypad-row">
          <button type="button" class="ck-key-btn" data-note="Mi" data-freq="659.25" data-k="0">♪ Mi (1)</button>
          <button type="button" class="ck-key-btn" data-note="Re" data-freq="587.33" data-k="1">♪ Re (2)</button>
          <button type="button" class="ck-key-btn" data-note="Sol" data-freq="783.99" data-k="2">♪ Sol (3)</button>
        </div>
      `;
    } else if (phoneState.mode === 'calc') {
      actionRowHtml = `
        <div class="ck-keypad-row">
          <button type="button" class="ck-key-btn" data-calc="40" data-k="3">40</button>
          <button type="button" class="ck-key-btn" data-calc="45" data-k="4">45</button>
          <button type="button" class="ck-key-btn" data-calc="50" data-k="5">50</button>
        </div>
      `;
    } else {
      actionRowHtml = `
        <div class="ck-keypad-row">
          <button type="button" class="ck-key-btn" data-secret="1" data-k="9">* #</button>
          <button type="button" class="ck-key-btn" data-secret="2" data-k="10">0 6</button>
          <button type="button" class="ck-key-btn" data-secret="3" data-k="11"># OK</button>
        </div>
      `;
    }

    controlsMount.innerHTML = `
      <div class="ck-deck">
        <div class="ck-phone-tabs">
          <button type="button" class="ck-feature-btn ${phoneState.mode === 'ringtone' ? 'active' : ''} ${phoneState.done.ringtone ? 'done' : ''}" data-mode="ringtone">
            1 · Ringtone ${phoneState.done.ringtone ? '✓' : ''}
          </button>
          <button type="button" class="ck-feature-btn ${phoneState.mode === 'calc' ? 'active' : ''} ${phoneState.done.calc ? 'done' : ''}" data-mode="calc">
            2 · Pocket Calc ${phoneState.done.calc ? '✓' : ''}
          </button>
          <button type="button" class="ck-feature-btn ${phoneState.mode === 'secret' ? 'active' : ''} ${phoneState.done.secret ? 'done' : ''}" data-mode="secret">
            3 · Secret *#06# ${phoneState.done.secret ? '✓' : ''}
          </button>
        </div>
        ${actionRowHtml}
        <p class="exp-whisper">Tap the classic menu buttons above. You never handed back a borrowed phone without checking every screen.</p>
      </div>
    `;

    const checkPhoneCompletion = () => {
      redrawPhoneLcd();
      if (phoneState.exploredCount >= 3 && !transitionLock) {
        transitionLock = true;
        kickerEl.textContent = 'BORROWED PHONE · 3 / 3 MENUS';
        statusEl.textContent = 'Every menu checked!';
        statusEl.classList.add('ready');
        sound.playChoiceChime();

        scheduleTimer(() => {
          transitionLock = false;
          enterMathBlueprintStage();
        }, 900);
      }
    };

    controlsMount.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (transitionLock) return;
        phoneState.mode = btn.dataset.mode;
        sound.playTone(980, 0.04, 'square', 0.035);
        redrawPhoneLcd();
        renderPhoneControls();
      });
    });

    controlsMount.querySelectorAll('[data-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (transitionLock) return;
        const note = btn.dataset.note;
        const freq = Number(btn.dataset.freq);
        pulsePhoneKey(Number(btn.dataset.k));
        sound.playTone(freq, 0.14, 'square', 0.055);
        if (!phoneState.notes.includes(note)) {
          phoneState.notes.push(note);
        }
        if (phoneState.notes.length >= 3) {
          phoneState.done.ringtone = true;
        }
        checkPhoneCompletion();
        if (phoneState.exploredCount < 3) renderPhoneControls();
      });
    });

    controlsMount.querySelectorAll('[data-calc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (transitionLock) return;
        const val = btn.dataset.calc;
        pulsePhoneKey(Number(btn.dataset.k));
        if (val === '45') {
          sound.playTone(1320, 0.12, 'square', 0.05);
          phoneState.calcLine = '10×4+5 = 45';
          phoneState.done.calc = true;
          checkPhoneCompletion();
          if (phoneState.exploredCount < 3) renderPhoneControls();
        } else {
          sound.playBlockClink();
          phoneState.calcLine = `TRY AGAIN (${val})`;
          redrawPhoneLcd();
        }
      });
    });

    controlsMount.querySelectorAll('[data-secret]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (transitionLock) return;
        const step = Number(btn.dataset.secret);
        pulsePhoneKey(Number(btn.dataset.k));
        sound.playTone(1040 + step * 140, 0.06, 'square', 0.04);
        if (step === phoneState.secretSteps + 1) {
          phoneState.secretSteps = step;
          if (step === 1) phoneState.secretLine = '*# _ _ _';
          if (step === 2) phoneState.secretLine = '*#06 _';
          if (step === 3) {
            phoneState.secretLine = '*#06# OK';
            phoneState.done.secret = true;
          }
          checkPhoneCompletion();
          if (phoneState.exploredCount < 3) renderPhoneControls();
        } else if (!phoneState.done.secret) {
          phoneState.secretSteps = step === 1 ? 1 : 0;
          phoneState.secretLine = step === 1 ? '*# _ _ _' : '_ _ _ _ _';
          redrawPhoneLcd();
        }
      });
    });
  };

  // =========================================================================
  // STAGE 2: CHILDHOOD MATH & BLUEPRINT GEARS
  // =========================================================================
  const enterMathBlueprintStage = () => {
    currentStage = 'gears';
    onStageChange?.('Math & First Blueprint');

    camGoalPos.set(1.25, 1.48, 1.38);
    camGoalLook.set(1.25, 0.04, 0.04);
    lampLight.target.position.set(1.25, 0, 0);

    redrawBlueprint();
    renderGearPuzzle();
  };

  const renderGearPuzzle = () => {
    const q = PUZZLES[puzzleIdx];
    kickerEl.textContent = q.kicker;
    statusEl.textContent = `${solvedGears} / ${PUZZLES.length} gears meshed`;
    statusEl.classList.toggle('ready', solvedGears >= PUZZLES.length);

    controlsMount.innerHTML = `
      <div class="ck-puzzle-card">
        <p class="ck-puzzle-prompt">${q.prompt}</p>
        <div class="ck-answer-grid">
          ${q.choices
            .map((c) => `<button type="button" class="ck-answer-btn" data-ans="${c}">${c}</button>`)
            .join('')}
        </div>
      </div>
    `;

    controlsMount.querySelectorAll('.ck-answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (transitionLock) return;
        const chosen = btn.dataset.ans;
        if (chosen !== q.correct) {
          btn.classList.add('wrong');
          btn.disabled = true;
          sound.playBlockClink();
          return;
        }

        transitionLock = true;
        btn.classList.add('correct');
        sound.playMarbleClack();
        sound.playChoiceChime();

        const gear = gears[puzzleIdx];
        if (gear) {
          gear.active = true;
          gear.dropY = 0.42;
          gear.mesh.position.y = 0.42;
          gear.mesh.visible = true;
        }

        solvedGears += 1;
        redrawBlueprint();
        statusEl.textContent = `${solvedGears} / ${PUZZLES.length} gears meshed`;
        statusEl.classList.add('ready');

        if (solvedGears >= PUZZLES.length) {
          blueprintFill.intensity = 1.9;
          sound.playBirthdayChime();
          kickerEl.textContent = 'FIRST BLUEPRINT COMPLETE';
          statusEl.textContent = 'All 3 gears running in sync';
          scheduleTimer(() => {
            onComplete?.();
          }, 1150);
        } else {
          scheduleTimer(() => {
            puzzleIdx += 1;
            transitionLock = false;
            redrawBlueprint();
            renderGearPuzzle();
          }, 680);
        }
      });
    });
  };

  redrawPhoneLcd();
  redrawBlueprint();
  renderPhoneControls();

  return () => {
    destroyed = true;
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
    stage.dispose();
  };
}
