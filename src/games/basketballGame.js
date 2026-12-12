import * as THREE from 'three';
import { sound } from '../audio.js';
import { createMiniStage3D } from './miniStage3d.js';

function makeSkyDomeTexture(topHex, midHex, botHex) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, topHex);
  g.addColorStop(0.55, midHex);
  g.addColorStop(1, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStencilTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 96);
  ctx.fillStyle = 'rgba(243, 241, 236, 0.34)';
  ctx.font = '700 40px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCourtLines() {
  const group = new THREE.Group();
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.72,
    metalness: 0.04,
    transparent: true,
    opacity: 0.72
  });

  const addStrip = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.006, z);
    m.receiveShadow = true;
    group.add(m);
  };

  addStrip(8.4, 0.055, 0, -0.95);
  addStrip(0.055, 7.6, -4.2, 2.85);
  addStrip(0.055, 7.6, 4.2, 2.85);
  addStrip(0.05, 4.7, -1.5, 1.4);
  addStrip(0.05, 4.7, 1.5, 1.4);
  addStrip(3.05, 0.05, 0, 3.75);

  const ftArc = new THREE.Mesh(new THREE.RingGeometry(1.46, 1.51, 36, 1, 0, Math.PI), lineMat);
  ftArc.rotation.x = -Math.PI / 2;
  ftArc.position.set(0, 0.006, 3.75);
  group.add(ftArc);

  const threeArc = new THREE.Mesh(new THREE.RingGeometry(4.62, 4.68, 48, 1, -Math.PI * 0.08, Math.PI * 1.16), lineMat);
  threeArc.rotation.x = -Math.PI / 2;
  threeArc.position.set(0, 0.006, -0.42);
  group.add(threeArc);

  return group;
}

function buildFallbackBall() {
  const grp = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({ color: 0xc24914, roughness: 0.56, metalness: 0.06 });
  const seam = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.125, 28, 22), leather);
  sphere.castShadow = true;
  sphere.receiveShadow = true;
  grp.add(sphere);

  [
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
    [0, Math.PI / 2, 0]
  ].forEach(([rx, ry, rz]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1255, 0.0032, 8, 36), seam);
    ring.rotation.set(rx, ry, rz);
    grp.add(ring);
  });
  return grp;
}

export function mountBasketballGame(container, { onComplete }) {
  const SPOTS = [
    {
      name: 'Free Throw',
      ballPos: new THREE.Vector3(0, 1.34, 3.75),
      camPos: new THREE.Vector3(0, 1.88, 5.42),
      greenCenter: 0.80,
      greenHalf: 0.075,
      sweepSpeed: 1.05
    },
    {
      name: 'Right Wing',
      ballPos: new THREE.Vector3(2.05, 1.34, 3.05),
      camPos: new THREE.Vector3(2.88, 1.88, 4.52),
      greenCenter: 0.81,
      greenHalf: 0.062,
      sweepSpeed: 1.14
    },
    {
      name: 'Top of the Key',
      ballPos: new THREE.Vector3(-0.65, 1.34, 4.65),
      camPos: new THREE.Vector3(-0.98, 1.94, 6.42),
      greenCenter: 0.82,
      greenHalf: 0.052,
      sweepSpeed: 1.22
    }
  ];

  container.innerHTML = `
    <div class="exp-stack">
      <div class="game-top-meta">
        <span class="exp-micro-label" id="bb-spot-label">SPOT 1 / 3 · FREE THROW</span>
        <span class="shift-status" id="bb-score">0 / 3 MADE</span>
      </div>
      <div id="bb-stage-mount"></div>
      <div class="exp-btn-row" id="bb-actions">
        <button type="button" class="btn-shoot-hold" id="btn-bb-shoot">HOLD TO SHOOT · RELEASE AT GREEN</button>
      </div>
      <div class="exp-btn-row hidden" id="bb-assist-row">
        <button type="button" class="btn-outline" id="btn-bb-assist" style="width:100%;">Move to Next Spot</button>
      </div>
      <p class="exp-whisper" id="bb-hint">Hold Shoot (or Space / court), then release inside the green zone.</p>
    </div>
  `;

  const mountEl = container.querySelector('#bb-stage-mount');
  const spotLabel = container.querySelector('#bb-spot-label');
  const scoreEl = container.querySelector('#bb-score');
  const hintEl = container.querySelector('#bb-hint');
  const actionsEl = container.querySelector('#bb-actions');
  const shootBtn = container.querySelector('#btn-bb-shoot');
  const assistRow = container.querySelector('#bb-assist-row');
  const assistBtn = container.querySelector('#btn-bb-assist');

  const stage = createMiniStage3D(mountEl, {
    fov: 46,
    bg: 0x161224,
    fogColor: 0x1a1528,
    fogDensity: 0.022,
    hdrUrl: './assets/github/venice_sunset_1k.hdr',
    shadows: true,
    exposure: 1.08
  });

  // 2K Curved Arc Shot Meter + Feedback HUD inside 3D viewport
  const meterFeedbackEl = document.createElement('div');
  meterFeedbackEl.className = 'meter2k-feedback';
  stage.wrap.appendChild(meterFeedbackEl);

  const meterWrap = document.createElement('div');
  meterWrap.className = 'meter2k-wrap';
  meterWrap.innerHTML = `
    <svg class="meter2k-svg" viewBox="0 0 80 180" aria-hidden="true">
      <path id="m2k-track" d="M 56 164 A 138 138 0 0 1 56 16" pathLength="100" fill="none" stroke="rgba(12,16,26,0.88)" stroke-width="15" stroke-linecap="round" />
      <path id="m2k-early-band" d="M 56 164 A 138 138 0 0 1 56 16" pathLength="100" fill="none" stroke="rgba(239,68,68,0.35)" stroke-width="10" stroke-linecap="round" />
      <path id="m2k-warn-band" d="M 56 164 A 138 138 0 0 1 56 16" pathLength="100" fill="none" stroke="#eab308" stroke-width="11" stroke-dasharray="32 100" stroke-dashoffset="-62" />
      <path id="m2k-green-band" d="M 56 164 A 138 138 0 0 1 56 16" pathLength="100" fill="none" stroke="#22c55e" stroke-width="13" stroke-dasharray="15 100" stroke-dashoffset="-72.5" />
      <path id="m2k-fill" d="M 56 164 A 138 138 0 0 1 56 16" pathLength="100" fill="none" stroke="#f8fafc" stroke-width="6" stroke-linecap="round" stroke-dasharray="0 100" />
      <circle id="m2k-pip" cx="56" cy="164" r="6" fill="#ffffff" stroke="#0b0e16" stroke-width="2" />
    </svg>
  `;
  stage.wrap.appendChild(meterWrap);

  const overlayHud = document.createElement('div');
  overlayHud.className = 'stage3d-overlay-hud';
  overlayHud.innerHTML = `<span class="stage3d-pill" id="bb-arc-pill">2K TIMING · FREE THROW</span>`;
  stage.wrap.appendChild(overlayHud);
  const arcPill = overlayHud.querySelector('#bb-arc-pill');

  const warnBandEl = meterWrap.querySelector('#m2k-warn-band');
  const greenBandEl = meterWrap.querySelector('#m2k-green-band');
  const fillPathEl = meterWrap.querySelector('#m2k-fill');
  const pipEl = meterWrap.querySelector('#m2k-pip');
  const trackTotalLen = fillPathEl.getTotalLength();

  const syncMeterZonesUI = (spot) => {
    const warnWidth = (spot.greenHalf + 0.095) * 200;
    const warnStart = Math.max(0, spot.greenCenter * 100 - warnWidth * 0.5);
    warnBandEl.setAttribute('stroke-dasharray', `${warnWidth.toFixed(1)} 100`);
    warnBandEl.setAttribute('stroke-dashoffset', `${(-warnStart).toFixed(1)}`);

    const greenWidth = spot.greenHalf * 200;
    const greenStart = Math.max(0, spot.greenCenter * 100 - greenWidth * 0.5);
    greenBandEl.setAttribute('stroke-dasharray', `${greenWidth.toFixed(1)} 100`);
    greenBandEl.setAttribute('stroke-dashoffset', `${(-greenStart).toFixed(1)}`);
  };

  const renderMeterValue = (val, spot) => {
    const clamped = THREE.MathUtils.clamp(val, 0, 1);
    const pct = clamped * 100;
    fillPathEl.setAttribute('stroke-dasharray', `${pct.toFixed(1)} 100`);

    const inGreen = Math.abs(clamped - spot.greenCenter) <= spot.greenHalf;
    fillPathEl.setAttribute('stroke', inGreen ? '#4ade80' : '#f8fafc');
    pipEl.setAttribute('fill', inGreen ? '#4ade80' : '#ffffff');

    const pt = fillPathEl.getPointAtLength(clamped * trackTotalLen);
    pipEl.setAttribute('cx', pt.x.toFixed(1));
    pipEl.setAttribute('cy', pt.y.toFixed(1));
  };

  let feedbackTimer = null;
  const showFeedback = (text, tone) => {
    meterFeedbackEl.textContent = text;
    meterFeedbackEl.className = `meter2k-feedback show ${tone}`;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      meterFeedbackEl.classList.remove('show');
    }, 1350);
  };

  // Sky dome shifting across spots
  const skyPalettes = [
    ['#1b1838', '#7c2d12', '#d97706'],
    ['#13142a', '#4c1d4c', '#b45309'],
    ['#0b1020', '#1e1b4b', '#5b21b6'],
    ['#070a14', '#13162b', '#2e1d52']
  ];
  const skyMat = new THREE.MeshBasicMaterial({
    map: makeSkyDomeTexture(...skyPalettes[0]),
    side: THREE.BackSide,
    depthWrite: false
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(55, 24, 18), skyMat);
  stage.scene.add(skyDome);

  // Dusk lighting
  const hemi = new THREE.HemisphereLight(0xfdba74, 0x1e293b, 0.75);
  stage.scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfb923c, 2.2);
  sun.position.set(-7.5, 8.5, 4.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 28;
  sun.shadow.camera.left = -7;
  sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 7;
  sun.shadow.camera.bottom = -4;
  sun.shadow.bias = -0.0008;
  stage.scene.add(sun);

  const rimFill = new THREE.DirectionalLight(0x818cf8, 0.65);
  rimFill.position.set(5, 4, -5);
  stage.scene.add(rimFill);

  // Concrete court floor
  const courtMat = new THREE.MeshStandardMaterial({ color: 0x333844, roughness: 0.88, metalness: 0.05 });
  const courtFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), courtMat);
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.receiveShadow = true;
  stage.scene.add(courtFloor);
  stage.scene.add(buildCourtLines());

  stage.loadTexture('./assets/textures/wall_diff.jpg', { repeat: [6, 6], srgb: true }).then((tex) => {
    if (!tex || stage.disposed) return;
    courtMat.map = tex;
    courtMat.color.setHex(0x646a76);
    courtMat.needsUpdate = true;
  });
  stage.loadTexture('./assets/textures/wall_nor.jpg', { repeat: [6, 6], srgb: false }).then((tex) => {
    if (!tex || stage.disposed) return;
    courtMat.normalMap = tex;
    courtMat.normalScale.set(0.55, 0.55);
    courtMat.needsUpdate = true;
  });

  // Perimeter wall + rooftops + utility pole + #18 · #34 stencil
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x242834, roughness: 0.9 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.35, 0.24), wallMat);
  backWall.position.set(0, 0.675, -1.75);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  stage.scene.add(backWall);

  const stencilMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.36),
    new THREE.MeshBasicMaterial({ map: makeStencilTexture('#18 · #34'), transparent: true })
  );
  stencilMesh.position.set(1.55, 0.88, -1.62);
  stage.scene.add(stencilMesh);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0d1018, roughness: 0.95 });
  [
    [-5.5, 1.8, -5.5, 3.2, 3.6, 2.2],
    [-2.0, 2.2, -6.2, 3.4, 4.4, 2.4],
    [2.6, 1.6, -5.8, 3.6, 3.2, 2.0],
    [6.0, 2.1, -5.4, 3.0, 4.2, 2.2]
  ].forEach(([rx, ry, rz, rw, rh, rd]) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), roofMat);
    r.position.set(rx, ry, rz);
    stage.scene.add(r);
  });

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1b202b, roughness: 0.85, metalness: 0.2 });
  const utilPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 6.2, 10), poleMat);
  utilPole.position.set(4.5, 3.1, -3.5);
  stage.scene.add(utilPole);
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8, 5.2, -3.5),
    new THREE.Vector3(-1.5, 4.55, -3.5),
    new THREE.Vector3(4.5, 5.4, -3.5),
    new THREE.Vector3(9, 4.9, -3.5)
  ]);
  const wireMesh = new THREE.Mesh(
    new THREE.TubeGeometry(wireCurve, 24, 0.012, 6, false),
    new THREE.MeshBasicMaterial({ color: 0x090b10 })
  );
  stage.scene.add(wireMesh);

  // Barangay streetlight on left
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 4.5, 12), poleMat);
  lampPost.position.set(-3.4, 2.25, -1.2);
  lampPost.castShadow = true;
  stage.scene.add(lampPost);

  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.07), poleMat);
  lampArm.position.set(-2.98, 4.45, -1.2);
  stage.scene.add(lampArm);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0xfef08a,
    emissiveIntensity: 0
  });
  const streetBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), bulbMat);
  streetBulb.position.set(-2.58, 4.36, -1.2);
  stage.scene.add(streetBulb);

  const streetSpot = new THREE.SpotLight(0xfde68a, 0, 14, Math.PI * 0.34, 0.65, 1.4);
  streetSpot.position.set(-2.58, 4.35, -1.2);
  streetSpot.target.position.set(-1.3, 0, 1.2);
  stage.scene.add(streetSpot);
  stage.scene.add(streetSpot.target);

  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const lampCone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 4.2, 20, 1, true), coneMat);
  lampCone.position.set(-2.58, 2.22, -1.2);
  stage.scene.add(lampCone);

  // Main Hoop Pole & Gusset
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.42, metalness: 0.78 });
  const hoopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 3.45, 14), steelMat);
  hoopPole.position.set(0, 1.725, -1.22);
  hoopPole.castShadow = true;
  stage.scene.add(hoopPole);

  const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.56), steelMat);
  gusset.position.set(0, 3.22, -0.96);
  stage.scene.add(gusset);

  // Hoop collision geometry metadata
  const rimCenter = new THREE.Vector3(0, 3.05, -0.44);
  let rimRadius = 0.27;
  let boardFrontZ = -0.78;
  let boardMinX = -0.68;
  let boardMaxX = 0.68;
  let boardMinY = 2.82;
  let boardMaxY = 3.74;

  // Dynamic 3D woven net
  const netGroup = new THREE.Group();
  netGroup.position.copy(rimCenter);
  stage.scene.add(netGroup);

  const netCordMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85, metalness: 0.02 });
  const NET_SEGS = 12;
  const netCords = [];
  for (let i = 0; i < NET_SEGS; i++) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 6), netCordMat);
    netGroup.add(cord);
    netCords.push(cord);
  }
  const updateDynamicNet = (whipAmt, t) => {
    const topR = rimRadius * 0.94;
    const botR = rimRadius * (0.56 + whipAmt * 0.28);
    const drop = 0.42 - whipAmt * 0.06;
    const swayX = Math.sin(t * 16) * whipAmt * 0.09;
    const swayZ = Math.cos(t * 13) * whipAmt * 0.08;
    const pTop = new THREE.Vector3();
    const pBot = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();

    for (let i = 0; i < NET_SEGS; i++) {
      const a1 = (i / NET_SEGS) * Math.PI * 2;
      const a2 = ((i + (i % 2 === 0 ? 0.65 : -0.65)) / NET_SEGS) * Math.PI * 2;
      pTop.set(Math.cos(a1) * topR, 0, Math.sin(a1) * topR);
      pBot.set(Math.cos(a2) * botR + swayX, -drop, Math.sin(a2) * botR + swayZ);
      mid.addVectors(pTop, pBot).multiplyScalar(0.5);
      dir.subVectors(pBot, pTop);
      const len = Math.max(0.02, dir.length());
      const cord = netCords[i];
      cord.position.copy(mid);
      cord.scale.set(1, len, 1);
      cord.quaternion.setFromUnitVectors(up, dir.normalize());
    }
  };
  updateDynamicNet(0, 0);

  stage.loadGLB('./assets/blender/hero_basketball.glb', {
    targetHeight: 1.32,
    centerXZ: true,
    groundY: 2.62,
    rotY: Math.PI
  }).then((res) => {
    if (!res || stage.disposed) return;
    res.root.position.z -= 0.78;
    res.root.updateMatrixWorld(true);
    stage.scene.add(res.root);

    let rimBox = null;
    let boardBox = null;
    res.root.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.name.includes('NetCordA')) {
        obj.visible = false;
      } else if (obj.name.includes('BoardPane')) {
        boardBox = new THREE.Box3().setFromObject(obj);
      } else if (obj.name.includes('Torus')) {
        rimBox = new THREE.Box3().setFromObject(obj);
      }
    });

    if (!rimBox) {
      let bestZ = -Infinity;
      res.root.traverse((obj) => {
        if (!obj.isMesh || !obj.visible) return;
        const b = new THREE.Box3().setFromObject(obj);
        const c = new THREE.Vector3();
        b.getCenter(c);
        const s = new THREE.Vector3();
        b.getSize(s);
        if (s.x > 0.35 && s.z > 0.35 && s.y < 0.14 && c.z > bestZ) {
          bestZ = c.z;
          rimBox = b;
        }
      });
    }

    if (rimBox) {
      const c = new THREE.Vector3();
      const s = new THREE.Vector3();
      rimBox.getCenter(c);
      rimBox.getSize(s);
      rimCenter.copy(c);
      rimRadius = Math.max(0.24, Math.min(0.30, s.x * 0.48));
      netGroup.position.copy(rimCenter);
      updateDynamicNet(0, 0);
    }

    if (boardBox) {
      boardMinX = boardBox.min.x;
      boardMaxX = boardBox.max.x;
      boardMinY = boardBox.min.y;
      boardMaxY = boardBox.max.y;
      boardFrontZ = boardBox.max.z;
    }
  });

  // Basketball object + hero_ball.glb swap
  const BALL_R = 0.125;
  const ballGroup = new THREE.Group();
  ballGroup.position.copy(SPOTS[0].ballPos);
  ballGroup.add(buildFallbackBall());
  stage.scene.add(ballGroup);

  stage.loadGLB('./assets/blender/hero_ball.glb', {
    targetHeight: BALL_R * 2,
    centerXZ: true,
    groundY: -BALL_R
  }).then((res) => {
    if (!res || stage.disposed) return;
    while (ballGroup.children.length) ballGroup.remove(ballGroup.children[0]);
    ballGroup.add(res.root);
  });

  // 2K Green Splash floor ring around hoop
  const splashRingMat = new THREE.MeshBasicMaterial({
    color: 0x4ade80,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const greenSplashRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 36), splashRingMat);
  greenSplashRing.rotation.x = -Math.PI / 2;
  greenSplashRing.position.set(rimCenter.x, 0.015, rimCenter.z);
  stage.scene.add(greenSplashRing);
  let splashAnim = 0;

  // Spark particles on swish
  const sparks = [];
  const sparkGeo = new THREE.SphereGeometry(0.024, 6, 6);
  const spawnSwishSparks = (isGreen) => {
    for (let i = 0; i < 16; i++) {
      const col = isGreen ? (i % 2 === 0 ? 0x4ade80 : 0xfef08a) : i % 2 === 0 ? 0xfde68a : 0xf59e0b;
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 1
      });
      const m = new THREE.Mesh(sparkGeo, mat);
      m.position.copy(rimCenter);
      const ang = (i / 16) * Math.PI * 2;
      const spd = 1.5 + Math.random() * 1.5;
      stage.scene.add(m);
      sparks.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 1.3 + Math.random() * 1.6, Math.sin(ang) * spd),
        life: 0.85
      });
    }
  };

  // Game state
  let spotIdx = 0;
  let missesAtSpot = 0;
  let finished = false;
  let streetlightOn = false;
  let netWhip = 0;
  let flying = false;
  let scoredThisShot = false;
  let lastReleaseGreen = false;
  let shotTime = 0;
  const ballVel = new THREE.Vector3();

  // 2K Meter state
  let charging = false;
  let meterVal = 0;
  let gatherLift = 0;

  const camPosCurr = SPOTS[0].camPos.clone();
  const camLookCurr = new THREE.Vector3(rimCenter.x, rimCenter.y - 0.35, rimCenter.z);
  stage.camera.position.copy(camPosCurr);
  stage.camera.lookAt(camLookCurr);

  syncMeterZonesUI(SPOTS[0]);
  renderMeterValue(0, SPOTS[0]);

  const resetBallToSpot = () => {
    flying = false;
    charging = false;
    scoredThisShot = false;
    lastReleaseGreen = false;
    shotTime = 0;
    meterVal = 0;
    gatherLift = 0;
    ballVel.set(0, 0, 0);
    shootBtn.classList.remove('holding');
    const sp = SPOTS[Math.min(spotIdx, SPOTS.length - 1)];
    ballGroup.position.copy(sp.ballPos);
    ballGroup.rotation.set(0, 0, 0);
    syncMeterZonesUI(sp);
    renderMeterValue(0, sp);
  };

  const updateSkyForSpot = (idx) => {
    const pal = skyPalettes[Math.min(idx, skyPalettes.length - 1)];
    const oldMap = skyMat.map;
    skyMat.map = makeSkyDomeTexture(...pal);
    skyMat.needsUpdate = true;
    oldMap?.dispose();

    const sunLevels = [2.2, 1.45, 0.85, 0.45];
    sun.intensity = sunLevels[Math.min(idx, sunLevels.length - 1)];
    hemi.intensity = [0.75, 0.56, 0.42, 0.34][Math.min(idx, 3)];
    if (idx >= 2) streetlightOn = true;
  };

  const advanceSpot = () => {
    spotIdx += 1;
    missesAtSpot = 0;
    assistRow.classList.add('hidden');
    scoreEl.textContent = `${spotIdx} / 3 MADE`;
    updateSkyForSpot(spotIdx);

    if (spotIdx >= SPOTS.length) {
      finished = true;
      flying = false;
      charging = false;
      spotLabel.textContent = 'DUSK · STREETLIGHTS ON';
      arcPill.textContent = '3 / 3 · DUSK FALLS';
      meterWrap.classList.add('hidden');
      hintEl.textContent = 'Streetlights are on. One last shot always turned into ten.';
      actionsEl.innerHTML = `<button type="button" class="btn-primary" id="btn-bb-continue">Continue</button>`;
      actionsEl.querySelector('#btn-bb-continue').addEventListener('click', () => {
        sound.playClick();
        cleanup();
        onComplete?.();
      });
      return;
    }

    const sp = SPOTS[spotIdx];
    spotLabel.textContent = `SPOT ${spotIdx + 1} / 3 · ${sp.name.toUpperCase()}`;
    arcPill.textContent = `2K TIMING · ${sp.name.toUpperCase()}`;
    resetBallToSpot();
  };

  const startCharge = () => {
    if (finished || flying || charging) return;
    charging = true;
    meterVal = 0;
    gatherLift = 0;
    shootBtn.classList.add('holding');
    meterWrap.classList.remove('green-flash');
    arcPill.textContent = 'HOLDING... RELEASE AT GREEN';
  };

  const releaseShot = (autoOvercooked = false) => {
    if (!charging || flying || finished) return;
    charging = false;
    shootBtn.classList.remove('holding');

    const sp = SPOTS[Math.min(spotIdx, SPOTS.length - 1)];
    const err = meterVal - sp.greenCenter;
    const absErr = Math.abs(err);

    const startPos = ballGroup.position.clone();
    const toRimX = rimCenter.x - startPos.x;
    const toRimZ = rimCenter.z - startPos.z;
    const distXZ = Math.hypot(toRimX, toRimZ);
    const dirX = toRimX / Math.max(0.01, distXZ);
    const dirZ = toRimZ / Math.max(0.01, distXZ);

    const target = rimCenter.clone();
    let flightT = 0.96 + distXZ * 0.038;

    if (!autoOvercooked && absErr <= sp.greenHalf) {
      // GREEN EXCELLENT
      lastReleaseGreen = true;
      sound.playGreenRelease();
      meterWrap.classList.add('green-flash');
      splashAnim = 1.0;
      greenSplashRing.position.set(rimCenter.x, 0.015, rimCenter.z);
      showFeedback('EXCELLENT · GREEN!', 'green');
      arcPill.textContent = 'GREEN RELEASE!';
    } else if (!autoOvercooked && absErr <= sp.greenHalf + 0.095) {
      // SLIGHTLY EARLY / SLIGHTLY LATE
      lastReleaseGreen = false;
      sound.playClick();
      const label = err < 0 ? 'SLIGHTLY EARLY' : 'SLIGHTLY LATE';
      showFeedback(label, 'warn');
      arcPill.textContent = label;

      if (absErr <= sp.greenHalf + 0.045) {
        // Thrilling shooter's-roll bucket kissing back iron
        target.x += dirX * rimRadius * 0.28;
        target.z += dirZ * rimRadius * 0.28;
      } else {
        // Rattles off the rim lip realistically
        const lipSign = err < 0 ? -1 : 1;
        target.x += dirX * rimRadius * 0.92 * lipSign;
        target.z += dirZ * rimRadius * 0.92 * lipSign;
      }
    } else {
      // EARLY / LATE MISS
      lastReleaseGreen = false;
      sound.playClick();
      const label = autoOvercooked || err > 0 ? 'LATE: RELEASE SOONER' : 'EARLY: HOLD LONGER';
      showFeedback(label, 'miss');
      arcPill.textContent = label;
      const offset = err < 0 ? -0.36 : 0.34;
      target.x += dirX * offset;
      target.z += dirZ * offset;
      flightT += err > 0 ? 0.05 : -0.05;
    }

    // Exact 3D ballistic trajectory from current raised gather position -> target at rimCenter.y
    ballVel.set(
      (target.x - startPos.x) / flightT,
      (target.y - startPos.y + 0.5 * 9.81 * flightT * flightT) / flightT,
      (target.z - startPos.z) / flightT
    );
    flying = true;
    scoredThisShot = false;
    shotTime = 0;
  };

  // Input listeners: Shoot Button + 3D Canvas Hold + Space Key
  const onHoldDown = (e) => {
    if (finished || flying) return;
    e.preventDefault();
    startCharge();
  };
  const onHoldUp = (e) => {
    if (!charging) return;
    e.preventDefault();
    releaseShot(false);
  };

  shootBtn.addEventListener('pointerdown', onHoldDown);
  shootBtn.addEventListener('pointerup', onHoldUp);
  shootBtn.addEventListener('pointercancel', onHoldUp);
  shootBtn.addEventListener('pointerleave', onHoldUp);

  stage.wrap.addEventListener('pointerdown', onHoldDown);
  stage.wrap.addEventListener('pointerup', onHoldUp);
  stage.wrap.addEventListener('pointercancel', onHoldUp);

  const onKeyDown = (e) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      startCharge();
    }
  };
  const onKeyUp = (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      releaseShot(false);
    }
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  assistBtn.addEventListener('click', () => {
    sound.playClick();
    advanceSpot();
  });

  const collideRim = () => {
    const pos = ballGroup.position;
    const rx = pos.x - rimCenter.x;
    const rz = pos.z - rimCenter.z;
    const rHoriz = Math.hypot(rx, rz);
    let cx = rimCenter.x + rimRadius;
    let cz = rimCenter.z;
    if (rHoriz > 0.0001) {
      cx = rimCenter.x + (rx / rHoriz) * rimRadius;
      cz = rimCenter.z + (rz / rHoriz) * rimRadius;
    }
    const cy = rimCenter.y;
    const dx = pos.x - cx;
    const dy = pos.y - cy;
    const dz = pos.z - cz;
    const d = Math.hypot(dx, dy, dz);
    const minD = BALL_R + 0.018;
    if (d < minD && d > 0.0001) {
      const nx = dx / d;
      const ny = dy / d;
      const nz = dz / d;
      pos.set(cx + nx * minD, cy + ny * minD, cz + nz * minD);
      const dot = ballVel.x * nx + ballVel.y * ny + ballVel.z * nz;
      if (dot < 0) {
        ballVel.x -= 1.62 * dot * nx;
        ballVel.y -= 1.62 * dot * ny;
        ballVel.z -= 1.62 * dot * nz;
        sound.playRimBounce();
      }
    }
  };

  stage.startLoop((dt, elapsed) => {
    const activeSpot = SPOTS[Math.min(spotIdx, SPOTS.length - 1)];

    // 2K Meter Sweep & Gather Animation
    if (charging && !flying && !finished) {
      meterVal += activeSpot.sweepSpeed * dt;
      renderMeterValue(meterVal, activeSpot);

      // Realistic gather dip then upward jump-shot lift
      const dipPhase = Math.min(1, meterVal / 0.25);
      const dip = -Math.sin(dipPhase * Math.PI) * 0.14;
      const liftPhase = THREE.MathUtils.clamp((meterVal - 0.18) / 0.68, 0, 1);
      gatherLift = dip + liftPhase * 0.62;
      ballGroup.position.set(
        activeSpot.ballPos.x,
        activeSpot.ballPos.y + gatherLift,
        activeSpot.ballPos.z
      );

      if (meterVal >= 1.0) {
        releaseShot(true);
      }
    }

    // Streetlight ramp
    const targetLamp = streetlightOn ? 1 : 0;
    const flicker = streetlightOn && elapsed % 3 < 0.14 ? 0.65 : 1;
    streetSpot.intensity += (targetLamp * 28 * flicker - streetSpot.intensity) * Math.min(1, dt * 6);
    bulbMat.emissiveIntensity += (targetLamp * 3.5 * flicker - bulbMat.emissiveIntensity) * Math.min(1, dt * 6);
    coneMat.opacity += (targetLamp * 0.11 * flicker - coneMat.opacity) * Math.min(1, dt * 6);

    // 2K Green Splash ring animation
    if (splashAnim > 0) {
      splashAnim = Math.max(0, splashAnim - dt * 1.4);
      const s = 1 + (1 - splashAnim) * 1.1;
      greenSplashRing.scale.set(s, s, 1);
      splashRingMat.opacity = splashAnim * 0.82;
    }

    // Smooth camera tracking active spot & gather/flight
    const camElevate = charging ? Math.max(0, gatherLift) * 0.45 : 0;
    const wantedCam = finished
      ? new THREE.Vector3(1.6, 1.9, 4.9)
      : new THREE.Vector3(activeSpot.camPos.x, activeSpot.camPos.y + camElevate, activeSpot.camPos.z);
    const wantedLook = flying
      ? new THREE.Vector3(
          THREE.MathUtils.lerp(rimCenter.x, ballGroup.position.x, 0.22),
          THREE.MathUtils.lerp(rimCenter.y - 0.3, ballGroup.position.y, 0.28),
          THREE.MathUtils.lerp(rimCenter.z, ballGroup.position.z, 0.22)
        )
      : new THREE.Vector3(rimCenter.x, rimCenter.y - 0.32 + camElevate * 0.4, rimCenter.z);
    camPosCurr.lerp(wantedCam, Math.min(1, dt * 4.5));
    camLookCurr.lerp(wantedLook, Math.min(1, dt * 5.2));
    stage.camera.position.copy(camPosCurr);
    stage.camera.lookAt(camLookCurr);

    if (netWhip > 0) netWhip = Math.max(0, netWhip - dt * 1.45);
    updateDynamicNet(netWhip, elapsed);

    // Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      s.vel.y -= 6.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.material.opacity = Math.max(0, s.life * 1.25);
      if (s.life <= 0) {
        stage.scene.remove(s.mesh);
        s.mesh.material.dispose();
        sparks.splice(i, 1);
      }
    }

    // Ball 3D sub-stepped physics
    if (flying) {
      shotTime += dt;
      const subSteps = 3;
      const subDt = dt / subSteps;

      for (let s = 0; s < subSteps; s++) {
        const prevY = ballGroup.position.y;
        ballVel.y -= 9.81 * subDt;
        ballGroup.position.addScaledVector(ballVel, subDt);

        ballGroup.rotation.x -= Math.hypot(ballVel.x, ballVel.z) * subDt * 2.4;
        ballGroup.rotation.z += ballVel.x * subDt * 0.5;

        const p = ballGroup.position;
        if (
          p.x > boardMinX &&
          p.x < boardMaxX &&
          p.y > boardMinY &&
          p.y < boardMaxY &&
          p.z - BALL_R < boardFrontZ &&
          p.z > boardFrontZ - 0.25 &&
          ballVel.z < 0
        ) {
          p.z = boardFrontZ + BALL_R;
          ballVel.z = Math.abs(ballVel.z) * 0.68;
          ballVel.x *= 0.85;
          ballVel.y *= 0.85;
          sound.playRimBounce();
        }

        collideRim();

        if (
          !scoredThisShot &&
          ballVel.y < 0 &&
          prevY > rimCenter.y &&
          p.y <= rimCenter.y &&
          Math.hypot(p.x - rimCenter.x, p.z - rimCenter.z) < Math.max(0.08, rimRadius - 0.025)
        ) {
          scoredThisShot = true;
          netWhip = 1.0;
          ballVel.x *= 0.24;
          ballVel.z *= 0.24;
          sound.playSwish();
          spawnSwishSparks(lastReleaseGreen);
          arcPill.textContent = lastReleaseGreen ? 'SPLASH · GREEN!' : 'BUCKET!';
          setTimeout(() => {
            if (!stage.disposed && !finished) advanceSpot();
          }, 680);
        }

        if (p.y <= BALL_R) {
          p.y = BALL_R;
          if (Math.abs(ballVel.y) > 0.9) {
            ballVel.y = -ballVel.y * 0.56;
            ballVel.x *= 0.78;
            ballVel.z *= 0.78;
            sound.playRimBounce();
          } else {
            ballVel.set(0, 0, 0);
          }
        }
      }

      const p = ballGroup.position;
      const outOfBounds = Math.abs(p.x) > 6.5 || p.z < -3.2 || p.z > 8.5;
      const settledOnFloor = p.y <= BALL_R + 0.01 && shotTime > 1.2 && Math.hypot(ballVel.x, ballVel.y, ballVel.z) < 0.75;
      if (!scoredThisShot && (outOfBounds || settledOnFloor || shotTime > 3.6)) {
        missesAtSpot += 1;
        if (missesAtSpot >= 4) assistRow.classList.remove('hidden');
        hintEl.textContent = 'Release right inside the green zone at the top of the arc.';
        arcPill.textContent = `2K TIMING · ${activeSpot.name.toUpperCase()}`;
        resetBallToSpot();
      }
    }
  });

  const cleanup = () => {
    clearTimeout(feedbackTimer);
    shootBtn.removeEventListener('pointerdown', onHoldDown);
    shootBtn.removeEventListener('pointerup', onHoldUp);
    shootBtn.removeEventListener('pointercancel', onHoldUp);
    shootBtn.removeEventListener('pointerleave', onHoldUp);
    stage.wrap.removeEventListener('pointerdown', onHoldDown);
    stage.wrap.removeEventListener('pointerup', onHoldUp);
    stage.wrap.removeEventListener('pointercancel', onHoldUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    stage.dispose();
  };

  return cleanup;
}
