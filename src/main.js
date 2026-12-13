import {
  CHAPTERS,
  FINALE_THEME,
  INTRO_DIALOGUE,
  STORYTELLER_CASUAL_LINES,
  TELESCOPE_LINES
} from './storyData.js';
import { sound } from './audio.js';
import { StoryControls } from './controls.js';
import { StoryWorld } from './world.js';
import { DialogueManager } from './dialogue.js';
import { VignetteManager } from './vignettes.js';
import { CinemaCutsceneManager } from './cutscenes.js';
import { ScrapbookManager } from './scrapbook.js';

const STORAGE_KEY = 'mcluginn_birthday_capsule_v4';
const SPAWN_POS = { x: 1.15, y: 1.58, z: 1.82 };
const SPAWN_YAW = 0.42;
const SPAWN_PITCH = -0.04;

const webglContainer = document.getElementById('webgl-container');
const startScreen = document.getElementById('start-screen');
const btnEnterStory = document.getElementById('btn-enter-story');
const btnResumeStory = document.getElementById('btn-resume-story');
const loadingWrap = document.getElementById('loading-status-wrap');
const loadingText = document.getElementById('loading-status-text');
const loadingPct = document.getElementById('loading-pct');
const loadingFill = document.getElementById('loading-fill');

const hudLayer = document.getElementById('hud-layer');
const missionKicker = document.getElementById('mission-kicker');
const missionInstruction = document.getElementById('mission-instruction');
const btnAutoWalk = document.getElementById('btn-auto-walk');
const btnScrapbook = document.getElementById('btn-scrapbook');
const scrapbookBadge = document.getElementById('scrapbook-badge');
const actBanner = document.getElementById('act-banner');
const actKicker = document.getElementById('act-kicker');
const actTitle = document.getElementById('act-title');

const touchControlsLayer = document.getElementById('touch-controls-layer');
const joystickZone = document.getElementById('joystick-zone');
const joystickThumb = document.getElementById('joystick-thumb');
const btnInteract = document.getElementById('btn-interact');
const interactLabel = document.getElementById('interact-label');
const toastBanner = document.getElementById('toast-banner');

const btnJournal = document.getElementById('btn-journal');
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnMute = document.getElementById('btn-mute');
const btnReset = document.getElementById('btn-reset');
const inappHint = document.getElementById('inapp-hint');
const btnAndroidLandscape = document.getElementById('btn-android-landscape');
const btnContinuePortrait = document.getElementById('btn-continue-portrait');
const rotateFallbackTip = document.getElementById('rotate-fallback-tip');

const isAndroid = /Android/i.test(navigator.userAgent || '');
const isInAppBrowser = /FBAN|FBAV|Instagram|Viber|Line\/|MicroMessenger|Messenger/i.test(navigator.userAgent || '');
if (isAndroid && !isInAppBrowser) {
  document.body.classList.add('is-android-gate');
}
if (inappHint && isInAppBrowser) {
  inappHint.classList.remove('hidden');
}

const ICON_FS_ENTER = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="15 3 21 3 21 9" />
    <polyline points="9 21 3 21 3 15" />
    <line x1="21" y1="3" x2="14" y2="10" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>
`;
const ICON_FS_EXIT = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="4 14 10 14 10 20" />
    <polyline points="20 10 14 10 14 4" />
    <line x1="14" y1="10" x2="21" y2="3" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>
`;

const ICON_SOUND_ON = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
  </svg>
`;
const ICON_SOUND_OFF = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="22" y1="9" x2="16" y2="15" />
    <line x1="16" y1="9" x2="22" y2="15" />
  </svg>
`;

const world = new StoryWorld(webglContainer);

let assetsReady = false;
let isStarted = false;
let completed = new Set();
let customNote = '';
let snappedPhoto = null;
let currentTarget = null;
let toastTimer = null;
let actTimer = null;
let casualIdx = 0;
let pauseMainRender = false;
let vignettePauseRender = false;
let cinemaPauseRender = false;
let scrapbookPauseRender = false;
let act1Part1aDone = false;
let finaleFireworkTimer = null;

function syncRenderPause() {
  pauseMainRender = vignettePauseRender || cinemaPauseRender || scrapbookPauseRender;
}

function showToast(msg) {
  toastBanner.textContent = msg;
  toastBanner.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBanner.classList.add('hidden'), 3200);
}

function showActBanner(kicker, title) {
  if (!actBanner) return;
  actKicker.textContent = kicker;
  actTitle.textContent = title;
  actBanner.classList.remove('hidden');
  actBanner.style.animation = 'none';
  void actBanner.offsetWidth;
  actBanner.style.animation = '';
  clearTimeout(actTimer);
  actTimer = setTimeout(() => actBanner.classList.add('hidden'), 3200);
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        completed: [...completed],
        customNote
      })
    );
  } catch {}
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.completed)) return null;
    return data;
  } catch {
    return null;
  }
}

function getActiveChapter() {
  return CHAPTERS.find((ch) => !completed.has(ch.id)) || null;
}

function syncUI() {
  const active = getActiveChapter();
  const interiorDone = completed.has('past') && completed.has('turning') && completed.has('present');

  if (interiorDone && !world.balconyUnlocked) {
    world.unlockBalcony();
    world.activateBirthdayFinale();
    sound.playDoorUnlock();
    showToast('The terrace doors are open.');
  }

  if (active) {
    world.setActiveChapter(active.id);
    world.moveStorytellerTo(active.storytellerPos, active.storytellerYaw);
    missionKicker.textContent = active.bannerKicker;
    missionInstruction.textContent = active.bannerPrompt;
    btnAutoWalk.querySelector('.btn-label').textContent = active.id === 'finale' ? 'Step Out' : 'Guide';
  } else {
    world.setActiveChapter(null);
    missionKicker.textContent = 'COMPLETE';
    missionInstruction.textContent = 'Enjoy the terrace or open your keepsake anytime.';
    btnAutoWalk.querySelector('.btn-label').textContent = 'Keepsake';
  }

  saveState();
}

function syncControlsVisibility() {
  const uiBlocking = dialogue.isOpen() || vignettes.isOpen() || cinema.isOpen() || scrapbook.isOpen();
  controls.setEnabled(isStarted && !uiBlocking);
  touchControlsLayer.classList.toggle('controls-suppressed', uiBlocking);
}

const controls = new StoryControls({
  canvasContainer: webglContainer,
  joystickZone,
  joystickThumb,
  onTapScene: (clientX, clientY) => {
    if (dialogue.isOpen() || vignettes.isOpen() || cinema.isOpen() || scrapbook.isOpen()) return;
    const picked = world.pickAtScreenPoint(clientX, clientY);
    if (picked) handleInteract(picked);
  },
  onInteractKey: () => {
    if (dialogue.isOpen() || vignettes.isOpen() || cinema.isOpen() || scrapbook.isOpen()) return;
    if (currentTarget) handleInteract(currentTarget);
  }
});

const dialogue = new DialogueManager({
  overlay: document.getElementById('dialogue-overlay'),
  card: document.getElementById('dialogue-card'),
  speakerEl: document.getElementById('dialogue-speaker'),
  subroleEl: document.getElementById('dialogue-subrole'),
  portraitEl: document.getElementById('dialogue-portrait'),
  textEl: document.getElementById('dialogue-text'),
  choicesEl: document.getElementById('dialogue-choices'),
  nextBtn: document.getElementById('dialogue-next'),
  progressHintEl: document.getElementById('dialogue-progress-hint'),
  world,
  onPauseControls: syncControlsVisibility
});

const vignettes = new VignetteManager({
  backdrop: document.getElementById('modal-backdrop'),
  badgeEl: document.getElementById('modal-badge'),
  titleEl: document.getElementById('modal-title'),
  bodyEl: document.getElementById('modal-body'),
  closeBtn: document.getElementById('btn-modal-close'),
  onPauseControls: syncControlsVisibility,
  onPauseMainRender: (paused) => {
    vignettePauseRender = Boolean(paused);
    syncRenderPause();
  }
});

const cinema = new CinemaCutsceneManager({
  layerEl: document.getElementById('cinema-cutscene-layer'),
  onPauseControls: syncControlsVisibility,
  onPauseMainRender: (paused) => {
    cinemaPauseRender = Boolean(paused);
    syncRenderPause();
  }
});

const scrapbook = new ScrapbookManager({
  layerEl: document.getElementById('scrapbook-layer'),
  onPauseControls: syncControlsVisibility,
  onPauseMainRender: (paused) => {
    scrapbookPauseRender = Boolean(paused);
    syncRenderPause();
  }
});

function frameStoryteller(chapter = null, duration = 0.45, snapActor = false) {
  if (chapter) {
    world.moveStorytellerTo(chapter.storytellerPos, chapter.storytellerYaw, snapActor);
    controls.lookAtPoint(chapter.camFrameTarget, chapter.camFramePos, duration);
    return;
  }
  controls.lookAtPoint(
    {
      x: world.storytellerGroup.position.x,
      y: 1.38,
      z: world.storytellerGroup.position.z
    },
    null,
    duration
  );
}

function openKeepsake(freeExploreMsg = 'Enjoy the terrace.') {
  vignettes.openKeepsakeSummary({
    customNote,
    snappedPhoto,
    onReplay: resetJourney,
    onFreeExplore: () => showToast(freeExploreMsg),
    onOpenScrapbook: () => {
      scrapbookBadge?.classList.add('hidden');
      scrapbook.open({ completed, customNote });
    }
  });
}

function runChapterFlow(chapter) {
  const active = getActiveChapter();
  if (active && chapter.stepNum > active.stepNum) {
    frameStoryteller(null, 0.45);
    dialogue.playLines([`Let us check ${active.title} first.`]);
    return;
  }

  frameStoryteller(chapter, 0.5, true);
  showActBanner(chapter.actKicker, chapter.actTitle);

  if (chapter.id === 'finale') {
    if (!world.balconyUnlocked) {
      showToast('Visit Acts I–III first to unlock the terrace.');
      return;
    }

    if (completed.has('finale')) {
      openKeepsake('Enjoy the terrace.');
      return;
    }

    frameStoryteller(chapter, 0.55, true);
    dialogue.playLines(chapter.introLines, {
      onComplete: () => {
        vignettes.openCakeBlowout(world, () => {
          controls.lookAtPoint({ x: 0.4, y: 8.6, z: 22.0 }, { x: 1.35, y: 1.60, z: 4.10 }, 1.05);
          clearTimeout(finaleFireworkTimer);
          finaleFireworkTimer = setTimeout(() => {
            finaleFireworkTimer = null;
            if (!isStarted) return;
            frameStoryteller(chapter, 0.75, true);
            dialogue.playLines(FINALE_THEME.finaleSpeech, {
              onComplete: () => {
                completed.add('finale');
                world.markChapterCompleted('finale');
                syncUI();
                scrapbookBadge?.classList.add('hidden');
                sound.playPageFlip();
                scrapbook.open({
                  completed,
                  customNote,
                  onClose: () => {
                    if (isStarted) openKeepsake('Your keepsake card is saved in Archive.');
                  }
                });
              }
            });
          }, 3800);
        });
      }
    });
    return;
  }

  const finishChapter = () => {
    frameStoryteller(chapter, 0.45, true);
    dialogue.playLines(chapter.afterLines, {
      onComplete: () => {
        completed.add(chapter.id);
        world.markChapterCompleted(chapter.id);
        syncUI();
      }
    });
  };

  const launchPart1bActivity = () => {
    vignettes.openCuriousKidExperience(finishChapter);
  };

  const launchPart1bCutscene = () => {
    cinema.open('past_b', {
      mode: 'video',
      onBeforeFadeOut: launchPart1bActivity
    });
  };

  const launchExperience = () => {
    if (chapter.id === 'past') {
      vignettes.openChildhoodExperience(() => {
        act1Part1aDone = true;
        if (chapter.midBridgeLines?.length) {
          frameStoryteller(chapter, 0.4, true);
          dialogue.playLines(chapter.midBridgeLines, { onComplete: launchPart1bCutscene });
        } else {
          launchPart1bCutscene();
        }
      });
    } else if (chapter.id === 'turning') {
      vignettes.openRainyGrindExperience(finishChapter);
    } else if (chapter.id === 'present') {
      controls.glideTo(chapter.jumpPos, chapter.jumpYaw, chapter.jumpPitch, 0.32);
      vignettes.openQuietDeskExperience(
        world,
        controls,
        customNote,
        (txt) => {
          customNote = txt;
          saveState();
        },
        (url) => {
          snappedPhoto = url;
        },
        finishChapter
      );
    }
  };

  if (chapter.id === 'past' && act1Part1aDone && !completed.has('past')) {
    if (chapter.midBridgeLines?.length) {
      frameStoryteller(chapter, 0.4, true);
      dialogue.playLines(chapter.midBridgeLines, { onComplete: launchPart1bCutscene });
    } else {
      launchPart1bCutscene();
    }
    return;
  }

  const openChapterCinema = () => {
    cinema.open(chapter.id, {
      mode: 'video',
      onBeforeFadeOut: launchExperience
    });
  };

  if (chapter.introLines?.length) {
    frameStoryteller(chapter, 0.45, true);
    dialogue.playLines(chapter.introLines, { onComplete: openChapterCinema });
  } else {
    openChapterCinema();
  }
}

function handleInteract(target) {
  if (!target) return;
  sound.playClick();

  if (target.type === 'telescope') {
    controls.lookAtPoint({ x: -7.5, y: 11.5, z: 34 }, { x: -0.18, y: 1.56, z: 4.95 }, 0.65);
    dialogue.playLines(TELESCOPE_LINES);
    return;
  }

  if (target.type === 'storyteller') {
    const active = getActiveChapter();
    const lines = active
      ? [
          STORYTELLER_CASUAL_LINES[casualIdx % STORYTELLER_CASUAL_LINES.length],
          `Next up: ${active.title}.`
        ]
      : ['Thanks again for stopping by. Tambay ka lang sa terrace if you want.'];
    casualIdx += 1;
    frameStoryteller(null, 0.45);
    dialogue.playLines(lines);
    return;
  }

  if (target.type === 'chapter') {
    const ch = CHAPTERS.find((c) => c.id === target.id);
    if (ch) runChapterFlow(ch);
  }
}

function resetJourney() {
  clearTimeout(finaleFireworkTimer);
  finaleFireworkTimer = null;
  dialogue.close();
  vignettes.close();
  cinema.close();
  scrapbook.close();
  scrapbookBadge?.classList.add('hidden');
  completed.clear();
  act1Part1aDone = false;
  customNote = '';
  snappedPhoto = null;
  localStorage.removeItem(STORAGE_KEY);
  world.resetProgress();
  controls.reset(SPAWN_POS, SPAWN_YAW, SPAWN_PITCH);
  syncUI();
  frameStoryteller(CHAPTERS[0], 0.7, true);
  dialogue.playLines(INTRO_DIALOGUE);
}

function enterExperience(resumeSaved = false) {
  if (isTouchDevice()) {
    enterImmersiveFullscreen();
  }
  sound.unlock();
  sound.playClick();

  if (resumeSaved) {
    const saved = loadState();
    if (saved) {
      completed = new Set(saved.completed);
      customNote = saved.customNote || '';
      completed.forEach((id) => world.markChapterCompleted(id));
      if (completed.has('present')) {
        world.setDeskPowered(true);
      }
      if (completed.has('past') && completed.has('turning') && completed.has('present')) {
        world.unlockBalcony();
        world.activateBirthdayFinale();
        if (completed.has('finale')) {
          world.extinguishCandles(5);
          world.startFireworksShow({
            duration: 6,
            onLaunch: () => sound.playFireworkLaunch(),
            onBurst: () => sound.playFireworkBurst()
          });
        }
      }
    }
  } else {
    completed.clear();
    act1Part1aDone = false;
    customNote = '';
    world.resetProgress();
  }

  isStarted = true;
  startScreen.classList.add('hidden');
  hudLayer.classList.remove('hidden');
  controls.reset(SPAWN_POS, SPAWN_YAW, SPAWN_PITCH);
  syncUI();
  syncControlsVisibility();

  if (!resumeSaved) {
    frameStoryteller(CHAPTERS[0], 0.75, true);
    dialogue.playLines(INTRO_DIALOGUE);
  } else {
    const active = getActiveChapter();
    if (active) {
      controls.glideTo(active.jumpPos, active.jumpYaw, active.jumpPitch, 0.75);
      showActBanner(active.actKicker, active.actTitle);
    }
  }
}

world.loadAssets((pct, label) => {
  loadingPct.textContent = `${pct}%`;
  loadingFill.style.width = `${pct}%`;
  loadingText.textContent = pct >= 100 ? 'Ready' : `Loading ${label}...`;
  if (pct >= 100 && !assetsReady) {
    assetsReady = true;
    btnEnterStory.disabled = false;
    btnEnterStory.textContent = 'Begin';
    const saved = loadState();
    if (saved && saved.completed.length > 0) {
      btnResumeStory.classList.remove('hidden');
    }
    setTimeout(() => loadingWrap.classList.add('hidden'), 450);
  }
});

btnEnterStory.addEventListener('click', () => enterExperience(false));
btnResumeStory.addEventListener('click', () => enterExperience(true));

btnAutoWalk.addEventListener('click', () => {
  if (!isStarted || dialogue.isOpen() || vignettes.isOpen() || cinema.isOpen() || scrapbook.isOpen()) return;
  sound.playClick();
  const active = getActiveChapter();
  if (!active) {
    openKeepsake('Enjoy the terrace.');
    return;
  }
  controls.glideTo(active.jumpPos, active.jumpYaw, active.jumpPitch, 0.75);
  showActBanner(active.actKicker, active.actTitle);
});

btnScrapbook?.addEventListener('click', () => {
  if (!isStarted || dialogue.isOpen() || vignettes.isOpen() || cinema.isOpen() || scrapbook.isOpen()) return;
  scrapbookBadge?.classList.add('hidden');
  sound.playPageFlip();
  scrapbook.open({ completed, customNote });
});

btnInteract.addEventListener('click', () => {
  if (currentTarget) handleInteract(currentTarget);
});

btnJournal.addEventListener('click', () => {
  if (!isStarted || dialogue.isOpen() || vignettes.isOpen() || cinema.isOpen() || scrapbook.isOpen()) return;
  sound.playClick();
  vignettes.openMemoryJournal(
    { completed, customNote },
    (ch) => {
      controls.glideTo(ch.jumpPos, ch.jumpYaw, ch.jumpPitch, 0.75);
    },
    (chapterId, mode = 'video') => {
      cinema.open(chapterId, { isReplay: true, mode });
    },
    (chapterId) => {
      scrapbookBadge?.classList.add('hidden');
      scrapbook.open({ completed, customNote, initialChapterId: chapterId });
    }
  );
});

function isTouchDevice() {
  return Boolean(window.matchMedia?.('(pointer: coarse)')?.matches || navigator.maxTouchPoints > 0);
}

function isFullscreenSupported() {
  const root = document.documentElement;
  return Boolean(
    (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
      (root.requestFullscreen || root.webkitRequestFullscreen)
  );
}

function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function syncFullscreenButton() {
  if (!btnFullscreen) return;
  const active = Boolean(getFullscreenElement());
  btnFullscreen.innerHTML = active ? ICON_FS_EXIT : ICON_FS_ENTER;
  btnFullscreen.title = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
  btnFullscreen.setAttribute('aria-label', active ? 'Exit Fullscreen' : 'Enter Fullscreen');
}

async function lockLandscapeBestEffort() {
  if (!isTouchDevice() || !screen.orientation?.lock) return false;
  try {
    await screen.orientation.lock('landscape');
    return true;
  } catch {
    try {
      await screen.orientation.lock('landscape-primary');
      return true;
    } catch {
      return false;
    }
  }
}

async function enterImmersiveFullscreen() {
  const root = document.documentElement;
  if (isFullscreenSupported() && !getFullscreenElement()) {
    try {
      if (root.requestFullscreen) {
        try {
          await root.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await root.requestFullscreen();
        }
      } else if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      }
    } catch {}
  }
  const locked = await lockLandscapeBestEffort();
  if (isAndroid && (!locked || window.innerHeight > window.innerWidth)) {
    setTimeout(() => {
      lockLandscapeBestEffort();
      window.dispatchEvent(new Event('resize'));
    }, 80);
  }
  if (isTouchDevice()) {
    try {
      window.scrollTo(0, 1);
      setTimeout(() => window.scrollTo(0, 1), 150);
    } catch {}
  }
  window.dispatchEvent(new Event('resize'));
}

async function toggleFullscreen() {
  if (getFullscreenElement()) {
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch {}
  } else {
    await enterImmersiveFullscreen();
  }
}

sound.onMuteChange((m) => {
  btnMute.innerHTML = m ? ICON_SOUND_OFF : ICON_SOUND_ON;
});

if (btnFullscreen && isFullscreenSupported()) {
  btnFullscreen.classList.remove('hidden');
  syncFullscreenButton();
  btnFullscreen.addEventListener('click', () => {
    sound.playClick();
    toggleFullscreen();
  });
}

const onFullscreenChange = () => {
  syncFullscreenButton();
  if (getFullscreenElement() && isAndroid) {
    lockLandscapeBestEffort();
    setTimeout(() => {
      if (window.innerHeight > window.innerWidth) {
        lockLandscapeBestEffort();
      }
      window.dispatchEvent(new Event('resize'));
    }, 60);
  }
  window.dispatchEvent(new Event('resize'));
};

document.addEventListener('fullscreenchange', onFullscreenChange);
document.addEventListener('webkitfullscreenchange', onFullscreenChange);
window.visualViewport?.addEventListener('resize', () => {
  window.dispatchEvent(new Event('resize'));
});

btnAndroidLandscape?.addEventListener('click', async () => {
  await enterImmersiveFullscreen();
  setTimeout(() => {
    if (window.innerHeight > window.innerWidth) {
      document.body.classList.add('allow-portrait');
      showToast('Playing in portrait. Rotate your phone anytime for landscape.');
    }
  }, 450);
});

btnContinuePortrait?.addEventListener('click', () => {
  document.body.classList.add('allow-portrait');
  sound.unlock();
  sound.playClick();
});

btnMute.addEventListener('click', () => {
  const nextMuted = !sound.muted;
  sound.setMuted(nextMuted);
  if (!nextMuted) sound.playClick();
});

btnReset.addEventListener('click', () => {
  if (!isStarted) return;
  sound.playClick();
  resetJourney();
});

let lastTime = performance.now();
function animate(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (isStarted) {
    controls.update(dt, (nx, nz) => world.clampPosition(nx, nz));

    const rainDist = Math.hypot(controls.pos.x - 0.18, controls.pos.z + 2.45);
    const rainLevel = Math.max(0.08, Math.min(1, 1 - (rainDist - 1.5) / 6.5));
    sound.setRainLevel(rainLevel);

    if (!dialogue.isOpen() && !vignettes.isOpen() && !cinema.isOpen() && !scrapbook.isOpen()) {
      currentTarget = world.findNearestTarget(controls.pos);
      if (currentTarget) {
        btnInteract.classList.remove('hidden');
        interactLabel.textContent = currentTarget.label;
      } else {
        btnInteract.classList.add('hidden');
      }
    } else {
      btnInteract.classList.add('hidden');
    }
  } else {
    controls.reset(SPAWN_POS, SPAWN_YAW + Math.sin(now * 0.00022) * 0.1, SPAWN_PITCH);
  }

  if (!pauseMainRender) {
    world.update(dt, controls);
  }
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
