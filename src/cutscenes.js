import { sound } from './audio.js';
import { PAPER_CUTSCENES } from './storyData.js';

const STOP_MOTION_MS = 1000 / 12; // Authentic 12fps stop-motion cadence

let cachedPaperGrain = null;
function getPaperGrainCanvas() {
  if (cachedPaperGrain) return cachedPaperGrain;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(128, 128);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 34;
    const v = Math.max(0, Math.min(255, 224 + n));
    d[i] = v;
    d[i + 1] = Math.max(0, v - 6);
    d[i + 2] = Math.max(0, v - 16);
    d[i + 3] = 28;
  }
  ctx.putImageData(img, 0, 0);
  // Subtle paper fibers
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.08)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 36; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const ang = Math.random() * Math.PI * 2;
    const len = 4 + Math.random() * 10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  cachedPaperGrain = c;
  return c;
}

function jitter(step, salt, amp = 1) {
  const v = Math.sin(step * 12.9898 + salt * 78.233) * 43758.5453;
  return ((v - Math.floor(v)) * 2 - 1) * amp;
}

function drawTornBand(ctx, yBase, height, w, fill, step, seed, tornAmp = 4.5, flipBottom = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(8, 5, 3, 0.45)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = flipBottom ? -4 : 6;
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (!flipBottom) {
    ctx.moveTo(-12, yBase + height + 14);
    ctx.lineTo(-12, yBase);
    for (let x = 0; x <= w + 18; x += 22) {
      const ny = yBase + jitter(step * 0.25, seed + x * 0.13, tornAmp);
      ctx.lineTo(x, ny);
    }
    ctx.lineTo(w + 16, yBase + height + 14);
  } else {
    ctx.moveTo(-12, yBase - 14);
    ctx.lineTo(w + 16, yBase - 14);
    ctx.lineTo(w + 16, yBase + height);
    for (let x = w + 16; x >= -12; x -= 22) {
      const ny = yBase + height + jitter(step * 0.25, seed + x * 0.13, tornAmp);
      ctx.lineTo(x, ny);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPaperDisc(ctx, x, y, r, fill, edge = 'rgba(255,244,220,0.45)') {
  ctx.save();
  ctx.shadowColor = 'rgba(10, 7, 4, 0.46)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawDioramaFrame(ctx, w, h, theme, p, step, grainPattern) {
  // Warm kraft paper desk base
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#2a1d17');
  bgGrad.addColorStop(1, '#140f0c');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const rx = jitter(step, 1, 0.0055);
  const tx = jitter(step, 2, 0.9);
  const ty = jitter(step, 3, 0.9);
  ctx.save();
  ctx.translate(w * 0.5 + tx, h * 0.5 + ty);
  ctx.rotate(rx);
  ctx.translate(-w * 0.5, -h * 0.5);

  if (theme === 'court_arcade') {
    const foldP = Math.max(0, Math.min(1, (p - 0.52) / 0.14));
    if (foldP < 0.5) {
      // Scene 1A: Sunset cardboard half-court + basketball through net
      drawTornBand(ctx, 0, h * 0.52, w, '#3d2434', step, 1, 3, true);
      drawTornBand(ctx, h * 0.14, h * 0.45, w, '#7e3b38', step, 2, 4, true);
      drawTornBand(ctx, h * 0.34, h * 0.35, w, '#c96f3b', step, 3, 4.5, true);
      drawPaperDisc(ctx, w * 0.24, h * 0.42, 46, '#f1b95a');

      // Asphalt cardstock ground
      drawTornBand(ctx, h * 0.64, h * 0.42, w, '#2a2a33', step, 4, 4);

      // Cut-paper backboard & orange rim
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.52)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#524c48';
      ctx.fillRect(w * 0.72, h * 0.24, 14, h * 0.44);
      ctx.fillStyle = '#efe7d6';
      ctx.fillRect(w * 0.63, h * 0.16, 108, 72);
      ctx.strokeStyle = '#c84b31';
      ctx.lineWidth = 4;
      ctx.strokeRect(w * 0.68, h * 0.21, 52, 34);
      // Net cardstock strips
      ctx.strokeStyle = '#e5dccb';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.61 + i * 9, h * 0.34);
        ctx.lineTo(w * 0.625 + i * 6, h * 0.43);
        ctx.stroke();
      }
      ctx.fillStyle = '#d9532f';
      ctx.fillRect(w * 0.59, h * 0.33, 50, 7);
      ctx.restore();

      // Arcing cut-paper basketball
      const shotT = Math.min(1, p / 0.48);
      const bx = w * (0.18 + shotT * 0.47);
      const by = h * (0.58 - Math.sin(shotT * Math.PI) * 0.38 + (shotT > 0.72 ? (shotT - 0.72) * 0.55 : 0));
      drawPaperDisc(ctx, bx, by, 21, '#d87028', '#2c1810');
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(bx - 19, by);
      ctx.lineTo(bx + 19, by);
      ctx.moveTo(bx, by - 19);
      ctx.lineTo(bx, by + 19);
      ctx.stroke();
    } else {
      // Scene 1B: Cardboard Arcade Token Slot
      drawTornBand(ctx, 0, h, w, '#1a1e2e', step, 10, 3);
      drawTornBand(ctx, h * 0.1, h * 0.85, w * 0.88, '#282d42', step, 11, 3.5);

      // Neon-paper bezel box
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.58)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#efe5d0';
      ctx.fillRect(w * 0.25, h * 0.16, w * 0.5, h * 0.68);
      ctx.fillStyle = '#181c29';
      ctx.fillRect(w * 0.29, h * 0.21, w * 0.42, h * 0.34);
      // Glowing arcade horizon lines
      ctx.strokeStyle = '#e59a3c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.31, h * 0.42);
      ctx.lineTo(w * 0.69, h * 0.42);
      ctx.stroke();
      ctx.fillStyle = '#e15d44';
      ctx.fillRect(w * 0.37, h * 0.29, 26, 44);
      ctx.fillStyle = '#4ba3c3';
      ctx.fillRect(w * 0.56, h * 0.28, 26, 46);

      // Coin slot
      ctx.fillStyle = '#c45b41';
      ctx.fillRect(w * 0.42, h * 0.61, w * 0.16, h * 0.16);
      ctx.fillStyle = '#12131a';
      ctx.fillRect(w * 0.49, h * 0.64, 8, 34);
      ctx.restore();

      // Spinning cut-paper Arcade Token dropping in
      const ct = Math.max(0, Math.min(1, (p - 0.58) / 0.32));
      const cy = h * (0.48 + ct * 0.18);
      const cw = Math.max(5, Math.abs(Math.cos(step * 0.55)) * 22);
      ctx.save();
      ctx.fillStyle = '#e6b85c';
      ctx.strokeStyle = '#9c6e21';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, cy, cw, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (cw > 12) {
        ctx.fillStyle = '#5c3c09';
        ctx.font = 'bold 14px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('1P', w * 0.5, cy + 5);
      }
      ctx.restore();
    }

    // Center cardboard page-fold wipe around foldP
    if (foldP > 0.05 && foldP < 0.95) {
      const wipeX = w * (1 - foldP);
      drawTornBand(ctx, 0, h, w * 0.18, '#e8dcc3', step, 14, 5);
      ctx.fillStyle = 'rgba(232, 220, 195, 0.85)';
      ctx.fillRect(wipeX - 18, 0, 36, h);
    }
  } else if (theme === 'rain_lamp') {
    // Deep indigo storm sky & window mullion
    drawTornBand(ctx, 0, h, w, '#1c2638', step, 20, 3);
    drawTornBand(ctx, 0, h * 0.36, w, '#2c394f', step, 21, 5, true);

    // Paper rain strips dropping at 12fps
    ctx.save();
    ctx.strokeStyle = 'rgba(182, 210, 238, 0.48)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const rxLine = ((i * 53 + step * 11) % (w + 60)) - 30;
      const ryLine = ((i * 41 + step * 29) % (h * 0.72));
      ctx.beginPath();
      ctx.moveTo(rxLine, ryLine);
      ctx.lineTo(rxLine - 10, ryLine + 24);
      ctx.stroke();
    }
    ctx.restore();

    // Kraft desk & paper lamp cone
    drawTornBand(ctx, h * 0.64, h * 0.42, w, '#473428', step, 22, 3);

    // Lamp cone glow (translucent yellow vellum)
    ctx.save();
    ctx.fillStyle = 'rgba(245, 203, 122, 0.22)';
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.32);
    ctx.lineTo(w * 0.68, h * 0.78);
    ctx.lineTo(w * 0.14, h * 0.78);
    ctx.closePath();
    ctx.fill();
    // Lamp neck & shade
    ctx.strokeStyle = '#8b95a5';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.70);
    ctx.lineTo(w * 0.19, h * 0.36);
    ctx.lineTo(w * 0.25, h * 0.32);
    ctx.stroke();
    ctx.fillStyle = '#d8a657';
    ctx.beginPath();
    ctx.moveTo(w * 0.21, h * 0.27);
    ctx.lineTo(w * 0.31, h * 0.33);
    ctx.lineTo(w * 0.19, h * 0.37);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Flipping notebook sheets -> 3 quiet layered cards
    const cardLift = Math.min(1, p / 0.75);
    const baseColors = ['#3c5a78', '#b88635', '#9e532b'];
    for (let i = 0; i < 3; i++) {
      const cx = w * (0.48 + i * 0.085);
      const cy = h * (0.56 - cardLift * (i * 0.035));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.18 + i * 0.14 + jitter(step, 30 + i, 0.015));
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = '#f2ead9';
      ctx.fillRect(-38, -26, 76, 52);
      ctx.fillStyle = baseColors[i];
      ctx.fillRect(-38, -10, 76, 10);
      ctx.restore();
    }
  } else if (theme === 'benguet_road') {
    // Layered cut-paper pine ridges & mist
    drawTornBand(ctx, 0, h, w, '#7e9fb3', step, 40, 3);
    drawTornBand(ctx, h * 0.28, h * 0.45, w, '#49675d', step, 41, 7);
    drawTornBand(ctx, h * 0.44, h * 0.40, w, '#2f4b44', step, 42, 6);

    // Sliding pine-tree cutouts
    for (let i = 0; i < 7; i++) {
      const px = ((i * 115 - step * 16) % (w + 120) + w + 120) % (w + 120) - 60;
      const py = h * 0.52 + (i % 2) * 14;
      ctx.save();
      ctx.fillStyle = i % 2 === 0 ? '#243c35' : '#1b2f2a';
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(px, py - 58);
      ctx.lineTo(px + 24, py + 12);
      ctx.lineTo(px - 24, py + 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Road strip + dashed center lines
    drawTornBand(ctx, h * 0.66, h * 0.40, w, '#36373f', step, 43, 3);
    ctx.fillStyle = '#ead8a6';
    for (let i = 0; i < 6; i++) {
      const lx = ((i * 130 - step * 24) % (w + 130) + w + 130) % (w + 130) - 65;
      ctx.fillRect(lx, h * 0.80, 56, 7);
    }

    // BENGUET cardboard arch
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#c8b9a1';
    ctx.fillRect(w * 0.16, h * 0.18, 16, h * 0.52);
    ctx.fillRect(w * 0.80, h * 0.18, 16, h * 0.52);
    ctx.fillStyle = '#ece1cc';
    ctx.fillRect(w * 0.14, h * 0.13, w * 0.70, 44);
    ctx.fillStyle = '#8b2f24';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BENGUET', w * 0.49, h * 0.13 + 30);
    ctx.restore();

    // Rolling paper scooter silhouette
    const sx = w * (0.28 + Math.sin(p * Math.PI) * 0.18);
    const sy = h * 0.72 + jitter(step, 49, 2.2);
    drawPaperDisc(ctx, sx - 28, sy + 20, 14, '#181a20', '#8b95a5');
    drawPaperDisc(ctx, sx + 28, sy + 20, 14, '#181a20', '#8b95a5');
    ctx.save();
    ctx.fillStyle = '#c63d2f';
    ctx.beginPath();
    ctx.moveTo(sx - 34, sy + 14);
    ctx.lineTo(sx - 8, sy - 6);
    ctx.lineTo(sx + 26, sy - 10);
    ctx.lineTo(sx + 38, sy + 14);
    ctx.closePath();
    ctx.fill();
    drawPaperDisc(ctx, sx + 6, sy - 24, 12, '#ede6d8', '#333');
    ctx.restore();
  } else {
    // 'ocean_lanterns': Golden ocean cardstock waves -> lanterns rising into starlit night
    const duskMix = Math.min(1, Math.max(0, (p - 0.45) / 0.45));
    drawTornBand(ctx, 0, h, w, duskMix > 0.5 ? '#121b2e' : '#2e3350', step, 60, 3);
    drawTornBand(ctx, h * 0.18, h * 0.48, w, duskMix > 0.6 ? '#2a3759' : '#d6823a', step, 61, 4.5);

    // Golden sun setting behind paper waves
    const sunY = h * (0.44 + duskMix * 0.24);
    drawPaperDisc(ctx, w * 0.5, sunY, 52, '#f5c258');

    // Undulating 12fps scalloped cardboard ocean wave strips
    const waveColors = ['#7c4a2d', '#493f4b', '#1b283d', '#111a2b'];
    for (let layer = 0; layer < 4; layer++) {
      const wy = h * (0.58 + layer * 0.085) + Math.sin(step * 0.45 + layer * 1.4) * 4;
      drawTornBand(ctx, wy, h * 0.28, w, waveColors[layer], step + layer, 70 + layer, 5.5);
    }

    // Floating warm paper lanterns rising upward
    for (let i = 0; i < 9; i++) {
      const lx = w * (0.14 + (i * 0.095)) + Math.sin(step * 0.25 + i) * 7;
      const ly = h * (0.82 - ((p * 0.92 + i * 0.08) % 0.88));
      const scale = 0.65 + (i % 3) * 0.22;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(jitter(step, 80 + i, 0.04));
      ctx.shadowColor = 'rgba(246, 185, 82, 0.55)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = i % 2 === 0 ? '#f6bd60' : '#f29e4c';
      ctx.fillRect(-9 * scale, -13 * scale, 18 * scale, 24 * scale);
      ctx.fillStyle = '#fff3d1';
      ctx.fillRect(-4 * scale, -2 * scale, 8 * scale, 9 * scale);
      ctx.restore();
    }
  }

  ctx.restore();

  // Tactile translucent paper grain overlay over entire diorama
  if (grainPattern) {
    ctx.save();
    ctx.fillStyle = grainPattern;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

const CINEMA_ICON_SOUND_ON = `
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
  </svg>
`;
const CINEMA_ICON_SOUND_OFF = `
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="22" y1="9" x2="16" y2="15" />
    <line x1="16" y1="9" x2="22" y2="15" />
  </svg>
`;

export class CinemaCutsceneManager {
  constructor({ layerEl, onPauseControls, onPauseMainRender }) {
    this.layerEl = layerEl;
    this.onPauseControls = onPauseControls;
    this.onPauseMainRender = onPauseMainRender;
    this._open = false;
    this._cleanup = null;
  }

  isOpen() {
    return this._open;
  }

  close() {
    this._cleanup?.();
    this._cleanup = null;
    this._open = false;
    if (this.layerEl) {
      this.layerEl.classList.remove('active', 'cinema-fading-out');
      this.layerEl.classList.add('hidden');
      this.layerEl.innerHTML = '';
    }
    this.onPauseMainRender?.(false);
    this.onPauseControls?.();
  }

  open(chapterId, { mode = 'video', isReplay = false, onBeforeFadeOut = null, onComplete = null } = {}) {
    const config = PAPER_CUTSCENES[chapterId];
    if (!config || !this.layerEl) {
      onBeforeFadeOut?.();
      onComplete?.();
      return;
    }

    if (this._cleanup) {
      this._cleanup();
      this._cleanup = null;
    }

    const layer = this.layerEl;
    let destroyed = false;
    let finishing = false;
    let rafId = null;
    let activeVideo = null;
    let unsubMute = null;
    let fadePauseTimer = null;
    let blackHoldTimer = null;
    let fadeOutEndTimer = null;
    let keyHandler = null;
    let phase = 'diorama';
    let photoIdx = 0;

    const photos = Array.isArray(config.photos) ? config.photos : [];
    const totalPhotos = photos.length;

    this._open = true;
    layer.innerHTML = '';
    layer.classList.remove('hidden', 'active', 'cinema-fading-out');
    void layer.offsetWidth;
    layer.classList.add('active');
    this.onPauseControls?.();

    // Let the 3D camera push stay smooth as the black cinema veil fades in
    fadePauseTimer = setTimeout(() => {
      if (!destroyed) {
        this.onPauseMainRender?.(true);
      }
    }, 320);

    const clearTimers = () => {
      if (fadePauseTimer) {
        clearTimeout(fadePauseTimer);
        fadePauseTimer = null;
      }
      if (blackHoldTimer) {
        clearTimeout(blackHoldTimer);
        blackHoldTimer = null;
      }
      if (fadeOutEndTimer) {
        clearTimeout(fadeOutEndTimer);
        fadeOutEndTimer = null;
      }
    };

    const stopDioramaLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const stopVideo = () => {
      sound.setCutsceneDuck(false);
      unsubMute?.();
      unsubMute = null;
      if (activeVideo) {
        try {
          activeVideo.pause();
          activeVideo.removeAttribute('src');
          activeVideo.load();
        } catch {}
        activeVideo = null;
      }
    };

    const detachKey = () => {
      if (keyHandler) {
        window.removeEventListener('keydown', keyHandler);
        keyHandler = null;
      }
    };

    const forceTeardown = () => {
      if (destroyed) return;
      destroyed = true;
      clearTimers();
      detachKey();
      stopDioramaLoop();
      stopVideo();
    };

    this._cleanup = forceTeardown;

    const finishWithCinemaFade = () => {
      if (destroyed || finishing) return;
      finishing = true;
      clearTimers();
      detachKey();
      stopDioramaLoop();
      stopVideo();

      // Fade inner stage content cleanly to pure black
      const stageNode = layer.firstElementChild;
      if (stageNode) {
        stageNode.classList.add('cinema-stage-fadeout');
      }

      // Mount next gameplay / UI step behind the black veil before revealing it
      blackHoldTimer = setTimeout(() => {
        if (destroyed) return;
        onBeforeFadeOut?.();
        layer.classList.add('cinema-fading-out');

        fadeOutEndTimer = setTimeout(() => {
          if (destroyed) return;
          destroyed = true;
          this._cleanup = null;
          this._open = false;
          layer.classList.remove('active', 'cinema-fading-out');
          layer.classList.add('hidden');
          layer.innerHTML = '';
          this.onPauseMainRender?.(false);
          this.onPauseControls?.();
          onComplete?.();
        }, 380);
      }, 280);
    };

    const triggerSkip = () => {
      if (destroyed || finishing) return;
      sound.playPaperCrinkle();
      if (phase === 'diorama' && mode === 'both' && totalPhotos > 0) {
        enterPhotoPhase();
      } else {
        finishWithCinemaFade();
      }
    };

    keyHandler = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerSkip();
      }
    };
    window.addEventListener('keydown', keyHandler);

    // Preload real memory photos quietly in background
    photos.forEach((p) => {
      const img = new Image();
      img.src = p.src;
    });

    const renderPhotoCard = () => {
      if (destroyed || finishing || totalPhotos === 0) {
        finishWithCinemaFade();
        return;
      }
      const item = photos[photoIdx];
      const isLast = photoIdx >= totalPhotos - 1;
      const tiltDeg = photoIdx % 2 === 0 ? -1.0 : 0.9;
      const hasStack = totalPhotos > 1;
      const badgeLabel = String(config.badge || '').replace('MEMORY REEL', 'MEMORIES');

      layer.innerHTML = `
        <div class="cinema-photo-stage">
          <div class="cinema-photo-topbar">
            <div class="cinema-photo-header">
              <span class="cinema-whisper-kicker">${badgeLabel}</span>
              <h2 class="cinema-photo-title">${config.title}</h2>
            </div>
            <button type="button" class="cinema-pill-btn cinema-skip-btn" id="btn-cinema-skip">
              ${isReplay ? 'Close ›' : 'Skip ›'}
            </button>
          </div>

          <div class="cinema-photo-gallery ${config.slowReveal ? 'slow-reveal' : ''}">
            <div class="paper-card-stack ${hasStack ? 'has-stack' : ''}">
              ${hasStack ? '<div class="paper-stack-ghost ghost-back"></div><div class="paper-stack-ghost ghost-mid"></div>' : ''}
              <figure class="paper-photo-card" id="paper-photo-card" style="--card-tilt:${tiltDeg}deg">
                <span class="paper-tape tape-tl" aria-hidden="true"></span>
                <span class="paper-tape tape-tr" aria-hidden="true"></span>
                <div class="paper-photo-well cinema-photo-well">
                  <img class="paper-photo-img" src="${item.src}" alt="${item.stamp}" draggable="false" />
                </div>
                <figcaption class="paper-photo-meta">
                  <div class="paper-meta-head">
                    <span class="paper-stamp">${item.stamp}</span>
                    <span class="paper-counter">${photoIdx + 1} / ${totalPhotos}</span>
                  </div>
                  <p class="paper-caption">${item.caption}</p>
                </figcaption>
              </figure>
            </div>

            <div class="paper-nav-row cinema-photo-nav">
              <button type="button" class="btn-outline paper-nav-btn" id="btn-photo-prev" ${photoIdx === 0 ? 'disabled' : ''}>
                ‹ Prev
              </button>
              <div class="paper-progress-dots" aria-hidden="true">
                ${photos
                  .map((_, i) => `<span class="paper-dot ${i === photoIdx ? 'active' : ''}"></span>`)
                  .join('')}
              </div>
              <button type="button" class="btn-primary paper-next-btn" id="btn-photo-next">
                ${isLast ? 'Continue ›' : 'Next Photo ›'}
              </button>
            </div>
          </div>
        </div>
      `;

      const skipBtn = layer.querySelector('#btn-cinema-skip');
      const cardEl = layer.querySelector('#paper-photo-card');
      const prevBtn = layer.querySelector('#btn-photo-prev');
      const nextBtn = layer.querySelector('#btn-photo-next');

      const advancePhoto = () => {
        if (destroyed || finishing) return;
        if (photoIdx < totalPhotos - 1) {
          sound.playTapeStick();
          photoIdx += 1;
          renderPhotoCard();
        } else {
          sound.playPaperCrinkle();
          finishWithCinemaFade();
        }
      };

      skipBtn?.addEventListener('click', triggerSkip);
      prevBtn?.addEventListener('click', () => {
        if (photoIdx <= 0 || destroyed || finishing) return;
        sound.playTapeStick();
        photoIdx -= 1;
        renderPhotoCard();
      });
      nextBtn?.addEventListener('click', advancePhoto);
      cardEl?.addEventListener('click', advancePhoto);
    };

    function enterPhotoPhase() {
      if (destroyed || finishing) return;
      phase = 'photos';
      stopDioramaLoop();
      stopVideo();
      sound.playPaperCrinkle();
      if (totalPhotos === 0) {
        finishWithCinemaFade();
        return;
      }
      photoIdx = 0;
      renderPhotoCard();
    }

    const bindCinemaControls = () => {
      const skipBtn = layer.querySelector('#btn-cinema-skip');
      const muteBtn = layer.querySelector('#btn-cinema-mute');

      const renderMuteBtn = (muted) => {
        if (!muteBtn) return;
        muteBtn.innerHTML = muted ? `${CINEMA_ICON_SOUND_OFF}<span>Muted</span>` : `${CINEMA_ICON_SOUND_ON}<span>Sound</span>`;
      };

      renderMuteBtn(Boolean(sound.muted));
      unsubMute = sound.onMuteChange((m) => {
        if (activeVideo) activeVideo.muted = Boolean(m);
        renderMuteBtn(Boolean(m));
      });

      muteBtn?.addEventListener('click', () => {
        const nextMuted = !sound.muted;
        sound.setMuted(nextMuted);
        if (!nextMuted) sound.playClick();
      });
      skipBtn?.addEventListener('click', triggerSkip);
    };

    const buildVideoShell = (mediaMarkup) => {
      const kickerLabel = String(config.badge || '')
        .replace('SCRAPBOOK', 'CUTSCENE')
        .replace('MEMORY REEL', 'CUTSCENE');

      layer.innerHTML = `
        <div class="cinema-video-stage">
          ${mediaMarkup}
          <div class="cinema-vignette-scrim" aria-hidden="true"></div>
          <div class="cinema-title-whisper" aria-hidden="true">
            <span class="cinema-whisper-kicker">${kickerLabel}</span>
            <h2 class="cinema-whisper-title">${config.title}</h2>
          </div>
          ${config.introCaption ? `<p class="cinema-subtitle-whisper" aria-hidden="true">${config.introCaption}</p>` : ''}
          <div class="cinema-controls-bar">
            <button type="button" class="cinema-pill-btn" id="btn-cinema-mute" aria-label="Toggle audio"></button>
            <button type="button" class="cinema-pill-btn cinema-skip-btn" id="btn-cinema-skip">Skip ›</button>
          </div>
          <button type="button" class="btn-primary cinema-tap-play hidden" id="btn-cinema-tap-play">
            Tap to Play Cutscene
          </button>
          <div class="cinema-progress-track">
            <div class="cinema-progress-fill" id="cinema-video-fill"></div>
          </div>
        </div>
      `;
      bindCinemaControls();
    };

    function runFallbackDiorama() {
      if (destroyed || finishing) return;
      phase = 'diorama';
      sound.playPaperCrinkle();

      const durationMs = config.slowReveal ? 5100 : 4400;
      buildVideoShell('<canvas class="cinema-video" id="cinema-diorama-canvas" width="1280" height="720"></canvas>');

      const canvas = layer.querySelector('#cinema-diorama-canvas');
      const fillEl = layer.querySelector('#cinema-video-fill');
      const ctx = canvas.getContext('2d');
      const grainPattern = ctx.createPattern(getPaperGrainCanvas(), 'repeat');

      const startTime = performance.now();
      let lastStep = -1;

      const tick = (now) => {
        if (destroyed || finishing || phase !== 'diorama') return;
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        if (fillEl) fillEl.style.width = `${Math.round(progress * 100)}%`;

        const step = Math.floor(elapsed / STOP_MOTION_MS);
        if (step !== lastStep) {
          lastStep = step;
          drawDioramaFrame(ctx, canvas.width, canvas.height, config.fallbackTheme, progress, step, grainPattern);
        }

        if (progress >= 1) {
          if (mode === 'video' || totalPhotos === 0) {
            finishWithCinemaFade();
          } else {
            enterPhotoPhase();
          }
          return;
        }
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    }

    function runOmniVideo(videoSrc) {
      if (destroyed || finishing) return;
      phase = 'diorama';
      sound.playPaperCrinkle();
      sound.setCutsceneDuck(true);

      buildVideoShell('<video class="cinema-video" id="cinema-omni-video" playsinline preload="auto"></video>');

      const video = layer.querySelector('#cinema-omni-video');
      const tapBtn = layer.querySelector('#btn-cinema-tap-play');
      const fillEl = layer.querySelector('#cinema-video-fill');
      activeVideo = video;
      video.muted = Boolean(sound.muted);

      video.addEventListener('timeupdate', () => {
        if (!fillEl || !video.duration) return;
        fillEl.style.width = `${Math.min(100, (video.currentTime / video.duration) * 100).toFixed(2)}%`;
      });

      video.addEventListener('ended', () => {
        if (mode === 'video' || totalPhotos === 0) {
          sound.playPaperCrinkle();
          finishWithCinemaFade();
        } else {
          enterPhotoPhase();
        }
      });

      video.addEventListener('error', () => {
        if (destroyed || finishing || phase !== 'diorama') return;
        stopVideo();
        runFallbackDiorama();
      });

      tapBtn?.addEventListener('click', () => {
        tapBtn.classList.add('hidden');
        video.play().catch(() => {
          if (mode === 'video' || totalPhotos === 0) finishWithCinemaFade();
          else enterPhotoPhase();
        });
      });

      // Launch synchronously within the user gesture stack so unmuted Omni video plays cleanly
      video.src = videoSrc;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (!destroyed && !finishing && phase === 'diorama') {
            tapBtn?.classList.remove('hidden');
          }
        });
      }
    }

    if (mode === 'photos') {
      enterPhotoPhase();
    } else if (config.videoSrc) {
      runOmniVideo(config.videoSrc);
    } else {
      runFallbackDiorama();
    }
  }
}
