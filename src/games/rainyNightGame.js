import * as THREE from 'three';
import { sound } from '../audio.js';
import { createMiniStage3D } from './miniStage3d.js';

function drawChalkboardCanvas(ctx, w, h, qIdx, total, prompt, solvedList) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#16261f');
  g.addColorStop(1, '#101b16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle dusty chalk smudge streaks
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = `rgba(243, 241, 236, ${0.015 + (i % 3) * 0.008})`;
    ctx.fillRect((i * 89) % w, (i * 53) % h, 90 + (i % 5) * 35, 16);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(243, 241, 236, 0.55)';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`PROBLEM ${qIdx + 1} OF ${total}`, 54, 66);

  // Previous solved notes in top-right corner
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(241, 220, 167, 0.65)';
  ctx.font = '600 22px Georgia, serif';
  solvedList.forEach((line, idx) => {
    ctx.fillText(`✓ ${line}`, w - 54, 66 + idx * 32);
  });

  // Main chalk equation
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5f2ea';
  ctx.font = '400 58px Georgia, serif';
  ctx.fillText(prompt, w * 0.5, h * 0.54);

  ctx.strokeStyle = 'rgba(245, 242, 234, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.70);
  ctx.lineTo(w * 0.76, h * 0.70);
  ctx.stroke();
}

function makeNoticeTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, 0, 768, 512);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 728, 472);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#991b1b';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('NOTICE', 384, 98);

  ctx.fillStyle = '#151821';
  ctx.font = '400 40px Georgia, serif';
  ctx.fillText('School Operations Closed', 384, 198);
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('End of Term', 384, 250);

  ctx.strokeStyle = 'rgba(21, 24, 33, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(200, 294);
  ctx.lineTo(568, 294);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = '400 24px Georgia, serif';
  ctx.fillText('Everything stopped mid-stride.', 384, 354);
  ctx.fillText('Only the habit of solving stayed.', 384, 392);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawGaugeDial(ctx, targetVal) {
  const s = 512;
  const cx = s * 0.5;
  const cy = s * 0.52;
  const r = 224;

  ctx.fillStyle = '#eee8d8';
  ctx.fillRect(0, 0, s, s);

  const ringGrad = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r + 10);
  ringGrad.addColorStop(0, 'rgba(255,255,255,0)');
  ringGrad.addColorStop(1, 'rgba(120, 96, 62, 0.14)');
  ctx.fillStyle = ringGrad;
  ctx.fillRect(0, 0, s, s);

  // Canvas angles: -PI/2 is straight up (0 BAR); +angle is clockwise toward +4 BAR
  const valToCanvasAng = (v) => -Math.PI / 2 + (v / 4) * (Math.PI * 0.72);

  // Tolerance zone green arc
  ctx.strokeStyle = 'rgba(22, 163, 74, 0.55)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 30, valToCanvasAng(targetVal - 0.14), valToCanvasAng(targetVal + 0.14));
  ctx.stroke();

  // Scale ticks & numerals
  for (let v = -4; v <= 4; v += 0.25) {
    const a = valToCanvasAng(v);
    const major = Number.isInteger(v);
    const half = Math.abs((v * 2) % 1) < 0.01 && !major;
    const rIn = major ? r - 34 : half ? r - 22 : r - 14;
    ctx.strokeStyle = '#1e2430';
    ctx.lineWidth = major ? 4 : half ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
    ctx.stroke();

    if (major) {
      ctx.fillStyle = '#1e2430';
      ctx.font = '700 24px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(v), cx + Math.cos(a) * (r - 58), cy + Math.sin(a) * (r - 58));
    }
  }

  ctx.fillStyle = '#475569';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESSURE · BAR', cx, cy + 78);
}

export function mountRainyNightGame(container, { onComplete }) {
  let activeCleanup = () => {};

  // PHASE A: 3D Classroom Chalkboard -> Sudden School Closure
  const mountChalkboardStage = () => {
    const questions = [
      { prompt: '7 × 8 =', choices: [48, 54, 56, 64], need: [56], summary: '7 × 8 = 56' },
      { prompt: '3x = 27   →   x =', choices: [6, 7, 8, 9], need: [9], summary: 'x = 9' },
      { prompt: 'x² − 5x + 6 = 0   →   roots:', choices: [1, 2, 3, 6], need: [2, 3], summary: 'x = 2, 3' }
    ];
    let qIdx = 0;
    const picked = new Set();
    const solvedList = [];
    let closed = false;
    let noticeProgress = 0;
    let flickerTimer = -1;

    container.innerHTML = `
      <div class="exp-stack">
        <div class="game-top-meta">
          <span class="exp-micro-label" id="chalk-step-lbl">CLASSROOM · 1 / 3</span>
          <span class="shift-status" id="chalk-status">SOLVING</span>
        </div>
        <div id="chalk-stage-mount"></div>
        <div class="chalk-chips" id="chalk-chips"></div>
        <p class="exp-whisper hidden" id="chalk-closed-msg">Everything stopped mid-stride. Only the habit of solving stayed.</p>
        <button type="button" class="btn-primary hidden" id="btn-chalk-next">Keep Moving</button>
      </div>
    `;

    const mountEl = container.querySelector('#chalk-stage-mount');
    const stepLbl = container.querySelector('#chalk-step-lbl');
    const statusEl = container.querySelector('#chalk-status');
    const chipsEl = container.querySelector('#chalk-chips');
    const closedMsg = container.querySelector('#chalk-closed-msg');
    const nextBtn = container.querySelector('#btn-chalk-next');

    const stage = createMiniStage3D(mountEl, {
      fov: 42,
      bg: 0x0b0f18,
      shadows: true,
      exposure: 1.08
    });

    const camStart = new THREE.Vector3(0, 1.38, 2.55);
    const camPull = new THREE.Vector3(0.08, 1.35, 2.95);
    stage.camera.position.copy(camStart);
    stage.camera.lookAt(0, 1.34, 0);

    // Classroom lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.35);
    stage.scene.add(hemi);

    const rainyWindowFill = new THREE.DirectionalLight(0x60a5fa, 0.55);
    rainyWindowFill.position.set(-3, 2.2, 1.8);
    stage.scene.add(rainyWindowFill);

    const fluorSpot = new THREE.SpotLight(0xf8fafc, 7.5, 9, Math.PI * 0.42, 0.55, 1.2);
    fluorSpot.position.set(0, 2.55, 0.65);
    fluorSpot.target.position.set(0, 1.32, 0.02);
    fluorSpot.castShadow = true;
    stage.scene.add(fluorSpot);
    stage.scene.add(fluorSpot.target);

    // Classroom plaster wall
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.9 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), wallMat);
    backWall.position.set(0, 1.6, -0.05);
    backWall.receiveShadow = true;
    stage.scene.add(backWall);

    stage.loadTexture('./assets/textures/wall_diff.jpg', { repeat: [2, 2], srgb: true }).then((tex) => {
      if (!tex || stage.disposed) return;
      wallMat.map = tex;
      wallMat.color.setHex(0x6c727e);
      wallMat.needsUpdate = true;
    });

    // Overhead fluorescent tube fixture
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 })
    );
    housing.position.set(0, 2.38, 0.25);
    stage.scene.add(housing);

    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe2e8f0,
      emissiveIntensity: 2.2
    });
    const fluorTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.58, 12), tubeMat);
    fluorTube.rotation.z = Math.PI / 2;
    fluorTube.position.set(0, 2.33, 0.25);
    stage.scene.add(fluorTube);

    // Chalkboard Walnut Frame + Tray + Slate
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x452b1a, roughness: 0.55, metalness: 0.05 });
    const slateCanvas = document.createElement('canvas');
    slateCanvas.width = 1024;
    slateCanvas.height = 512;
    const slateCtx = slateCanvas.getContext('2d');
    const slateTex = new THREE.CanvasTexture(slateCanvas);
    slateTex.colorSpace = THREE.SRGBColorSpace;

    const slateMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.62, 1.32),
      new THREE.MeshStandardMaterial({ map: slateTex, roughness: 0.88 })
    );
    slateMesh.position.set(0, 1.35, 0.01);
    slateMesh.receiveShadow = true;
    stage.scene.add(slateMesh);

    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.07, 0.07), woodMat);
    frameTop.position.set(0, 2.04, 0.015);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.07, 0.14), woodMat);
    frameBot.position.set(0, 0.66, 0.045);
    frameBot.receiveShadow = true;
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.44, 0.07), woodMat);
    frameL.position.set(-1.345, 1.35, 0.015);
    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.44, 0.07), woodMat);
    frameR.position.set(1.345, 1.35, 0.015);
    stage.scene.add(frameTop, frameBot, frameL, frameR);

    // Chalk sticks + wooden felt eraser on tray
    [
      [-0.45, 0xf8fafc, 0.12],
      [-0.31, 0xfef08a, -0.18],
      [0.32, 0xf8fafc, 0.04]
    ].forEach(([cx, col, ry]) => {
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.085, 8),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.92 })
      );
      stick.rotation.z = Math.PI / 2;
      stick.rotation.y = ry;
      stick.position.set(cx, 0.708, 0.068);
      stick.castShadow = true;
      stage.scene.add(stick);
    });
    const eraser = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.045, 0.055),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    eraser.position.set(0.58, 0.718, 0.072);
    eraser.castShadow = true;
    stage.scene.add(eraser);

    // 3D Paper Closure Notice (hidden until power cut)
    const noticeGroup = new THREE.Group();
    noticeGroup.position.set(0, 1.36, 0.045);
    noticeGroup.visible = false;
    const noticeCard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.78),
      new THREE.MeshStandardMaterial({ map: makeNoticeTexture(), roughness: 0.75, side: THREE.DoubleSide })
    );
    noticeGroup.add(noticeCard);
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0xe6d3a7, roughness: 0.65, transparent: true, opacity: 0.88 });
    [-0.38, 0.38].forEach((tx, idx) => {
      const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.055), tapeMat);
      tape.position.set(tx, 0.38, 0.008);
      tape.rotation.z = idx === 0 ? 0.32 : -0.28;
      noticeGroup.add(tape);
    });
    stage.scene.add(noticeGroup);

    // Chalk dust particles
    const dust = [];
    const dustGeo = new THREE.SphereGeometry(0.012, 5, 5);
    const spawnChalkDust = () => {
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(
          dustGeo,
          new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75 })
        );
        m.position.set((Math.random() - 0.5) * 0.8, 1.32 + (Math.random() - 0.5) * 0.25, 0.05);
        stage.scene.add(m);
        dust.push({ mesh: m, vy: -0.2 - Math.random() * 0.25, vx: (Math.random() - 0.5) * 0.22, life: 0.7 });
      }
    };

    const syncBoard = () => {
      const q = questions[qIdx];
      drawChalkboardCanvas(slateCtx, 1024, 512, qIdx, questions.length, q.prompt, solvedList);
      slateTex.needsUpdate = true;
      stepLbl.textContent = `CLASSROOM · ${qIdx + 1} / ${questions.length}`;
    };

    const renderChips = () => {
      const q = questions[qIdx];
      picked.clear();
      chipsEl.innerHTML = '';
      syncBoard();

      q.choices.forEach((val) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chalk-chip';
        btn.textContent = String(val);
        btn.addEventListener('click', () => {
          if (closed || flickerTimer >= 0) return;
          sound.playChalkTap();
          spawnChalkDust();

          if (q.need.includes(val)) {
            picked.add(val);
            btn.classList.add('correct');
            if (q.need.every((n) => picked.has(n))) {
              solvedList.push(q.summary);
              if (qIdx < questions.length - 1) {
                sound.playClick();
                qIdx += 1;
                setTimeout(() => {
                  if (!stage.disposed) renderChips();
                }, 220);
              } else {
                syncBoard();
                flickerTimer = 0;
                statusEl.textContent = 'POWER OUT';
                chipsEl.classList.add('hidden');
                sound.playPowerFlicker();
              }
            }
          } else {
            btn.classList.add('wrong');
          }
        });
        chipsEl.appendChild(btn);
      });
    };

    nextBtn.addEventListener('click', () => {
      sound.playClick();
      stage.dispose();
      mountCalibrationStage();
    });

    stage.startLoop((dt) => {
      if (flickerTimer >= 0 && !closed) {
        flickerTimer += dt;
        const on = Math.sin(flickerTimer * 44) > 0 && flickerTimer < 0.62;
        fluorSpot.intensity = on ? 6.5 : 0.05;
        tubeMat.emissiveIntensity = on ? 2.0 : 0;

        if (flickerTimer >= 0.62) {
          closed = true;
          fluorSpot.intensity = 0;
          tubeMat.emissiveIntensity = 0;
          hemi.intensity = 0.24;
          rainyWindowFill.intensity = 0.95;
          noticeGroup.visible = true;
          closedMsg.classList.remove('hidden');
          nextBtn.classList.remove('hidden');
        }
      }

      if (closed) {
        noticeProgress = Math.min(1, noticeProgress + dt * 3.4);
        noticeGroup.scale.setScalar(0.84 + 0.16 * noticeProgress);
        noticeGroup.rotation.x = (1 - noticeProgress) * 0.35;
        stage.camera.position.lerp(camPull, Math.min(1, dt * 2.5));
        stage.camera.lookAt(0, 1.34, 0);
      }

      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.life -= dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.material.opacity = Math.max(0, d.life);
        if (d.life <= 0) {
          stage.scene.remove(d.mesh);
          d.mesh.material.dispose();
          dust.splice(i, 1);
        }
      }
    });

    renderChips();
    activeCleanup = () => stage.dispose();
  };

  // PHASE B: 3D Analog Brass Calibration Gauge Bench
  const mountCalibrationStage = () => {
    const targets = [
      { label: 'ZERO CHECK', target: 0.0, start: 2.4 },
      { label: 'SPAN CHECK', target: 3.0, start: -1.4 }
    ];
    let stepIdx = 0;
    let currentVal = targets[0].start;
    let settled = false;

    container.innerHTML = `
      <div class="exp-stack">
        <div class="game-top-meta">
          <span class="exp-micro-label" id="cal-step-lbl">07:30 AM · DAY SHIFT · ZERO CHECK</span>
          <span class="shift-status" id="cal-readout">2.40 BAR</span>
        </div>
        <div id="cal-stage-mount"></div>
        <input type="range" id="cal-dial" class="cal-slider" min="-4.0" max="4.0" step="0.02" value="2.40" />
        <p class="exp-whisper" id="cal-hint">Turn the brass valve (drag scene or slide) onto the green mark (0.00 BAR).</p>
      </div>
    `;

    const mountEl = container.querySelector('#cal-stage-mount');
    const stepLbl = container.querySelector('#cal-step-lbl');
    const readout = container.querySelector('#cal-readout');
    const slider = container.querySelector('#cal-dial');
    const hint = container.querySelector('#cal-hint');

    const stage = createMiniStage3D(mountEl, {
      fov: 38,
      bg: 0x0b0e15,
      shadows: true,
      exposure: 1.15
    });

    stage.camera.position.set(0, 0.22, 1.48);
    stage.camera.lookAt(0, 0.14, 0);

    stage.scene.add(new THREE.HemisphereLight(0xfef3c7, 0x1e293b, 0.55));
    const key = new THREE.DirectionalLight(0xfde68a, 2.2);
    key.position.set(-1.4, 2.1, 1.8);
    key.castShadow = true;
    stage.scene.add(key);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.9);
    rim.position.set(1.8, 1.2, -1.0);
    stage.scene.add(rim);

    // Dark brushed-steel workshop bench
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x171b24, metalness: 0.65, roughness: 0.42 });
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1.8), benchMat);
    bench.position.set(0, -0.34, 0);
    bench.receiveShadow = true;
    stage.scene.add(bench);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89642, metalness: 0.92, roughness: 0.24 });
    const darkBrassMat = new THREE.MeshStandardMaterial({ color: 0x6b4c1e, metalness: 0.85, roughness: 0.36 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.88, roughness: 0.28 });

    // Pipe manifold & base block
    const manifold = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.28), steelMat);
    manifold.position.set(0, -0.21, 0);
    manifold.castShadow = true;
    stage.scene.add(manifold);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.26, 20), brassMat);
    stem.position.set(0, -0.05, 0);
    stem.castShadow = true;
    stage.scene.add(stem);

    // Gauge drum + bezel + screws
    const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 42), darkBrassMat);
    gaugeBody.rotation.x = Math.PI / 2;
    gaugeBody.position.set(0, 0.30, -0.02);
    gaugeBody.castShadow = true;
    stage.scene.add(gaugeBody);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.024, 14, 48), brassMat);
    bezel.position.set(0, 0.30, 0.042);
    bezel.castShadow = true;
    stage.scene.add(bezel);

    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), steelMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(Math.cos(a) * 0.275, 0.30 + Math.sin(a) * 0.275, 0.05);
      stage.scene.add(screw);
    }

    // Dial face CanvasTexture
    const dialCanvas = document.createElement('canvas');
    dialCanvas.width = 512;
    dialCanvas.height = 512;
    const dialCtx = dialCanvas.getContext('2d');
    drawGaugeDial(dialCtx, targets[0].target);
    const dialTex = new THREE.CanvasTexture(dialCanvas);
    dialTex.colorSpace = THREE.SRGBColorSpace;

    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.295, 42),
      new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.72 })
    );
    dialFace.position.set(0, 0.30, 0.043);
    dialFace.receiveShadow = true;
    stage.scene.add(dialFace);

    // Physical 3D Red Needle Pivot
    const needlePivot = new THREE.Group();
    needlePivot.position.set(0, 0.30, 0.054);
    const needleBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.013, 0.23, 0.005),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.32 })
    );
    needleBlade.position.set(0, 0.09, 0);
    needleBlade.castShadow = true;
    needlePivot.add(needleBlade);
    const needleHub = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 18), brassMat);
    needleHub.rotation.x = Math.PI / 2;
    needlePivot.add(needleHub);
    stage.scene.add(needlePivot);

    // Curved Glass Cover Lens
    const glassCover = new THREE.Mesh(
      new THREE.CircleGeometry(0.305, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.14,
        roughness: 0.06,
        clearcoat: 1.0
      })
    );
    glassCover.position.set(0, 0.30, 0.066);
    stage.scene.add(glassCover);

    // Status LED on manifold
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xd97706,
      emissiveIntensity: 1.4
    });
    const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), ledMat);
    statusLed.position.set(0.13, -0.17, 0.145);
    stage.scene.add(statusLed);

    // 3D Knurled Brass Valve Knob
    const knobGroup = new THREE.Group();
    knobGroup.position.set(0, -0.05, 0.075);
    const knobBase = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.045, 24), brassMat);
    knobBase.rotation.x = Math.PI / 2;
    knobBase.castShadow = true;
    knobGroup.add(knobBase);
    for (let k = 0; k < 8; k++) {
      const ka = (k / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.05), darkBrassMat);
      rib.position.set(Math.cos(ka) * 0.062, Math.sin(ka) * 0.062, 0);
      rib.rotation.z = ka;
      knobGroup.add(rib);
    }
    stage.scene.add(knobGroup);

    const applyCalibrationVal = (val) => {
      if (settled) return;
      currentVal = THREE.MathUtils.clamp(val, -4, 4);
      slider.value = currentVal.toFixed(2);
      readout.textContent = `${currentVal.toFixed(2)} BAR`;
      const tgt = targets[stepIdx].target;
      if (Math.abs(currentVal - tgt) <= 0.12) {
        settled = true;
        sound.playChoiceChime();
        readout.textContent = `${tgt.toFixed(2)} BAR · LOCKED`;
        readout.classList.add('ready');
        ledMat.color.setHex(0x22c55e);
        ledMat.emissive.setHex(0x22c55e);
        ledMat.emissiveIntensity = 2.4;

        setTimeout(() => {
          if (!container.isConnected || stage.disposed) return;
          if (stepIdx < targets.length - 1) {
            stepIdx += 1;
            settled = false;
            currentVal = targets[stepIdx].start;
            slider.value = String(currentVal);
            drawGaugeDial(dialCtx, targets[stepIdx].target);
            dialTex.needsUpdate = true;
            ledMat.color.setHex(0xd97706);
            ledMat.emissive.setHex(0xd97706);
            ledMat.emissiveIntensity = 1.4;
            readout.classList.remove('ready');
            readout.textContent = `${currentVal.toFixed(2)} BAR`;
            stepLbl.textContent = `07:30 AM · DAY SHIFT · ${targets[stepIdx].label}`;
            hint.textContent = `Now bring the needle smoothly to ${targets[stepIdx].target.toFixed(2)} BAR.`;
          } else {
            const disposeStage = activeCleanup;
            activeCleanup = () => {};
            disposeStage?.();
            onComplete?.();
          }
        }, 720);
      }
    };

    slider.addEventListener('input', () => {
      applyCalibrationVal(Number(slider.value));
    });

    // Allow direct horizontal drag on 3D canvas to rotate the brass valve knob
    let dragX = null;
    const onDown = (e) => {
      if (settled) return;
      e.preventDefault();
      try {
        stage.wrap.setPointerCapture(e.pointerId);
      } catch {}
      dragX = e.clientX;
    };
    const onMove = (e) => {
      if (dragX === null || settled) return;
      const delta = (e.clientX - dragX) * 0.025;
      dragX = e.clientX;
      applyCalibrationVal(currentVal + delta);
    };
    const onUp = () => {
      dragX = null;
    };
    stage.wrap.addEventListener('pointerdown', onDown);
    stage.wrap.addEventListener('pointermove', onMove);
    stage.wrap.addEventListener('pointerup', onUp);
    stage.wrap.addEventListener('pointercancel', onUp);

    stage.startLoop((dt, elapsed) => {
      const tremor = settled ? 0 : Math.sin(elapsed * 16) * 0.022;
      const needleAng = -((currentVal + tremor) / 4) * (Math.PI * 0.72);
      needlePivot.rotation.z += (needleAng - needlePivot.rotation.z) * Math.min(1, dt * 16);
      knobGroup.rotation.z = -currentVal * 1.15;
    });

    activeCleanup = () => {
      stage.wrap.removeEventListener('pointerdown', onDown);
      stage.wrap.removeEventListener('pointermove', onMove);
      stage.wrap.removeEventListener('pointerup', onUp);
      stage.wrap.removeEventListener('pointercancel', onUp);
      stage.dispose();
    };
  };

  mountChalkboardStage();
  return () => activeCleanup?.();
}
