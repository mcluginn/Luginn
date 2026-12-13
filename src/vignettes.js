import { CHAPTERS, FINALE_THEME, GAME_META, PAPER_CUTSCENES } from './storyData.js';
import { sound } from './audio.js';
import { mountBasketballGame } from './games/basketballGame.js';
import { mountArcadeGame } from './games/arcadeGame.js';
import { mountRainyNightGame } from './games/rainyNightGame.js';
import { mountDeskCameraGame } from './games/deskCameraGame.js?v=45';
import { mountCuriousKidGame } from './games/curiousKidGame.js';

export class VignetteManager {
  constructor({ backdrop, badgeEl, titleEl, bodyEl, closeBtn, onPauseControls, onPauseMainRender }) {
    this.backdrop = backdrop;
    this.cardEl = backdrop.querySelector('.modal-card');
    this.badgeEl = badgeEl;
    this.titleEl = titleEl;
    this.bodyEl = bodyEl;
    this.closeBtn = closeBtn;
    this.onPauseControls = onPauseControls;
    this.onPauseMainRender = onPauseMainRender;

    this._open = false;
    this._onAbort = null;
    this._cleanup = null;
    this.closeBtn.addEventListener('click', () => {
      sound.playClick();
      const abort = this._onAbort;
      this.close();
      abort?.();
    });
  }

  isOpen() {
    return this._open;
  }

  setGameTheme(gameTheme = null, bgmTrack = null) {
    if (gameTheme) {
      this.backdrop.dataset.gameTheme = gameTheme;
    } else {
      delete this.backdrop.dataset.gameTheme;
    }
    if (bgmTrack) {
      sound.setBgmTrack(bgmTrack);
    }
  }

  _show(
    badge,
    title,
    { gameStage = false, paperMode = false, pauseMainRender = false, gameTheme = null, bgmTrack = null, onAbort = null } = {}
  ) {
    this._cleanup?.();
    this._cleanup = null;
    this._open = true;
    this._onAbort = onAbort;
    this.badgeEl.textContent = badge;
    this.titleEl.textContent = title;
    this.bodyEl.innerHTML = '';
    this.backdrop.classList.remove('viewfinder-mode');
    this.setGameTheme(gameTheme, bgmTrack);
    this.cardEl?.classList.toggle('game-stage', gameStage);
    this.cardEl?.classList.toggle('paper-cutscene-mode', Boolean(paperMode));
    this.backdrop.classList.remove('hidden');
    this.onPauseControls?.(true);
    this.onPauseMainRender?.(pauseMainRender);
  }

  close() {
    this._cleanup?.();
    this._cleanup = null;
    this._open = false;
    this._onAbort = null;
    this.backdrop.classList.remove('viewfinder-mode');
    delete this.backdrop.dataset.gameTheme;
    this.cardEl?.classList.remove('game-stage');
    this.cardEl?.classList.remove('paper-cutscene-mode');
    const webglEl = document.getElementById('webgl-container');
    if (webglEl) webglEl.style.filter = '';
    this.backdrop.classList.add('hidden');
    this.bodyEl.innerHTML = '';
    sound.setBgmTrack('room');
    this.onPauseControls?.(false);
    this.onPauseMainRender?.(false);
  }

  // ACT I: Dusk Barangay Half-Court -> Arcade Fighter & Street Jolen
  openChildhoodExperience(onFinished) {
    this._show('ACT I · FIRST LOVE', 'Dusk Half-Court', {
      gameStage: true,
      pauseMainRender: true,
      gameTheme: 'basketball',
      bgmTrack: 'court'
    });
    this._cleanup = mountBasketballGame(this.bodyEl, {
      onComplete: () => {
        if (!this._open) return;
        this.titleEl.textContent = 'The Arcade & Street';
        this.setGameTheme('arcade', 'court');
        this._cleanup = mountArcadeGame(this.bodyEl, {
          onComplete: () => {
            this.close();
            onFinished?.();
          }
        });
      }
    });
  }

  // ACT I PART 1B: Tito's Borrowed Keypad Phone -> Childhood Math & Blueprint Gears
  openCuriousKidExperience(onFinished) {
    this._show('ACT I · PART 1B', 'Tito’s Keypad Phone', {
      gameStage: true,
      pauseMainRender: true,
      gameTheme: 'phone',
      bgmTrack: 'tinker'
    });
    this._cleanup = mountCuriousKidGame(this.bodyEl, {
      onStageChange: (title) => {
        if (this._open && title) {
          this.titleEl.textContent = title;
          this.setGameTheme('blueprint', 'tinker');
        }
      },
      onComplete: () => {
        this.close();
        onFinished?.();
      }
    });
  }

  // ACT II: Chalkboard Closure -> Analog Calibration Dial
  openRainyGrindExperience(onFinished) {
    this._show('ACT II · THE QUIET HOURS', 'By the Rainy Window', {
      gameStage: true,
      pauseMainRender: true,
      gameTheme: 'rainy',
      bgmTrack: 'study'
    });
    this._cleanup = mountRainyNightGame(this.bodyEl, {
      onComplete: () => {
        this.close();
        onFinished?.();
      }
    });
  }

  // ACT III: Live 3D DSLR Optical Viewfinder -> Workstation Power -> Phone Unlock
  openQuietDeskExperience(world, controls, savedNote, onSaveNote, onSnapPhoto, onFinished) {
    this._show('ACT III · BORROWED TO BUILT', 'The Desk', {
      gameStage: true,
      pauseMainRender: false,
      gameTheme: 'desk',
      bgmTrack: 'desk'
    });
    this._cleanup = mountDeskCameraGame(this.bodyEl, {
      backdrop: this.backdrop,
      world,
      controls,
      savedNote,
      onSaveNote,
      onSnapPhoto,
      onComplete: () => {
        this.close();
        onFinished?.();
      }
    });
  }

  openCakeBlowout(world, onCandlesOut) {
    this._show('EPILOGUE · MAKE A WISH', FINALE_THEME.title);
    let progress = 0;
    let holding = false;
    let extinguishedCount = 0;
    let rafId = null;
    let finishTimer = null;
    let candlesDone = false;

    const wrap = document.createElement('div');
    wrap.className = 'cake-blow-wrap';
    wrap.innerHTML = `
      <p class="cake-wish-prompt" id="cake-prompt">
        Take a quiet breath, make one wish for the year ahead, then press and hold to blow out the five candles.
      </p>
      <button type="button" class="blow-ring-btn" id="btn-blow-cake">
        <span id="blow-pct">0%</span>
        <span>HOLD TO BLOW</span>
      </button>
      <div class="meter-bar blow-meter" id="blow-meter-wrap">
        <div class="meter-fill" id="blow-fill"></div>
      </div>
      <span class="dialogue-progress-hint" id="blow-status">5 candles lit</span>
    `;
    this.bodyEl.appendChild(wrap);

    const promptEl = wrap.querySelector('#cake-prompt');
    const btn = wrap.querySelector('#btn-blow-cake');
    const meterWrap = wrap.querySelector('#blow-meter-wrap');
    const pctEl = wrap.querySelector('#blow-pct');
    const fillEl = wrap.querySelector('#blow-fill');
    const statusEl = wrap.querySelector('#blow-status');

    this._cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (finishTimer) clearTimeout(finishTimer);
      finishTimer = null;
    };

    const tick = () => {
      if (!this._open || candlesDone) return;
      if (holding) {
        progress = Math.min(100, progress + 1.45);
      } else {
        progress = Math.max(0, progress - 0.35);
      }

      const pct = Math.round(progress);
      pctEl.textContent = `${pct}%`;
      fillEl.style.width = `${pct}%`;

      const targetOut = Math.min(5, Math.floor((progress / 100) * 5));
      if (targetOut > extinguishedCount) {
        extinguishedCount = targetOut;
        world?.extinguishCandles(extinguishedCount);
        sound.playCandleBlow();
        const remaining = 5 - extinguishedCount;
        statusEl.textContent =
          remaining > 0 ? `${remaining} candle${remaining === 1 ? '' : 's'} remaining` : 'Wish made.';
      }

      if (progress >= 100 && !candlesDone) {
        candlesDone = true;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        sound.playBirthdayChime();
        sound.playDoorUnlock();
        world?.releasePersonalLantern();
        world?.startFireworksShow({
          duration: 22,
          onLaunch: () => sound.playFireworkLaunch(),
          onBurst: () => sound.playFireworkBurst()
        });
        btn.classList.add('hidden');
        meterWrap.classList.add('hidden');
        promptEl.textContent = 'Wish made. Look up at the night sky.';
        statusEl.textContent = 'Fireworks lighting up the terrace...';
        this.backdrop.classList.add('viewfinder-mode');
        finishTimer = setTimeout(() => {
          finishTimer = null;
          this.close();
          onCandlesOut?.();
        }, 650);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const startHold = (e) => {
      e.preventDefault();
      holding = true;
    };
    const endHold = () => {
      holding = false;
    };

    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', endHold);
    btn.addEventListener('pointercancel', endHold);
    btn.addEventListener('pointerleave', endHold);

    rafId = requestAnimationFrame(tick);
  }

  openKeepsakeSummary({ customNote, snappedPhoto, onReplay, onFreeExplore, onOpenScrapbook }) {
    this._show('BIRTHDAY KEEPSAKE', FINALE_THEME.title);

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;

    const previewImg = document.createElement('img');
    previewImg.className = 'keepsake-preview-img';
    previewImg.alt = 'Birthday Keepsake Card';
    this.bodyEl.appendChild(previewImg);

    const actions = document.createElement('div');
    actions.className = 'keepsake-actions';
    actions.innerHTML = `
      <button type="button" class="btn-primary" id="btn-download-card">Save Keepsake Card (PNG)</button>
      ${onOpenScrapbook ? '<button type="button" class="btn-outline" id="btn-keepsake-scrapbook">Open Memory Scrapbook</button>' : ''}
      <div class="keepsake-actions-row">
        <button type="button" class="btn-outline" id="btn-explore-balcony">Stay on Terrace</button>
        <button type="button" class="btn-secondary" id="btn-replay-story">Replay Walk</button>
      </div>
    `;
    this.bodyEl.appendChild(actions);

    const drawCard = (portraitImg, snapImg) => {
      const ctx = canvas.getContext('2d');

      // Deep espresso bookcloth border frame
      ctx.fillStyle = '#1b1410';
      ctx.fillRect(0, 0, 1080, 1350);

      // Warm linen-parchment postcard stock
      const cardPad = 36;
      const cardGrad = ctx.createLinearGradient(cardPad, cardPad, 1080 - cardPad, 1350 - cardPad);
      cardGrad.addColorStop(0, '#f7f1e4');
      cardGrad.addColorStop(0.55, '#f1e8d6');
      cardGrad.addColorStop(1, '#e8dcc6');
      ctx.fillStyle = cardGrad;
      ctx.fillRect(cardPad, cardPad, 1080 - cardPad * 2, 1350 - cardPad * 2);

      // Subtle paper fiber speckle
      for (let i = 0; i < 420; i++) {
        const px = cardPad + ((i * 197) % (1080 - cardPad * 2));
        const py = cardPad + ((i * 313) % (1350 - cardPad * 2));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 68, 42, 0.045)' : 'rgba(255, 252, 244, 0.09)';
        ctx.fillRect(px, py, 2 + (i % 3), 2);
      }

      // Fine double brass-gold border & photo-mount corner ticks
      ctx.strokeStyle = '#b48035';
      ctx.lineWidth = 3;
      ctx.strokeRect(54, 54, 972, 1242);
      ctx.strokeStyle = 'rgba(138, 96, 40, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(64, 64, 952, 1222);

      const drawCorner = (cx, cy, dx, dy) => {
        ctx.fillStyle = '#2c221b';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + dx * 28, cy);
        ctx.lineTo(cx, cy + dy * 28);
        ctx.closePath();
        ctx.fill();
      };
      drawCorner(54, 54, 1, 1);
      drawCorner(1026, 54, -1, 1);
      drawCorner(54, 1296, 1, -1);
      drawCorner(1026, 1296, -1, -1);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#925c1f';
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillText(GAME_META.birthdayDateLabel, 540, 110);

      // Portrait medallion
      const cx = 540;
      const cy = 216;
      const r = 74;
      ctx.save();
      ctx.shadowColor = 'rgba(28, 20, 14, 0.28)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.fillStyle = '#fbf7ee';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#241b15';
      ctx.fill();
      ctx.clip();
      if (portraitImg) {
        ctx.drawImage(portraitImg, cx - r, cy - r, r * 2, r * 2);
      }
      ctx.restore();
      ctx.strokeStyle = '#b48035';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#241b15';
      ctx.font = '600 44px Georgia, serif';
      ctx.fillText('Mc Luginn', 540, 342);

      ctx.fillStyle = '#7c4c1b';
      ctx.font = 'italic 24px Georgia, serif';
      ctx.fillText(FINALE_THEME.title, 540, 382);

      ctx.fillStyle = '#6e5c4a';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText(FINALE_THEME.badge, 540, 416);

      // Subtle ruled ledger panel
      const boxH = snapImg ? 326 : 420;
      ctx.fillStyle = 'rgba(255, 252, 245, 0.65)';
      ctx.fillRect(96, 448, 888, boxH);
      ctx.strokeStyle = 'rgba(138, 96, 40, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(96, 448, 888, boxH);

      ctx.textAlign = 'left';
      const stamps = [
        ['01 · THE COURT & THE ARCADE', 'One shot at dusk, one token, and marbles in the dirt.'],
        ['02 · DAY SHIFT, NIGHT LAMP', 'Keep showing up, even when one door closes.'],
        ['03 · BORROWED TO BUILT', 'The curious kid is smiling at the desk.']
      ];
      const rowStep = snapImg ? 96 : 126;
      stamps.forEach(([kicker, val], i) => {
        const y = 496 + i * rowStep;
        ctx.fillStyle = '#925c1f';
        ctx.font = '800 15px system-ui, sans-serif';
        ctx.fillText(kicker, 134, y);

        ctx.fillStyle = '#292018';
        ctx.font = '400 22px Georgia, serif';
        wrapText(ctx, val, 134, y + 32, 812, 28);
      });

      if (snapImg) {
        const pw = 368;
        const ph = 206;
        ctx.save();
        ctx.translate(540, 906);
        ctx.rotate(-0.025);
        ctx.shadowColor = 'rgba(22, 16, 10, 0.32)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#fcf9f2';
        ctx.fillRect(-pw / 2 - 12, -ph / 2 - 12, pw + 24, ph + 44);
        ctx.shadowColor = 'transparent';
        ctx.drawImage(snapImg, -pw / 2, -ph / 2, pw, ph);

        // Two translucent masking tape strips on top corners
        ctx.fillStyle = 'rgba(232, 206, 152, 0.68)';
        ctx.fillRect(-pw / 2 - 2, -ph / 2 - 19, 64, 16);
        ctx.fillRect(pw / 2 - 62, -ph / 2 - 19, 64, 16);

        ctx.fillStyle = '#5c4b3b';
        ctx.textAlign = 'center';
        ctx.font = 'italic 15px Georgia, serif';
        ctx.fillText('Captured from the loft · 50mm', 0, ph / 2 + 19);
        ctx.restore();
      }

      const wishY = snapImg ? 1094 : 978;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#925c1f';
      ctx.font = '800 16px system-ui, sans-serif';
      ctx.fillText(customNote ? 'NOTE TO NEXT YEAR' : 'BIRTHDAY WISH', 540, wishY);

      ctx.fillStyle = '#241b15';
      ctx.font = 'italic 23px Georgia, serif';
      wrapTextCentered(ctx, `"${customNote || FINALE_THEME.birthdayWish}"`, 540, wishY + 42, 840, 33);

      ctx.fillStyle = '#7a6856';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText('THEN TO NOW · DEC 12', 540, 1266);

      previewImg.src = canvas.toDataURL('image/png');
    };

    const loadImg = (src) =>
      new Promise((resolve) => {
        if (!src) return resolve(null);
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => resolve(null);
        i.src = src;
      });

    Promise.all([loadImg(GAME_META.portrait), loadImg(snappedPhoto)]).then(([pImg, sImg]) => {
      drawCard(pImg, sImg);
    });

    actions.querySelector('#btn-download-card').addEventListener('click', () => {
      sound.playClick();
      const a = document.createElement('a');
      a.download = 'McLuginn_Birthday_Keepsake.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    });

    actions.querySelector('#btn-keepsake-scrapbook')?.addEventListener('click', () => {
      sound.playPageFlip();
      this.close();
      onOpenScrapbook?.();
    });

    actions.querySelector('#btn-explore-balcony').addEventListener('click', () => {
      sound.playClick();
      this.close();
      onFreeExplore?.();
    });

    actions.querySelector('#btn-replay-story').addEventListener('click', () => {
      sound.playClick();
      this.close();
      onReplay?.();
    });
  }

  openMemoryJournal({ completed, customNote }, onJumpToChapter, onReplayCutscene, onOpenScrapbook) {
    const isPreviewMode =
      typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1';
    this._show(
      isPreviewMode ? 'ARCHIVE · PREVIEW MODE' : 'ARCHIVE JOURNAL',
      'Then to Now · Films & Scrapbook'
    );

    const activeChapter = CHAPTERS.find((c) => !completed.has(c.id)) || null;

    if (onOpenScrapbook) {
      const earlyRow = document.createElement('div');
      earlyRow.className = 'journal-entry';
      earlyRow.innerHTML = `
        <div class="journal-entry-head">
          <span class="journal-entry-title">Early Years</span>
          <span class="journal-status">Album Open</span>
        </div>
        <div class="journal-btn-row">
          <button type="button" class="btn-outline journal-scrap-btn" id="btn-journal-early-sb" style="padding:6px 10px;font-size:0.74rem">
            Scrapbook
          </button>
        </div>
      `;
      earlyRow.querySelector('#btn-journal-early-sb')?.addEventListener('click', () => {
        sound.playPageFlip();
        this.close();
        onOpenScrapbook('early');
      });
      this.bodyEl.appendChild(earlyRow);

      const advRow = document.createElement('div');
      advRow.className = 'journal-entry';
      advRow.innerHTML = `
        <div class="journal-entry-head">
          <span class="journal-entry-title">Adventures</span>
          <span class="journal-status">Album Open</span>
        </div>
        <div class="journal-btn-row">
          <button type="button" class="btn-outline journal-scrap-btn" id="btn-journal-adv-sb" style="padding:6px 10px;font-size:0.74rem">
            Scrapbook
          </button>
        </div>
      `;
      advRow.querySelector('#btn-journal-adv-sb')?.addEventListener('click', () => {
        sound.playPageFlip();
        this.close();
        onOpenScrapbook('adventures');
      });
      this.bodyEl.appendChild(advRow);
    }

    CHAPTERS.forEach((ch) => {
      const done = completed.has(ch.id);
      const item = document.createElement('div');
      item.className = 'journal-entry';
      item.innerHTML = `
        <div class="journal-entry-head">
          <span class="journal-entry-title">${ch.title}</span>
          <span class="journal-status ${done ? '' : 'pending'}">${done ? 'Lived' : 'Ahead'}</span>
        </div>
      `;
      const canJump =
        ch.id !== 'finale' || (completed.has('past') && completed.has('turning') && completed.has('present'));
      const canWatchFilms =
        Boolean(onReplayCutscene && PAPER_CUTSCENES[ch.id]) &&
        (done || isPreviewMode || (activeChapter && ch.id === activeChapter.id && ch.id !== 'finale'));

      if (canJump || canWatchFilms || onOpenScrapbook) {
        const btnRow = document.createElement('div');
        btnRow.className = 'journal-btn-row';
        if (canJump) {
          const jump = document.createElement('button');
          jump.type = 'button';
          jump.className = 'btn-outline';
          jump.style.padding = '6px 10px';
          jump.style.fontSize = '0.74rem';
          jump.textContent = 'Go to Spot';
          jump.addEventListener('click', () => {
            sound.playClick();
            this.close();
            onJumpToChapter?.(ch);
          });
          btnRow.appendChild(jump);
        }

        if (canWatchFilms) {
          if (ch.id === 'past') {
            const film1aBtn = document.createElement('button');
            film1aBtn.type = 'button';
            film1aBtn.className = 'btn-outline journal-scrap-btn';
            film1aBtn.style.padding = '6px 10px';
            film1aBtn.style.fontSize = '0.74rem';
            film1aBtn.textContent = 'Film 1A';
            film1aBtn.addEventListener('click', () => {
              sound.playPaperCrinkle();
              this.close();
              onReplayCutscene('past', 'video');
            });
            btnRow.appendChild(film1aBtn);

            if (PAPER_CUTSCENES.past_b) {
              const film1bBtn = document.createElement('button');
              film1bBtn.type = 'button';
              film1bBtn.className = 'btn-outline journal-scrap-btn';
              film1bBtn.style.padding = '6px 10px';
              film1bBtn.style.fontSize = '0.74rem';
              film1bBtn.textContent = 'Film 1B';
              film1bBtn.addEventListener('click', () => {
                sound.playPaperCrinkle();
                this.close();
                onReplayCutscene('past_b', 'video');
              });
              btnRow.appendChild(film1bBtn);
            }
          } else {
            const filmBtn = document.createElement('button');
            filmBtn.type = 'button';
            filmBtn.className = 'btn-outline journal-scrap-btn';
            filmBtn.style.padding = '6px 10px';
            filmBtn.style.fontSize = '0.74rem';
            filmBtn.textContent = 'Watch Film';
            filmBtn.addEventListener('click', () => {
              sound.playPaperCrinkle();
              this.close();
              onReplayCutscene(ch.id, 'video');
            });
            btnRow.appendChild(filmBtn);
          }
        }

        if (onOpenScrapbook) {
          const scrapBtn = document.createElement('button');
          scrapBtn.type = 'button';
          scrapBtn.className = 'btn-outline journal-scrap-btn';
          scrapBtn.style.padding = '6px 10px';
          scrapBtn.style.fontSize = '0.74rem';
          scrapBtn.textContent = 'Scrapbook';
          scrapBtn.addEventListener('click', () => {
            sound.playPageFlip();
            this.close();
            onOpenScrapbook(ch.id);
          });
          btnRow.appendChild(scrapBtn);
        }

        item.appendChild(btnRow);
      }
      this.bodyEl.appendChild(item);
    });

    if (customNote) {
      const noteEl = document.createElement('div');
      noteEl.className = 'journal-entry';
      noteEl.innerHTML = `
        <span class="milestone-label">NOTE TO NEXT YEAR</span>
        <span class="milestone-text">"${customNote}"</span>
      `;
      this.bodyEl.appendChild(noteEl);
    }
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, cx, cy);
      line = w;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, cy);
}
