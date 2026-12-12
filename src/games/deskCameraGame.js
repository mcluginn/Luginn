import { sound } from '../audio.js';

export function mountDeskCameraGame(container, { backdrop, world, controls, savedNote, onSaveNote, onSnapPhoto, onComplete }) {
  const webglEl = document.getElementById('webgl-container');
  let snappedDataUrl = null;
  let activeCleanup = () => {};

  const restoreViewfinderEffects = () => {
    backdrop?.classList.remove('viewfinder-mode');
    if (webglEl) webglEl.style.filter = '';
    controls?.setLookOnly(false);
  };

  // PHASE A: Live 3D DSLR Optical Viewfinder over the real 3D loft
  const mountViewfinderStage = () => {
    backdrop?.classList.add('viewfinder-mode');
    controls?.setLookOnly(true);

    container.innerHTML = `
      <div class="dslr-hud">
        <div class="dslr-top-row">
          <span class="dslr-chip">RAW · 50mm f/1.8 · ISO 400</span>
          <span class="dslr-chip" id="af-chip">MF · DRAG ROOM TO AIM</span>
        </div>

        <div class="dslr-reticle" id="dslr-reticle">
          <span class="reticle-corner tl"></span>
          <span class="reticle-corner tr"></span>
          <span class="reticle-corner bl"></span>
          <span class="reticle-corner br"></span>
          <span class="reticle-dot"></span>
        </div>

        <div class="dslr-bottom-controls">
          <div class="focus-ring-wrap">
            <span class="dslr-chip">FOCUS RING</span>
            <input type="range" id="focus-ring" class="cal-slider" min="0" max="100" value="18" />
          </div>
          <button type="button" class="shutter-btn" id="btn-dslr-shutter" aria-label="Take Photo">
            <span class="shutter-inner"></span>
          </button>
        </div>
      </div>
    `;

    const focusSlider = container.querySelector('#focus-ring');
    const reticle = container.querySelector('#dslr-reticle');
    const afChip = container.querySelector('#af-chip');
    const shutterBtn = container.querySelector('#btn-dslr-shutter');

    let inFocus = false;
    let lockedOnce = false;

    const applyBlur = () => {
      const v = Number(focusSlider.value);
      const dist = Math.abs(v - 50);
      const blurPx = Math.max(0, (dist - 6) * 0.16);
      if (webglEl) webglEl.style.filter = blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px)` : '';

      inFocus = dist <= 8;
      reticle.classList.toggle('locked', inFocus);
      if (inFocus) {
        afChip.textContent = 'AF LOCK · READY';
        if (!lockedOnce) {
          lockedOnce = true;
          sound.playFocusBeep();
        }
      } else {
        lockedOnce = false;
        afChip.textContent = 'SPIN FOCUS RING TO SHARPEN';
      }
    };

    focusSlider.addEventListener('input', applyBlur);
    applyBlur();

    shutterBtn.addEventListener('click', () => {
      sound.playShutter();
      if (webglEl) webglEl.style.filter = '';
      snappedDataUrl = world?.capturePhotoDataUrl() || null;
      onSnapPhoto?.(snappedDataUrl);

      // Brief mirror-blackout blink
      const blink = document.createElement('div');
      blink.className = 'shutter-blink';
      container.appendChild(blink);
      setTimeout(() => {
        restoreViewfinderEffects();
        mountDeskWakeStage();
      }, 220);
    });

    activeCleanup = restoreViewfinderEffects;
  };

  // PHASE B: Developed Snapshot + RGB Workstation + Drone Hover Test + Birthday Phone
  const mountDeskWakeStage = () => {
    let monitorsOn = false;
    let droneDone = false;
    let droneHolding = false;
    let dronePct = 0;
    let droneRafId = null;
    let phoneUnlocked = false;
    let rgbSelected = '#38bdf8';

    container.innerHTML = `
      <div class="exp-stack">
        ${
          snappedDataUrl
            ? `
          <div class="snap-print-card">
            <img src="${snappedDataUrl}" alt="Snapshot of the loft" class="snap-print-img" />
            <p class="exp-whisper">“Dati hinihiram ko lang camera ng mga tito ko para kalikutin yung focus ring.”</p>
          </div>
        `
            : ''
        }

        <div class="desk-item-card">
          <div class="shift-head">
            <span class="exp-micro-label">WORKSTATION &amp; RGB</span>
            <span class="shift-status" id="mon-status">STANDBY</span>
          </div>
          <p class="exp-whisper" id="mon-caption">Power up the rig and pick your late-night desk glow.</p>
          <button type="button" class="btn-outline" id="btn-desk-power">Power On Rig</button>
          <div class="desk-rgb-row hidden" id="desk-rgb-row">
            <button type="button" class="rgb-swatch active" data-rgb="#38bdf8" style="--swatch:#38bdf8">Gojo Cyan</button>
            <button type="button" class="rgb-swatch" data-rgb="#fbbf24" style="--swatch:#fbbf24">Warm Gold</button>
            <button type="button" class="rgb-swatch" data-rgb="#f43f5e" style="--swatch:#f43f5e">Crimson</button>
            <button type="button" class="rgb-swatch" data-rgb="#34d399" style="--swatch:#34d399">Emerald</button>
          </div>
        </div>

        <div class="desk-item-card">
          <div class="shift-head">
            <span class="exp-micro-label">DESK DRONE TEST</span>
            <span class="shift-status" id="drone-status">GROUNDED</span>
          </div>
          <p class="exp-whisper" id="drone-caption">Hold to lift and stabilize the quadcopter above the loft desk.</p>
          <button type="button" class="btn-outline drone-hold-btn" id="btn-drone-hover">Hold to Launch Drone (0%)</button>
        </div>

        <div class="desk-item-card">
          <div class="shift-head">
            <span class="exp-micro-label">PHONE · 12:00 AM</span>
            <span class="shift-status" id="phone-status">LOCKED</span>
          </div>
          <div id="slide-unlock-wrap">
            <input type="range" id="slide-unlock" class="slide-unlock" min="0" max="100" value="0" />
            <span class="slide-hint">Slide across to unlock</span>
          </div>
          <div class="hidden" id="phone-unlocked-body">
            <p class="exp-whisper">“Happy birthday. Labas ka muna saglit sa terrace.”</p>
            <div class="capsule-note-box" style="margin-top:8px;">
              <label for="capsule-note-field">Optional: one quiet note for next year</label>
              <input id="capsule-note-field" class="capsule-note-input" maxlength="140" placeholder="e.g., Makapag-basketball ulit pag may time." />
            </div>
          </div>
        </div>

        <button type="button" class="btn-primary" id="btn-desk-done" disabled>Unlock Terrace</button>
      </div>
    `;

    const monStatus = container.querySelector('#mon-status');
    const monCaption = container.querySelector('#mon-caption');
    const powerBtn = container.querySelector('#btn-desk-power');
    const rgbRow = container.querySelector('#desk-rgb-row');
    const droneStatus = container.querySelector('#drone-status');
    const droneCaption = container.querySelector('#drone-caption');
    const droneBtn = container.querySelector('#btn-drone-hover');
    const slideWrap = container.querySelector('#slide-unlock-wrap');
    const slideInput = container.querySelector('#slide-unlock');
    const phoneStatus = container.querySelector('#phone-status');
    const phoneBody = container.querySelector('#phone-unlocked-body');
    const noteInput = container.querySelector('#capsule-note-field');
    const doneBtn = container.querySelector('#btn-desk-done');
    if (noteInput) noteInput.value = savedNote || '';

    const checkReady = () => {
      if (monitorsOn && droneDone && phoneUnlocked) doneBtn.disabled = false;
    };

    powerBtn.addEventListener('click', () => {
      if (monitorsOn) return;
      monitorsOn = true;
      sound.playPowerUp();
      world?.setDeskPowered(true);
      world?.setDeskRgbTheme(rgbSelected);
      monStatus.textContent = 'ONLINE';
      monStatus.classList.add('ready');
      monCaption.textContent = 'Used to borrow gadgets just to explore them. Now it is all mine.';
      powerBtn.classList.add('hidden');
      rgbRow.classList.remove('hidden');
      checkReady();
    });

    rgbRow.querySelectorAll('.rgb-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        rgbSelected = btn.dataset.rgb || '#38bdf8';
        rgbRow.querySelectorAll('.rgb-swatch').forEach((b) => b.classList.toggle('active', b === btn));
        sound.playClick();
        world?.setDeskRgbTheme(rgbSelected);
      });
    });

    const tickDrone = () => {
      if (droneDone) {
        droneRafId = null;
        return;
      }
      if (droneHolding) {
        dronePct = Math.min(100, dronePct + 1.5);
        droneBtn.textContent = `Stabilizing... (${Math.round(dronePct)}%)`;
        if (dronePct >= 100) {
          droneDone = true;
          droneHolding = false;
          droneStatus.textContent = 'HOVER STABLE';
          droneStatus.classList.add('ready');
          droneCaption.textContent = 'Quadcopter hovering steady above the loft desk.';
          droneBtn.textContent = 'Hover Verified ✓';
          droneBtn.disabled = true;
          sound.playChoiceChime();
          checkReady();
          droneRafId = null;
          return;
        }
      } else {
        dronePct = Math.max(0, dronePct - 0.8);
        droneBtn.textContent = dronePct > 1 ? `Hold to Launch Drone (${Math.round(dronePct)}%)` : 'Hold to Launch Drone (0%)';
        if (dronePct <= 0) {
          world?.setDroneHover(false);
          droneRafId = null;
          return;
        }
      }
      droneRafId = requestAnimationFrame(tickDrone);
    };

    const startDroneHold = (e) => {
      if (droneDone) return;
      e.preventDefault();
      droneHolding = true;
      world?.setDroneHover(true);
      sound.playTone(320, 0.08, 'triangle', 0.04);
      if (!droneRafId) droneRafId = requestAnimationFrame(tickDrone);
    };
    const endDroneHold = () => {
      if (!droneHolding || droneDone) return;
      droneHolding = false;
      if (!droneDone) world?.setDroneHover(false);
    };

    droneBtn.addEventListener('pointerdown', startDroneHold);
    droneBtn.addEventListener('pointerup', endDroneHold);
    droneBtn.addEventListener('pointercancel', endDroneHold);
    droneBtn.addEventListener('pointerleave', endDroneHold);

    slideInput.addEventListener('input', () => {
      if (phoneUnlocked) return;
      if (Number(slideInput.value) >= 88) {
        phoneUnlocked = true;
        sound.playClick();
        slideWrap.classList.add('hidden');
        phoneBody.classList.remove('hidden');
        phoneStatus.textContent = 'UNLOCKED';
        phoneStatus.classList.add('ready');
        checkReady();
      }
    });

    doneBtn.addEventListener('click', () => {
      sound.playClick();
      world?.setDroneHover(false);
      onSaveNote?.(noteInput ? noteInput.value.trim() : '');
      onComplete?.();
    });

    activeCleanup = () => {
      if (droneRafId) cancelAnimationFrame(droneRafId);
      droneRafId = null;
      world?.setDroneHover(false);
      restoreViewfinderEffects();
    };
  };

  mountViewfinderStage();
  return () => activeCleanup?.();
}
