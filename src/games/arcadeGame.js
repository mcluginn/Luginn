import * as THREE from 'three';
import { sound } from '../audio.js';
import { createMiniStage3D } from './miniStage3d.js';

function makeTiledFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e111a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#151926';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeRect(128, 128, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  return tex;
}

function makeArenaStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#242731';
  ctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const shade = 34 + ((row * 7 + col * 13) % 14);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 9})`;
      ctx.fillRect(col * 64 + 2, row * 64 + 2, 60, 60);
    }
  }
  ctx.strokeStyle = 'rgba(216, 166, 87, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 210, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTekkenSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#070914');
  g.addColorStop(0.45, '#1d1230');
  g.addColorStop(0.75, '#7c2d12');
  g.addColorStop(1, '#ea580c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDirtGroundTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d2219';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const r = 1 + (i % 3);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(214, 179, 138, 0.12)' : 'rgba(18, 13, 9, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makeMarbleSwirlTexture(baseHex, swirlHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = swirlHex;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-10, 18 + i * 24);
    ctx.bezierCurveTo(36, 4 + i * 24, 92, 42 + i * 18, 140, 14 + i * 24);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(42, 42, 16, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildArcadeToken() {
  const coin = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.006, 28),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.22 })
  );
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.0068, 24),
    new THREE.MeshStandardMaterial({ color: 0xd9a03b, metalness: 0.9, roughness: 0.24 })
  );
  coin.add(outer);
  coin.add(core);
  coin.rotation.x = Math.PI / 2;
  return coin;
}

// Hierarchical 3D Tekken-style articulated martial-arts fighter rig (+Z is local forward)
function buildTekkenFighterRig({ isP1 }) {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: isP1 ? 0xd99b72 : 0xe4ad84, roughness: 0.52 });
  const clothMat = new THREE.MeshStandardMaterial({
    color: isP1 ? 0x161922 : 0xf1f5f9,
    roughness: 0.68,
    metalness: 0.08
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isP1 ? 0x181c26 : 0x1e293b,
    roughness: 0.72
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isP1 ? 0xdc2626 : 0x2563eb,
    roughness: 0.35,
    metalness: 0.28
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: isP1 ? 0xb91c1c : 0x1d4ed8,
    roughness: 0.32,
    metalness: 0.18
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: isP1 ? 0x0b0e14 : 0x0f172a,
    roughness: 0.65
  });
  const metalStudMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.2 });

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.86, 0);
  root.add(pelvis);

  const hipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.22), pantsMat);
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  // Martial arts black belt + hanging knot tails
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.24), beltMat);
  belt.position.set(0, 0.075, 0);
  pelvis.add(belt);
  [-0.04, 0.04].forEach((bx, idx) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.22, 0.015), accentMat);
    tail.position.set(bx, -0.02, 0.125);
    tail.rotation.z = idx === 0 ? 0.18 : -0.18;
    pelvis.add(tail);
  });

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.10, 0);
  pelvis.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.24), isP1 ? skinMat : clothMat);
  chestMesh.position.set(0, 0.24, 0);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Sleeveless vest / gi lapels
  [-0.135, 0.135].forEach((lx) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.45, 0.255), isP1 ? clothMat : accentMat);
    lapel.position.set(lx, 0.24, 0);
    lapel.castShadow = true;
    torso.add(lapel);
  });

  // Head + Hair / Headband
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.50, 0);
  torso.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skinMat);
  neck.position.set(0, 0.03, 0);
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.23, 0.21), skinMat);
  head.position.set(0, 0.17, 0.01);
  head.castShadow = true;
  headPivot.add(head);

  if (isP1) {
    // Stylized Tekken spiky swept hair
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.45 });
    const hairCap = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.09, 0.22), hairMat);
    hairCap.position.set(0, 0.26, -0.01);
    headPivot.add(hairCap);
    for (let s = -2; s <= 2; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), hairMat);
      spike.position.set(s * 0.038, 0.31, -0.04 - Math.abs(s) * 0.01);
      spike.rotation.x = -0.58;
      spike.rotation.z = -s * 0.16;
      headPivot.add(spike);
    }
  } else {
    // Classic martial-arts hair + colored headband
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.5 });
    const hairCap = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.11, 0.22), hairMat);
    hairCap.position.set(0, 0.27, -0.01);
    headPivot.add(hairCap);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.216, 0.042, 0.224), accentMat);
    band.position.set(0, 0.235, 0.01);
    headPivot.add(band);
  }

  // Arms: +X = Left, -X = Right
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 0.43, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.27, 10), skinMat);
    upper.position.set(0, -0.13, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.24, 10), skinMat);
    fore.position.set(0, -0.11, 0);
    fore.castShadow = true;
    elbow.add(fore);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.105), gloveMat);
    glove.position.set(0, -0.25, 0.01);
    glove.castShadow = true;
    elbow.add(glove);

    const stud = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.025, 0.03), metalStudMat);
    stud.position.set(0, -0.22, 0.065);
    elbow.add(stud);

    return { shoulder, elbow, glove };
  };

  const lArm = makeArm(1);
  const rArm = makeArm(-1);

  // Legs: +X = Left, -X = Right
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.04, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.39, 12), pantsMat);
    thigh.position.set(0, -0.19, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.34, 0.045), accentMat);
    stripe.position.set(side * 0.068, -0.19, 0);
    hip.add(stripe);

    const knee = new THREE.Group();
    knee.position.set(0, -0.39, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.37, 12), pantsMat);
    shin.position.set(0, -0.18, 0);
    shin.castShadow = true;
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.18), beltMat);
    boot.position.set(0, -0.38, 0.04);
    boot.castShadow = true;
    knee.add(boot);

    return { hip, knee, boot };
  };

  const lLeg = makeLeg(1);
  const rLeg = makeLeg(-1);

  return {
    root,
    pelvis,
    torso,
    headPivot,
    lArm,
    rArm,
    lLeg,
    rLeg
  };
}

function setPoseTargets(rig, state, t, dirSign) {
  const b = Math.sin(t * 7.5);
  // Default martial-arts Mishima guard stance
  const target = {
    pelvisY: 0.86 + b * 0.015,
    pelvisRotY: 0,
    pelvisRotX: 0,
    torsoRotX: 0.08,
    torsoRotY: -0.34,
    lShX: -1.15,
    lShZ: 0.22,
    lElX: -1.35,
    rShX: -0.95,
    rShZ: -0.24,
    rElX: -1.45,
    lHipX: -0.18 + b * 0.03,
    lHipZ: 0.14,
    lKneeX: 0.34,
    rHipX: 0.16 - b * 0.03,
    rHipZ: -0.14,
    rKneeX: 0.28
  };

  if (state === 'walk') {
    const stride = Math.sin(t * 14);
    target.pelvisY = 0.85 + Math.abs(stride) * 0.025;
    target.lHipX = stride * 0.42;
    target.rHipX = -stride * 0.42;
    target.lKneeX = Math.max(0.15, -stride * 0.45 + 0.25);
    target.rKneeX = Math.max(0.15, stride * 0.45 + 0.25);
    target.lShX = -1.1 - stride * 0.22;
    target.rShX = -0.95 + stride * 0.22;
  } else if (state === 'guard') {
    target.pelvisY = 0.80;
    target.torsoRotX = 0.16;
    target.torsoRotY = -0.1;
    target.lShX = -1.55;
    target.lShZ = -0.25;
    target.lElX = -1.65;
    target.rShX = -1.55;
    target.rShZ = 0.25;
    target.rElX = -1.65;
    target.lHipX = -0.35;
    target.lKneeX = 0.62;
    target.rHipX = 0.15;
    target.rKneeX = 0.45;
  } else if (state === 'jab1') {
    target.torsoRotY = -0.58;
    target.lShX = -1.58;
    target.lShZ = 0.06;
    target.lElX = -0.08;
    target.rShX = -0.8;
    target.rElX = -1.6;
  } else if (state === 'jab2') {
    target.torsoRotY = 0.56;
    target.torsoRotX = 0.18;
    target.rShX = -1.62;
    target.rShZ = -0.05;
    target.rElX = -0.06;
    target.lShX = -0.95;
    target.lElX = -1.55;
  } else if (state === 'jab3') {
    target.pelvisY = 0.94;
    target.torsoRotY = 0.42;
    target.torsoRotX = -0.14;
    target.rShX = -2.35;
    target.rElX = -0.55;
    target.lHipX = -0.3;
    target.lKneeX = 0.45;
  } else if (state === 'kick') {
    // Full spinning roundhouse high kick
    target.pelvisY = 0.88;
    target.pelvisRotY = Math.PI * 1.45 * (1 - Math.min(1, t * 2.1));
    target.torsoRotY = 0.65;
    target.torsoRotX = -0.22;
    target.rHipX = -1.55;
    target.rHipZ = -0.38;
    target.rKneeX = 0.08;
    target.lKneeX = 0.22;
  } else if (state === 'sweep') {
    // Deep crouching low sweep kick
    target.pelvisY = 0.56;
    target.pelvisRotY = Math.PI * 1.2 * (1 - Math.min(1, t * 2.2));
    target.torsoRotX = 0.35;
    target.rHipX = -1.28;
    target.rHipZ = -0.45;
    target.rKneeX = 0.06;
    target.lHipX = -0.95;
    target.lKneeX = 1.45;
  } else if (state === 'electric') {
    // Electric Wind God Fist rising crouched thunder uppercut
    target.pelvisY = 0.92;
    target.torsoRotY = 0.52;
    target.torsoRotX = -0.24;
    target.rShX = -2.55;
    target.rShZ = -0.08;
    target.rElX = -0.42;
    target.lShX = -0.65;
    target.lElX = -1.35;
    target.lHipX = -0.45;
    target.lKneeX = 0.65;
  } else if (state === 'hitstun') {
    target.torsoRotX = -0.38;
    target.lShX = -0.5;
    target.rShX = -0.5;
    target.lElX = -0.7;
    target.rElX = -0.7;
  } else if (state === 'airborne') {
    target.pelvisRotX = -0.95;
    target.lHipX = -0.6;
    target.lKneeX = 0.9;
    target.rHipX = -0.45;
    target.rKneeX = 0.8;
    target.lShX = -2.2;
    target.rShX = -2.2;
  } else if (state === 'ko') {
    target.pelvisY = 0.16;
    target.pelvisRotX = -Math.PI * 0.48;
    target.lHipX = -0.1;
    target.rHipX = 0.15;
    target.lKneeX = 0.2;
    target.rKneeX = 0.25;
    target.lShX = -0.4;
    target.rShX = -0.6;
    target.lElX = -0.3;
    target.rElX = -0.3;
  } else if (state === 'victory') {
    target.pelvisY = 0.88;
    target.torsoRotY = 0.15;
    target.rShX = -2.45;
    target.rElX = -0.25;
    target.lShX = -0.5;
    target.lElX = -1.1;
  }

  return target;
}

function applyPoseLerp(rig, target, blend) {
  const L = (a, b) => a + (b - a) * blend;
  rig.pelvis.position.y = L(rig.pelvis.position.y, target.pelvisY);
  rig.pelvis.rotation.y = L(rig.pelvis.rotation.y, target.pelvisRotY);
  rig.pelvis.rotation.x = L(rig.pelvis.rotation.x, target.pelvisRotX);
  rig.torso.rotation.x = L(rig.torso.rotation.x, target.torsoRotX);
  rig.torso.rotation.y = L(rig.torso.rotation.y, target.torsoRotY);

  rig.lArm.shoulder.rotation.x = L(rig.lArm.shoulder.rotation.x, target.lShX);
  rig.lArm.shoulder.rotation.z = L(rig.lArm.shoulder.rotation.z, target.lShZ);
  rig.lArm.elbow.rotation.x = L(rig.lArm.elbow.rotation.x, target.lElX);

  rig.rArm.shoulder.rotation.x = L(rig.rArm.shoulder.rotation.x, target.rShX);
  rig.rArm.shoulder.rotation.z = L(rig.rArm.shoulder.rotation.z, target.rShZ);
  rig.rArm.elbow.rotation.x = L(rig.rArm.elbow.rotation.x, target.rElX);

  rig.lLeg.hip.rotation.x = L(rig.lLeg.hip.rotation.x, target.lHipX);
  rig.lLeg.hip.rotation.z = L(rig.lLeg.hip.rotation.z, target.lHipZ);
  rig.lLeg.knee.rotation.x = L(rig.lLeg.knee.rotation.x, target.lKneeX);

  rig.rLeg.hip.rotation.x = L(rig.rLeg.hip.rotation.x, target.rHipX);
  rig.rLeg.hip.rotation.z = L(rig.rLeg.hip.rotation.z, target.rHipZ);
  rig.rLeg.knee.rotation.x = L(rig.rLeg.knee.rotation.x, target.rKneeX);
}

export function mountArcadeGame(container, { onComplete }) {
  let activeCleanup = () => {};

  // STAGE 1: Coin-In Cabinet -> Zoom Into Full-3D Tekken Temple Arena
  const mountArcadeStage = () => {
    let phase = 'coin'; // coin -> wait -> zoom -> fight -> ko
    let coinAnimT = -1;
    let zoomProgress = 0;
    let timer = 99;
    let combo = 0;
    let comboDmg = 0;
    let comboResetT = 0;
    let hitStop = 0;
    let shake = 0;
    let slowMoScale = 1.0;
    let koDelayT = 0;

    const p1 = {
      x: -1.35,
      y: 0,
      vy: 0,
      vx: 0,
      hp: 100,
      trailHp: 100,
      guard: false,
      atk: null,
      cd: 0,
      stunT: 0,
      facing: 1,
      jabQueued: false
    };
    const p2 = {
      x: 1.35,
      y: 0,
      vy: 0,
      vx: 0,
      hp: 100,
      trailHp: 100,
      guard: false,
      atk: null,
      cd: 0,
      stunT: 0,
      facing: -1,
      aiTick: 0
    };
    const keysHeld = new Set();

    container.innerHTML = `
      <div class="exp-stack">
        <div class="game-top-meta">
          <span class="exp-micro-label" id="arc-header">TEKKEN · ARCADE</span>
          <span class="shift-status" id="arc-credit">CREDIT: 0</span>
        </div>
        <div id="arc-stage-mount" style="position:relative;"></div>
        <div id="arc-coin-bar">
          <button type="button" class="coin-slot-btn" id="btn-arc-coin" style="width:100%;">
            <span class="coin-disc">1P</span>
            <span>Drop Token &amp; Enter Arena</span>
          </button>
        </div>
        <div class="arcade-deck hidden" id="arc-deck">
          <div class="deck-dpad">
            <button type="button" class="deck-btn" data-act="left">◀</button>
            <button type="button" class="deck-btn" data-act="right">▶</button>
            <button type="button" class="deck-btn" data-act="guard">GUARD</button>
          </div>
          <div class="deck-btns tk-atk-grid">
            <button type="button" class="deck-btn atk-jab" data-act="jab">JAB×3</button>
            <button type="button" class="deck-btn atk-kick" data-act="kick">KICK</button>
            <button type="button" class="deck-btn atk-sweep" data-act="sweep">SWEEP</button>
            <button type="button" class="deck-btn atk-elec" data-act="electric">⚡ ELECTRIC</button>
          </div>
        </div>
        <p class="exp-whisper" id="arc-note">Drop a token into the cabinet to start Round 1.</p>
      </div>
    `;

    const mountEl = container.querySelector('#arc-stage-mount');
    const creditEl = container.querySelector('#arc-credit');
    const coinBar = container.querySelector('#arc-coin-bar');
    const coinBtn = container.querySelector('#btn-arc-coin');
    const deck = container.querySelector('#arc-deck');
    const noteEl = container.querySelector('#arc-note');

    const stage = createMiniStage3D(mountEl, {
      fov: 44,
      bg: 0x090b12,
      fogColor: 0x090b12,
      fogDensity: 0.055,
      hdrUrl: './assets/github/venice_sunset_1k.hdr',
      shadows: true,
      exposure: 1.15
    });

    // Tekken HUD Overlay inside stage.wrap (hidden until fight starts)
    const tkHud = document.createElement('div');
    tkHud.className = 'tk-hud hidden';
    tkHud.innerHTML = `
      <div>
        <div class="tk-top-bar">
          <div class="tk-fighter-col p1">
            <span class="tk-p-name">PLAYER 1 · CHALLENGER</span>
            <div class="tk-bar-slot">
              <div class="tk-bar-trail" id="tk-p1-trail" style="width:100%;"></div>
              <div class="tk-bar-fill" id="tk-p1-fill" style="width:100%;"></div>
            </div>
          </div>
          <div class="tk-timer" id="tk-timer">99</div>
          <div class="tk-fighter-col p2">
            <span class="tk-p-name">PLAYER 2 · RIVAL</span>
            <div class="tk-bar-slot">
              <div class="tk-bar-trail" id="tk-p2-trail" style="width:100%;"></div>
              <div class="tk-bar-fill" id="tk-p2-fill" style="width:100%;"></div>
            </div>
          </div>
        </div>
        <div class="tk-combo-box hidden" id="tk-combo-box">2 HITS</div>
      </div>
      <div class="tk-banner hidden" id="tk-banner">ROUND 1</div>
      <div></div>
    `;
    stage.wrap.appendChild(tkHud);

    const p1FillEl = tkHud.querySelector('#tk-p1-fill');
    const p1TrailEl = tkHud.querySelector('#tk-p1-trail');
    const p2FillEl = tkHud.querySelector('#tk-p2-fill');
    const p2TrailEl = tkHud.querySelector('#tk-p2-trail');
    const timerEl = tkHud.querySelector('#tk-timer');
    const comboEl = tkHud.querySelector('#tk-combo-box');
    const bannerEl = tkHud.querySelector('#tk-banner');

    const showBanner = (text, durationMs = 950) => {
      bannerEl.textContent = text;
      bannerEl.classList.remove('hidden');
      if (durationMs > 0) {
        setTimeout(() => {
          if (!stage.disposed && phase === 'fight') bannerEl.classList.add('hidden');
        }, durationMs);
      }
    };

    // ------------------------------------------------------------------
    // GROUP A: CABINET GROUP (Coin Insert + CRT Zoom Transition)
    // ------------------------------------------------------------------
    const cabinetGroup = new THREE.Group();
    stage.scene.add(cabinetGroup);

    const cabFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshStandardMaterial({ map: makeTiledFloorTexture(), roughness: 0.42, metalness: 0.15 })
    );
    cabFloor.rotation.x = -Math.PI / 2;
    cabFloor.receiveShadow = true;
    cabinetGroup.add(cabFloor);

    const cabWall = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 6),
      new THREE.MeshStandardMaterial({ color: 0x0b0e17, roughness: 0.9 })
    );
    cabWall.position.set(0, 3, -1.3);
    cabinetGroup.add(cabWall);

    const cabSpot = new THREE.SpotLight(0xfde68a, 4.8, 7, Math.PI * 0.34, 0.55, 1.4);
    cabSpot.position.set(0, 3.0, 1.1);
    cabSpot.castShadow = true;
    cabSpot.target.position.set(0, 1.0, 0.15);
    cabinetGroup.add(cabSpot);
    cabinetGroup.add(cabSpot.target);

    const crtCanvas = document.createElement('canvas');
    crtCanvas.width = 512;
    crtCanvas.height = 320;
    const crtCtx = crtCanvas.getContext('2d');
    const crtTex = new THREE.CanvasTexture(crtCanvas);
    crtTex.colorSpace = THREE.SRGBColorSpace;

    const crtOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.35),
      new THREE.MeshBasicMaterial({ map: crtTex })
    );
    crtOverlay.position.set(0, 1.24, 0.22);
    crtOverlay.rotation.set(-0.2, 0, 0);
    cabinetGroup.add(crtOverlay);

    const coinTargetPos = new THREE.Vector3(-0.075, 0.5, 0.362);
    const coinStartPos = new THREE.Vector3(-0.075, 0.58, 0.72);
    const coinProp = buildArcadeToken();
    coinProp.visible = false;
    cabinetGroup.add(coinProp);

    stage.loadGLB('./assets/blender/hero_arcade.glb', {
      targetHeight: 1.82,
      centerXZ: true,
      groundY: 0
    }).then((res) => {
      if (!res || stage.disposed) return;
      cabinetGroup.add(res.root);
      let crtMesh = null;
      let coinSlot1 = null;
      res.root.traverse((obj) => {
        if (!obj.isMesh) return;
        const n = obj.name || '';
        const wb = new THREE.Box3().setFromObject(obj);
        const wc = new THREE.Vector3();
        const ws = new THREE.Vector3();
        wb.getCenter(wc);
        wb.getSize(ws);
        if (n.includes('CRT_Screen')) {
          crtMesh = { obj, box: wb, center: wc, size: ws };
        } else if (n.includes('CoinSlot_1') || (n.includes('CoinSlot') && wc.x < 0)) {
          coinSlot1 = { center: wc };
        }
      });
      if (crtMesh) {
        crtOverlay.position.set(crtMesh.center.x, crtMesh.center.y, crtMesh.box.max.z + 0.008);
        crtOverlay.rotation.copy(crtMesh.obj.rotation);
        crtOverlay.geometry.dispose();
        crtOverlay.geometry = new THREE.PlaneGeometry(Math.max(0.45, crtMesh.size.x * 0.96), Math.max(0.3, crtMesh.size.y * 0.94));
      }
      if (coinSlot1) {
        coinTargetPos.copy(coinSlot1.center);
        coinStartPos.set(coinTargetPos.x, coinTargetPos.y + 0.08, coinTargetPos.z + 0.34);
      }
    });

    const drawCrtAttract = (elapsed) => {
      const g = crtCtx.createLinearGradient(0, 0, 0, 320);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(1, '#3b0764');
      crtCtx.fillStyle = g;
      crtCtx.fillRect(0, 0, 512, 320);

      crtCtx.textAlign = 'center';
      crtCtx.fillStyle = '#fde047';
      crtCtx.font = 'italic 900 44px system-ui, sans-serif';
      crtCtx.fillText('IRON FIST · 3D', 256, 118);

      crtCtx.fillStyle = phase === 'coin' ? (Math.sin(elapsed * 5) > 0 ? '#f8fafc' : '#94a3b8') : '#4ade80';
      crtCtx.font = '800 22px monospace';
      crtCtx.fillText(phase === 'coin' ? 'INSERT TOKEN' : 'PLAYER 2 READY · LOADING ARENA', 256, 204);
      crtTex.needsUpdate = true;
    };

    // ------------------------------------------------------------------
    // GROUP B: FULL-3D TEKKEN ROOFTOP TEMPLE ARENA
    // ------------------------------------------------------------------
    const arenaGroup = new THREE.Group();
    arenaGroup.visible = false;
    stage.scene.add(arenaGroup);

    const tkSky = new THREE.Mesh(
      new THREE.SphereGeometry(48, 24, 16),
      new THREE.MeshBasicMaterial({ map: makeTekkenSkyTexture(), side: THREE.BackSide, depthWrite: false })
    );
    arenaGroup.add(tkSky);

    arenaGroup.add(new THREE.HemisphereLight(0xfdba74, 0x1e293b, 0.72));

    const arenaSun = new THREE.DirectionalLight(0xfde68a, 2.5);
    arenaSun.position.set(-4.5, 6.2, 4.2);
    arenaSun.castShadow = true;
    arenaSun.shadow.mapSize.set(1024, 1024);
    arenaSun.shadow.camera.near = 0.5;
    arenaSun.shadow.camera.far = 20;
    arenaSun.shadow.camera.left = -5.5;
    arenaSun.shadow.camera.right = 5.5;
    arenaSun.shadow.camera.top = 5;
    arenaSun.shadow.camera.bottom = -2;
    arenaSun.shadow.bias = -0.0007;
    arenaGroup.add(arenaSun);

    const arenaMoonRim = new THREE.DirectionalLight(0x818cf8, 1.05);
    arenaMoonRim.position.set(4.5, 4.0, -5.0);
    arenaGroup.add(arenaMoonRim);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: makeArenaStoneTexture(),
      roughness: 0.78,
      metalness: 0.1
    });
    const arenaFloor = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, 0.36, 8), stoneMat);
    arenaFloor.position.set(0, -0.18, 0);
    arenaFloor.receiveShadow = true;
    arenaGroup.add(arenaFloor);

    // Decorative gold & crimson combat rings
    const goldInlay = new THREE.Mesh(
      new THREE.RingGeometry(2.65, 2.75, 48),
      new THREE.MeshStandardMaterial({ color: 0xd8a657, metalness: 0.85, roughness: 0.25 })
    );
    goldInlay.rotation.x = -Math.PI / 2;
    goldInlay.position.y = 0.006;
    arenaGroup.add(goldInlay);

    const innerInlay = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.21, 40),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 })
    );
    innerInlay.rotation.x = -Math.PI / 2;
    innerInlay.position.y = 0.006;
    arenaGroup.add(innerInlay);

    // 4 Corner Temple Stone Lantern Pillars + Distant Rooftops
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.85 });
    const lanternGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.2
    });
    [
      [-3.8, -3.0],
      [3.8, -3.0],
      [-4.6, 1.8],
      [4.6, 1.8]
    ].forEach(([px, pz], idx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, 0.32), pillarMat);
      col.position.set(px, 0.925, pz);
      col.castShadow = true;
      arenaGroup.add(col);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), lanternGlowMat);
      box.position.set(px, 2.02, pz);
      arenaGroup.add(box);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.18, 4), pillarMat);
      cap.position.set(px, 2.26, pz);
      cap.rotation.y = Math.PI / 4;
      arenaGroup.add(cap);
      if (idx < 2) {
        const lLight = new THREE.PointLight(0xf59e0b, 1.6, 6.5);
        lLight.position.set(px, 2.0, pz);
        arenaGroup.add(lLight);
      }
    });

    const bgPagodaMat = new THREE.MeshStandardMaterial({ color: 0x0b0d16, roughness: 0.95 });
    [-6.5, -2.2, 2.4, 6.8].forEach((bx, idx) => {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8 + (idx % 2) * 1.4, 2.2), bgPagodaMat);
      tw.position.set(bx, 1.2, -9.2);
      arenaGroup.add(tw);
    });

    // Articulated 3D Fighters
    const rigP1 = buildTekkenFighterRig({ isP1: true });
    rigP1.root.position.set(p1.x, 0, 0);
    rigP1.root.rotation.y = Math.PI / 2;
    arenaGroup.add(rigP1.root);

    const rigP2 = buildTekkenFighterRig({ isP1: false });
    rigP2.root.position.set(p2.x, 0, 0);
    rigP2.root.rotation.y = -Math.PI / 2;
    arenaGroup.add(rigP2.root);

    // 3D Impact Flash Light + Particle Sparks & Lightning Rings
    const impactLight = new THREE.PointLight(0x38bdf8, 0, 4.5);
    arenaGroup.add(impactLight);

    const fxItems = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.045, 0);
    const ringGeo = new THREE.TorusGeometry(0.28, 0.018, 8, 24);

    const spawnHitFX = (x, y, colHex, isElectric = false) => {
      impactLight.position.set(x, y, 0.35);
      impactLight.color.setHex(colHex);
      impactLight.intensity = isElectric ? 10 : 5.5;

      const count = isElectric ? 14 : 8;
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(
          sparkGeo,
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? colHex : 0xffffff, transparent: true, opacity: 1 })
        );
        m.position.set(x, y, (Math.random() - 0.5) * 0.2);
        arenaGroup.add(m);
        const ang = (i / count) * Math.PI * 2;
        const spd = (isElectric ? 4.2 : 2.6) + Math.random() * 1.8;
        fxItems.push({
          mesh: m,
          vel: new THREE.Vector3(Math.cos(ang) * spd, Math.sin(ang) * spd + 0.8, (Math.random() - 0.5) * 2.2),
          life: isElectric ? 0.42 : 0.28,
          maxLife: isElectric ? 0.42 : 0.28,
          isRing: false
        });
      }

      if (isElectric) {
        for (let r = 0; r < 2; r++) {
          const ring = new THREE.Mesh(
            ringGeo,
            new THREE.MeshBasicMaterial({ color: r === 0 ? 0x38bdf8 : 0xfef08a, transparent: true, opacity: 0.95 })
          );
          ring.position.set(x, y, 0);
          ring.rotation.y = r === 0 ? Math.PI / 2 : 0;
          arenaGroup.add(ring);
          fxItems.push({
            mesh: ring,
            vel: new THREE.Vector3(),
            life: 0.32,
            maxLife: 0.32,
            isRing: true
          });
        }
      }
    };

    const MOVE_DEF = {
      jab1: { dur: 0.26, hitAt: 0.14, cd: 0.28, reach: 1.05, dmg: 7, sparkY: 1.32, high: true, blockBreak: false },
      jab2: { dur: 0.28, hitAt: 0.15, cd: 0.30, reach: 1.12, dmg: 9, sparkY: 1.32, high: true, blockBreak: false },
      jab3: { dur: 0.34, hitAt: 0.17, cd: 0.40, reach: 1.15, dmg: 14, sparkY: 1.42, high: true, blockBreak: false, launch: 2.8 },
      kick: { dur: 0.40, hitAt: 0.18, cd: 0.44, reach: 1.24, dmg: 15, sparkY: 1.26, high: true, blockBreak: false },
      sweep: { dur: 0.42, hitAt: 0.19, cd: 0.46, reach: 1.22, dmg: 12, sparkY: 0.32, high: false, blockBreak: true },
      electric: { dur: 0.46, hitAt: 0.18, cd: 0.56, reach: 1.28, dmg: 22, sparkY: 1.38, high: true, blockBreak: true, launch: 5.1, electric: true }
    };

    const triggerMove = (who, kind) => {
      if (phase !== 'fight' || who.stunT > 0 || who.y > 0.08) return;

      // Support 3-hit Jab chain if pressing Jab during an existing jab!
      if (kind === 'jab') {
        if (who.atk && (who.atk.kind === 'jab1' || who.atk.kind === 'jab2')) {
          who.jabQueued = true;
          return;
        }
        if (who.cd > 0) return;
        kind = 'jab1';
      } else if (who.cd > 0) {
        return;
      }

      const def = MOVE_DEF[kind];
      if (!def) return;
      who.atk = { kind, elapsed: 0, hitDone: false, def };
      who.cd = def.cd;
      who.jabQueued = false;

      if (kind === 'electric') {
        who.x += who.facing * 0.28;
      }
    };

    const bindHold = (btn, key) => {
      const down = (e) => {
        e.preventDefault();
        keysHeld.add(key);
        if (key === 'jab' || key === 'kick' || key === 'sweep' || key === 'electric') {
          triggerMove(p1, key);
        }
      };
      const up = () => keysHeld.delete(key);
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    };
    deck.querySelectorAll('.deck-btn').forEach((b) => bindHold(b, b.dataset.act));

    const onKeyDown = (e) => {
      if (phase !== 'fight' || e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'arrowleft') keysHeld.add('left');
      else if (k === 'd' || k === 'arrowright') keysHeld.add('right');
      else if (k === 's' || k === 'arrowdown') keysHeld.add('guard');
      else if (k === 'j') triggerMove(p1, 'jab');
      else if (k === 'k') triggerMove(p1, 'kick');
      else if (k === 'u') triggerMove(p1, 'sweep');
      else if (k === 'l' || k === ' ') {
        e.preventDefault();
        triggerMove(p1, 'electric');
      }
    };
    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'arrowleft') keysHeld.delete('left');
      else if (k === 'd' || k === 'arrowright') keysHeld.delete('right');
      else if (k === 's' || k === 'arrowdown') keysHeld.delete('guard');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    coinBtn.addEventListener('click', () => {
      if (phase !== 'coin') return;
      phase = 'wait';
      coinAnimT = 0;
      coinProp.visible = true;
      sound.playCoinInsert();
      creditEl.textContent = 'CREDIT: 1';
      creditEl.classList.add('ready');
      coinBtn.disabled = true;
      noteEl.textContent = 'Stepping into the 3D arena...';

      setTimeout(() => {
        if (!container.isConnected || stage.disposed) return;
        phase = 'zoom';
        zoomProgress = 0;
        sound.playChoiceChime();
      }, 780);
    });

    const camPosCurr = new THREE.Vector3(0.16, 1.02, 1.55);
    const camLookCurr = new THREE.Vector3(0, 0.94, 0.16);
    stage.camera.position.copy(camPosCurr);
    stage.camera.lookAt(camLookCurr);

    const resolveFighterAttack = (att, defFighter, isPlayerAttacker) => {
      if (!att.atk) return;
      const move = att.atk.def;
      if (!att.atk.hitDone && att.atk.elapsed >= move.hitAt) {
        att.atk.hitDone = true;
        const dist = Math.abs(att.x - defFighter.x);
        if (dist <= move.reach) {
          const blocked = defFighter.guard && move.high && !move.blockBreak && defFighter.y < 0.1;
          const strikeX = (att.x + defFighter.x) * 0.5;

          if (blocked) {
            defFighter.hp = Math.max(isPlayerAttacker ? 0 : 14, defFighter.hp - 2);
            defFighter.x = THREE.MathUtils.clamp(defFighter.x + att.facing * 0.22, -3.8, 3.8);
            sound.playBlockClink();
            spawnHitFX(strikeX, move.sparkY, 0x38bdf8, false);
          } else {
            defFighter.hp = Math.max(isPlayerAttacker ? 0 : 14, defFighter.hp - move.dmg);
            defFighter.x = THREE.MathUtils.clamp(defFighter.x + att.facing * (move.electric ? 0.55 : 0.34), -3.8, 3.8);
            defFighter.stunT = 0.26;
            if (move.launch && defFighter.y <= 0.15) {
              defFighter.vy = move.launch;
            } else if (defFighter.y > 0.15) {
              defFighter.vy = Math.max(defFighter.vy, 2.4); // Air juggle extend!
            }

            if (isPlayerAttacker) {
              combo += 1;
              comboDmg += move.dmg;
              comboResetT = 1.65;
              comboEl.textContent = move.electric
                ? `ELECTRIC! · ${combo} HIT`
                : `${combo} HIT${combo > 1 ? 'S' : ''} · ${comboDmg} DMG`;
              comboEl.classList.remove('hidden');
            } else {
              combo = 0;
              comboDmg = 0;
              comboEl.classList.add('hidden');
            }

            hitStop = move.electric ? 0.085 : 0.045;
            shake = move.electric ? 0.22 : 0.11;
            if (move.electric) sound.playElectricHit();
            else sound.playArcadeHit(att.atk.kind === 'kick' || att.atk.kind === 'jab3');

            spawnHitFX(
              strikeX,
              move.sparkY + defFighter.y * 0.4,
              move.electric ? 0x38bdf8 : isPlayerAttacker ? 0xfde047 : 0xfb7185,
              Boolean(move.electric)
            );
          }
        }
      }
    };

    stage.startLoop((rawDt, elapsed) => {
      if (phase === 'coin' || phase === 'wait') {
        drawCrtAttract(elapsed);
        if (coinAnimT >= 0 && coinAnimT < 1) {
          coinAnimT = Math.min(1, coinAnimT + rawDt * 1.65);
          coinProp.position.lerpVectors(coinStartPos, coinTargetPos, coinAnimT);
          coinProp.position.y += Math.sin(coinAnimT * Math.PI) * 0.08;
          coinProp.rotation.z += rawDt * 12;
          if (coinAnimT >= 1) coinProp.visible = false;
        }
        camPosCurr.lerp(new THREE.Vector3(0.14, 1.04, 1.48), Math.min(1, rawDt * 3.5));
        camLookCurr.lerp(new THREE.Vector3(0, 0.96, 0.18), Math.min(1, rawDt * 3.5));
        stage.camera.position.copy(camPosCurr);
        stage.camera.lookAt(camLookCurr);
        return;
      }

      if (phase === 'zoom') {
        drawCrtAttract(elapsed);
        zoomProgress = Math.min(1, zoomProgress + rawDt * 1.45);
        const crtWorld = crtOverlay.position.clone();
        const zoomTarget = new THREE.Vector3(crtWorld.x, crtWorld.y + 0.02, crtWorld.z + 0.22);
        stage.camera.position.lerpVectors(new THREE.Vector3(0.14, 1.04, 1.48), zoomTarget, zoomProgress);
        stage.camera.lookAt(crtWorld);
        if (zoomProgress >= 1) {
          phase = 'fight';
          cabinetGroup.visible = false;
          arenaGroup.visible = true;
          stage.scene.background = new THREE.Color(0x160d1f);
          stage.scene.fog = new THREE.FogExp2(0x1b1026, 0.024);
          coinBar.classList.add('hidden');
          deck.classList.remove('hidden');
          tkHud.classList.remove('hidden');
          showBanner('ROUND 1 · FIGHT!', 1100);
          noteEl.textContent = 'A/D move · S guard · J Jab×3 · K Kick · U Sweep · L/Space Electric!';
          camPosCurr.set(0, 1.65, 4.75);
          camLookCurr.set(0, 1.08, 0);
        }
        return;
      }

      // Full-3D Tekken Arena Tick
      const dt = rawDt * slowMoScale;
      impactLight.intensity = Math.max(0, impactLight.intensity - rawDt * 28);

      // Trail HP bar smooth drain
      p1.trailHp += (p1.hp - p1.trailHp) * Math.min(1, rawDt * 4.5);
      p2.trailHp += (p2.hp - p2.trailHp) * Math.min(1, rawDt * 4.5);
      p1FillEl.style.width = `${p1.hp}%`;
      p1TrailEl.style.width = `${p1.trailHp}%`;
      p2FillEl.style.width = `${p2.hp}%`;
      p2TrailEl.style.width = `${p2.trailHp}%`;

      if (comboResetT > 0) {
        comboResetT -= rawDt;
        if (comboResetT <= 0) {
          combo = 0;
          comboDmg = 0;
          comboEl.classList.add('hidden');
        }
      }

      if (hitStop > 0) {
        hitStop -= rawDt;
      } else if (phase === 'fight') {
        timer = Math.max(1, timer - dt * 0.55);
        timerEl.textContent = String(Math.ceil(timer));

        // Update vertical juggle physics
        [p1, p2].forEach((f) => {
          if (f.cd > 0) f.cd = Math.max(0, f.cd - dt);
          if (f.stunT > 0) f.stunT = Math.max(0, f.stunT - dt);
          if (f.y > 0 || f.vy !== 0) {
            f.vy -= 14.5 * dt;
            f.y += f.vy * dt;
            if (f.y <= 0) {
              f.y = 0;
              f.vy = 0;
            }
          }
        });

        // Player 1 Control
        p1.facing = p2.x >= p1.x ? 1 : -1;
        p1.guard = keysHeld.has('guard') && !p1.atk && p1.stunT <= 0 && p1.y <= 0.05;
        if (!p1.atk && !p1.guard && p1.stunT <= 0 && p1.y <= 0.05) {
          p1.vx = (keysHeld.has('right') ? 2.8 : 0) - (keysHeld.has('left') ? 2.8 : 0);
          p1.x = THREE.MathUtils.clamp(p1.x + p1.vx * dt, -3.8, 3.8);
        } else {
          p1.vx = 0;
        }

        if (p1.atk) {
          p1.atk.elapsed += dt;
          resolveFighterAttack(p1, p2, true);
          if (p1.atk.elapsed >= p1.atk.def.dur) {
            const nextJab =
              p1.jabQueued && (p1.atk.kind === 'jab1' || p1.atk.kind === 'jab2')
                ? p1.atk.kind === 'jab1'
                  ? 'jab2'
                  : 'jab3'
                : null;
            p1.atk = null;
            if (nextJab) {
              p1.cd = 0;
              p1.atk = { kind: nextJab, elapsed: 0, hitDone: false, def: MOVE_DEF[nextJab] };
              p1.cd = MOVE_DEF[nextJab].cd;
              p1.jabQueued = false;
            }
          }
        }

        // Player 2 Fun Tekken AI
        p2.facing = p1.x >= p2.x ? 1 : -1;
        const dist = Math.abs(p2.x - p1.x);
        p2.aiTick += dt;
        const aiCycle = Math.floor(p2.aiTick * 1.4) % 7;
        p2.guard = !p2.atk && p2.stunT <= 0 && p2.y <= 0.05 && dist < 1.35 && aiCycle === 5;
        p2.vx = 0;
        if (!p2.atk && !p2.guard && p2.stunT <= 0 && p2.y <= 0.05) {
          if (dist > 1.05) {
            p2.vx = p2.facing * 1.65;
            p2.x = THREE.MathUtils.clamp(p2.x + p2.vx * dt, -3.8, 3.8);
          } else if (p2.cd <= 0 && Math.random() < dt * 1.45) {
            const roll = Math.random();
            triggerMove(p2, roll < 0.55 ? 'jab' : roll < 0.85 ? 'kick' : 'sweep');
          }
        }
        if (p2.atk) {
          p2.atk.elapsed += dt;
          resolveFighterAttack(p2, p1, false);
          if (p2.atk.elapsed >= p2.atk.def.dur) p2.atk = null;
        }

        // Soft body separation so fighters never walk right through each other
        const minSep = 0.62;
        const dx = p2.x - p1.x;
        if (Math.abs(dx) < minSep) {
          const push = (minSep - Math.abs(dx)) * 0.5;
          const dir = dx >= 0 ? 1 : -1;
          p1.x = THREE.MathUtils.clamp(p1.x - dir * push, -3.8, 3.8);
          p2.x = THREE.MathUtils.clamp(p2.x + dir * push, -3.8, 3.8);
        }

        if (p2.hp <= 0) {
          phase = 'ko';
          slowMoScale = 0.28;
          koDelayT = 0;
          sound.playArcadeKO();
          deck.classList.add('hidden');
          showBanner('K.O.!!', 0);
          noteEl.textContent = 'K.O.! Then after the arcade, everyone drifted back to the street.';
        }
      } else if (phase === 'ko') {
        koDelayT += rawDt;
        if (p2.y > 0 || p2.vy !== 0) {
          p2.vy -= 14.5 * dt;
          p2.y = Math.max(0, p2.y + p2.vy * dt);
          if (p2.y === 0) p2.vy = 0;
        }
        if (koDelayT >= 2.05) {
          phase = 'done';
          cleanupArcade();
          mountJolenStage();
          return;
        }
      }

      // Sync 3D fighter positions & articulated joint poses
      const getStateName = (f, isLoser) => {
        if (phase === 'ko') return isLoser ? 'ko' : 'victory';
        if (f.y > 0.08) return 'airborne';
        if (f.stunT > 0) return 'hitstun';
        if (f.atk) return f.atk.kind;
        if (f.guard) return 'guard';
        if (Math.abs(f.vx) > 0.1) return 'walk';
        return 'idle';
      };

      const s1 = getStateName(p1, false);
      const s2 = getStateName(p2, true);
      rigP1.root.position.set(p1.x, p1.y, 0);
      rigP1.root.rotation.y = p1.facing > 0 ? Math.PI / 2 : -Math.PI / 2;
      applyPoseLerp(rigP1, setPoseTargets(rigP1, s1, p1.atk ? p1.atk.elapsed : elapsed, p1.facing), Math.min(1, rawDt * (p1.atk ? 19 : 11)));

      rigP2.root.position.set(p2.x, p2.y, 0);
      rigP2.root.rotation.y = p2.facing > 0 ? Math.PI / 2 : -Math.PI / 2;
      applyPoseLerp(rigP2, setPoseTargets(rigP2, s2, p2.atk ? p2.atk.elapsed : elapsed, p2.facing), Math.min(1, rawDt * (p2.atk ? 19 : 11)));

      // Update 3D hit sparks & electric rings
      for (let i = fxItems.length - 1; i >= 0; i--) {
        const fx = fxItems[i];
        fx.life -= rawDt;
        const ratio = Math.max(0, fx.life / fx.maxLife);
        if (fx.isRing) {
          const s = 1 + (1 - ratio) * 2.2;
          fx.mesh.scale.setScalar(s);
          fx.mesh.material.opacity = ratio;
        } else {
          fx.vel.y -= 7.5 * rawDt;
          fx.mesh.position.addScaledVector(fx.vel, rawDt);
          fx.mesh.rotation.x += rawDt * 12;
          fx.mesh.rotation.y += rawDt * 10;
          fx.mesh.material.opacity = ratio;
        }
        if (fx.life <= 0) {
          arenaGroup.remove(fx.mesh);
          fx.mesh.material.dispose();
          fxItems.splice(i, 1);
        }
      }

      // Dynamic Tekken camera tracking midpoint + impact micro-shake + KO zoom
      const midX = (p1.x + p2.x) * 0.5;
      const sep = Math.abs(p1.x - p2.x);
      let camTargetPos;
      let camTargetLook;
      if (phase === 'ko') {
        camTargetPos = new THREE.Vector3(midX + 0.65, 1.45, 3.15);
        camTargetLook = new THREE.Vector3(p2.x * 0.6 + p1.x * 0.4, 0.72, 0);
      } else {
        camTargetPos = new THREE.Vector3(midX, 1.62, 3.9 + sep * 0.55);
        camTargetLook = new THREE.Vector3(midX, 1.04 + Math.max(p1.y, p2.y) * 0.35, 0);
      }

      camPosCurr.lerp(camTargetPos, Math.min(1, rawDt * 5.2));
      camLookCurr.lerp(camTargetLook, Math.min(1, rawDt * 6.0));
      stage.camera.position.copy(camPosCurr);

      if (shake > 0) {
        stage.camera.position.x += (Math.random() - 0.5) * shake;
        stage.camera.position.y += (Math.random() - 0.5) * shake;
        shake = Math.max(0, shake - rawDt * 1.4);
      }
      stage.camera.lookAt(camLookCurr);
    });

    const cleanupArcade = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      stage.dispose();
    };
    activeCleanup = cleanupArcade;
  };

  // STAGE 2: 3D Street Jolen (Glass Marbles & Seasonal Chalk Circle)
  const mountJolenStage = () => {
    container.innerHTML = `
      <div class="exp-stack">
        <div class="game-top-meta">
          <span class="exp-micro-label">STREET SEASONS · JOLEN</span>
          <span class="shift-status" id="jolen-score">KNOCK OUT 1 MARBLE</span>
        </div>
        <div id="jolen-stage-mount"></div>
        <p class="exp-whisper" id="jolen-note">Pull back from the white pato marble and flick it into the ring.</p>
        <button type="button" class="btn-primary hidden" id="btn-jolen-done">Step Back</button>
      </div>
    `;

    const mountEl = container.querySelector('#jolen-stage-mount');
    const scoreEl = container.querySelector('#jolen-score');
    const noteEl = container.querySelector('#jolen-note');
    const doneBtn = container.querySelector('#btn-jolen-done');

    const stage = createMiniStage3D(mountEl, {
      fov: 40,
      bg: 0x1b1514,
      fogColor: 0x1b1514,
      fogDensity: 0.045,
      hdrUrl: './assets/github/venice_sunset_1k.hdr',
      shadows: true,
      exposure: 1.12
    });

    stage.camera.position.set(0, 1.78, 1.98);
    stage.camera.lookAt(0, 0, 0.08);

    stage.scene.add(new THREE.HemisphereLight(0xfde68a, 0x261d18, 0.7));
    const sun = new THREE.DirectionalLight(0xfdba74, 2.3);
    sun.position.set(-2.8, 3.8, 2.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 12;
    sun.shadow.camera.left = -2.4;
    sun.shadow.camera.right = 2.4;
    sun.shadow.camera.top = 2.4;
    sun.shadow.camera.bottom = -2.4;
    sun.shadow.bias = -0.0008;
    stage.scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshStandardMaterial({ map: makeDirtGroundTexture(), roughness: 0.94, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    stage.scene.add(ground);

    const RING_Z = -0.25;
    const RING_R = 0.65;
    const chalkRing = new THREE.Mesh(
      new THREE.RingGeometry(RING_R - 0.022, RING_R + 0.022, 64),
      new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.92, transparent: true, opacity: 0.78 })
    );
    chalkRing.rotation.x = -Math.PI / 2;
    chalkRing.position.set(0, 0.005, RING_Z);
    chalkRing.receiveShadow = true;
    stage.scene.add(chalkRing);

    stage.loadGLB('./assets/blender/hero_street_games.glb', {
      targetHeight: 0.42,
      centerXZ: true,
      groundY: 0,
      rotY: 0.45
    }).then((res) => {
      if (!res || stage.disposed) return;
      res.root.position.x = -1.25;
      res.root.position.z = -0.95;
      stage.scene.add(res.root);
    });

    const specs = [
      { shooter: true, x: 0, z: 0.92, r: 0.088, base: '#f8fafc', swirl: '#94a3b8' },
      { shooter: false, x: -0.2, z: -0.32, r: 0.082, base: '#0284c7', swirl: '#bae6fd' },
      { shooter: false, x: 0.18, z: -0.36, r: 0.082, base: '#16a34a', swirl: '#bbf7d0' },
      { shooter: false, x: -0.02, z: -0.14, r: 0.082, base: '#d97706', swirl: '#fef08a' },
      { shooter: false, x: 0.04, z: -0.44, r: 0.082, base: '#e11d48', swirl: '#fecdd3' }
    ];

    const marbles = specs.map((sp) => {
      const mat = new THREE.MeshPhysicalMaterial({
        map: makeMarbleSwirlTexture(sp.base, sp.swirl),
        roughness: 0.06,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(sp.r, 28, 22), mat);
      mesh.position.set(sp.x, sp.r, sp.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      stage.scene.add(mesh);
      return {
        mesh,
        x: sp.x,
        z: sp.z,
        vx: 0,
        vz: 0,
        r: sp.r,
        shooter: sp.shooter
      };
    });

    const aimPts = [new THREE.Vector3(), new THREE.Vector3()];
    const aimGeo = new THREE.BufferGeometry().setFromPoints(aimPts);
    const aimLine = new THREE.Line(
      aimGeo,
      new THREE.LineBasicMaterial({ color: 0xf1dca7, transparent: true, opacity: 0.85 })
    );
    aimLine.visible = false;
    stage.scene.add(aimLine);

    const aimArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.11, 12),
      new THREE.MeshBasicMaterial({ color: 0xd8a657 })
    );
    aimArrow.rotation.x = Math.PI / 2;
    aimArrow.visible = false;
    stage.scene.add(aimArrow);

    const goldRing = new THREE.Mesh(
      new THREE.RingGeometry(0.11, 0.14, 32),
      new THREE.MeshBasicMaterial({ color: 0xd8a657, side: THREE.DoubleSide })
    );
    goldRing.rotation.x = -Math.PI / 2;
    goldRing.visible = false;
    stage.scene.add(goldRing);

    const sparks = [];
    const sparkGeo = new THREE.SphereGeometry(0.015, 6, 6);
    const spawnClackSparks = (x, z) => {
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(
          sparkGeo,
          new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.9 })
        );
        m.position.set(x, 0.08, z);
        stage.scene.add(m);
        const a = (i / 6) * Math.PI * 2;
        sparks.push({ mesh: m, vx: Math.cos(a) * 1.1, vy: 0.8 + Math.random() * 0.6, vz: Math.sin(a) * 1.1, life: 0.38 });
      }
    };

    let drag = null;
    let won = false;
    const anyMoving = () => marbles.some((m) => Math.hypot(m.vx, m.vz) > 0.04);

    const onDown = (e) => {
      if (anyMoving() || won) return;
      const pt = stage.raycastGroundPlane(e.clientX, e.clientY, 0);
      if (!pt) return;
      e.preventDefault();
      try {
        stage.wrap.setPointerCapture(e.pointerId);
      } catch {}
      drag = { id: e.pointerId, start: pt.clone(), curr: pt.clone() };
    };

    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const pt = stage.raycastGroundPlane(e.clientX, e.clientY, 0);
      if (!pt) return;
      drag.curr.copy(pt);
      const dx = drag.start.x - drag.curr.x;
      const dz = drag.start.z - drag.curr.z;
      const len = Math.hypot(dx, dz);
      const s = marbles[0];
      if (len < 0.08) {
        aimLine.visible = false;
        aimArrow.visible = false;
        s.mesh.position.set(s.x, s.r, s.z);
        return;
      }

      const clampedLen = Math.min(0.95, len);
      const ux = dx / len;
      const uz = dz / len;
      s.mesh.position.set(s.x - ux * clampedLen * 0.14, s.r, s.z - uz * clampedLen * 0.14);

      const posAttr = aimGeo.attributes.position;
      posAttr.setXYZ(0, s.x, 0.025, s.z);
      posAttr.setXYZ(1, s.x + ux * (0.35 + clampedLen * 0.85), 0.025, s.z + uz * (0.35 + clampedLen * 0.85));
      posAttr.needsUpdate = true;
      aimLine.visible = true;

      aimArrow.visible = true;
      aimArrow.position.set(s.x + ux * (0.35 + clampedLen * 0.85), 0.03, s.z + uz * (0.35 + clampedLen * 0.85));
      aimArrow.rotation.set(0, Math.atan2(ux, uz), 0);
      aimArrow.rotateX(Math.PI / 2);
    };

    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = drag.start.x - drag.curr.x;
      const dz = drag.start.z - drag.curr.z;
      drag = null;
      aimLine.visible = false;
      aimArrow.visible = false;
      const len = Math.hypot(dx, dz);
      const s = marbles[0];
      s.mesh.position.set(s.x, s.r, s.z);
      if (len < 0.08) return;

      const power = THREE.MathUtils.clamp(len * 4.4, 1.4, 4.9);
      s.vx = (dx / len) * power;
      s.vz = (dz / len) * power;
      sound.playClick();
    };

    stage.wrap.addEventListener('pointerdown', onDown);
    stage.wrap.addEventListener('pointermove', onMove);
    stage.wrap.addEventListener('pointerup', onUp);
    stage.wrap.addEventListener('pointercancel', onUp);

    doneBtn.addEventListener('click', () => {
      sound.playClick();
      stage.dispose();
      onComplete?.();
    });

    const rollAxis = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);
    const velVec = new THREE.Vector3();
    const stepQuat = new THREE.Quaternion();

    stage.startLoop((dt) => {
      const subSteps = 3;
      const subDt = dt / subSteps;

      for (let step = 0; step < subSteps; step++) {
        marbles.forEach((m) => {
          m.x += m.vx * subDt;
          m.z += m.vz * subDt;
          const damp = Math.pow(0.18, subDt);
          m.vx *= damp;
          m.vz *= damp;
          if (Math.hypot(m.vx, m.vz) < 0.03) {
            m.vx = 0;
            m.vz = 0;
          }

          if (m.x < -1.15) {
            m.x = -1.15;
            m.vx = Math.abs(m.vx) * 0.78;
          } else if (m.x > 1.15) {
            m.x = 1.15;
            m.vx = -Math.abs(m.vx) * 0.78;
          }
          if (m.z < -1.15) {
            m.z = -1.15;
            m.vz = Math.abs(m.vz) * 0.78;
          } else if (m.z > 1.2) {
            m.z = 1.2;
            m.vz = -Math.abs(m.vz) * 0.78;
          }
        });

        for (let i = 0; i < marbles.length; i++) {
          for (let j = i + 1; j < marbles.length; j++) {
            const a = marbles[i];
            const b = marbles[j];
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const d = Math.hypot(dx, dz);
            const minD = a.r + b.r;
            if (d < minD && d > 0.0001) {
              const nx = dx / d;
              const nz = dz / d;
              const overlap = (minD - d) * 0.5;
              a.x -= nx * overlap;
              a.z -= nz * overlap;
              b.x += nx * overlap;
              b.z += nz * overlap;

              const rvx = b.vx - a.vx;
              const rvz = b.vz - a.vz;
              const velAlong = rvx * nx + rvz * nz;
              if (velAlong < 0) {
                const imp = -velAlong * 0.92;
                a.vx -= imp * nx;
                a.vz -= imp * nz;
                b.vx += imp * nx;
                b.vz += imp * nz;
                sound.playMarbleClack();
                spawnClackSparks((a.x + b.x) * 0.5, (a.z + b.z) * 0.5);
              }
            }
          }
        }
      }

      marbles.forEach((m) => {
        if (!drag) {
          m.mesh.position.set(m.x, m.r, m.z);
        }
        const spd = Math.hypot(m.vx, m.vz);
        if (spd > 0.03) {
          velVec.set(m.vx, 0, m.vz);
          rollAxis.crossVectors(upVec, velVec).normalize();
          stepQuat.setFromAxisAngle(rollAxis, (spd * dt) / m.r);
          m.mesh.quaternion.premultiply(stepQuat);
        }
      });

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        s.vy -= 4.5 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y = Math.max(0.01, s.mesh.position.y + s.vy * dt);
        s.mesh.position.z += s.vz * dt;
        s.mesh.material.opacity = Math.max(0, s.life * 2.3);
        if (s.life <= 0) {
          stage.scene.remove(s.mesh);
          s.mesh.material.dispose();
          sparks.splice(i, 1);
        }
      }

      if (!anyMoving() && !won) {
        const knockedOut = marbles.filter(
          (m) => !m.shooter && Math.hypot(m.x, m.z - RING_Z) > RING_R
        );
        if (knockedOut.length >= 1) {
          won = true;
          sound.playChoiceChime();
          goldRing.position.set(knockedOut[0].x, 0.01, knockedOut[0].z);
          goldRing.visible = true;
          scoreEl.textContent = `${knockedOut.length} KNOCKED OUT`;
          scoreEl.classList.add('ready');
          noteEl.textContent = 'Different game every month: jolen, teks, tumbang preso, tagutaguan. Never felt lacking.';
          doneBtn.classList.remove('hidden');
        } else if (
          Math.hypot(marbles[0].x, marbles[0].z - 0.92) > 0.05 &&
          Math.hypot(marbles[0].vx, marbles[0].vz) === 0
        ) {
          marbles[0].x = 0;
          marbles[0].z = 0.92;
        }
      }
    });

    activeCleanup = () => {
      stage.wrap.removeEventListener('pointerdown', onDown);
      stage.wrap.removeEventListener('pointermove', onMove);
      stage.wrap.removeEventListener('pointerup', onUp);
      stage.wrap.removeEventListener('pointercancel', onUp);
      stage.dispose();
    };
  };

  mountArcadeStage();
  return () => activeCleanup?.();
}
