import { GAME_META } from './storyData.js';
import { sound } from './audio.js';

export class DialogueManager {
  constructor({ overlay, card, speakerEl, subroleEl, portraitEl, textEl, choicesEl, nextBtn, progressHintEl, world, onPauseControls }) {
    this.overlay = overlay;
    this.card = card;
    this.speakerEl = speakerEl;
    this.subroleEl = subroleEl;
    this.portraitEl = portraitEl;
    this.textEl = textEl;
    this.choicesEl = choicesEl;
    this.nextBtn = nextBtn;
    this.progressHintEl = progressHintEl;
    this.world = world;
    this.onPauseControls = onPauseControls;

    this._open = false;
    this._lines = [];
    this._lineIdx = 0;
    this._fullText = '';
    this._charIdx = 0;
    this._typingTimer = null;
    this._onComplete = null;
    this._onLineStart = null;
    this._awaitingChoice = false;

    this._bindEvents();
  }

  isOpen() {
    return this._open;
  }

  _bindEvents() {
    this.nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._advance();
    });

    this.card.addEventListener('click', (e) => {
      if (this._awaitingChoice) return;
      if (e.target.closest('.choice-btn')) return;
      e.stopPropagation();
      this._advance();
    });

    this.overlay.addEventListener('click', (e) => {
      if (!this._open || this._awaitingChoice) return;
      if (e.target.closest('.choice-btn')) return;
      this._advance();
    });

    window.addEventListener('keydown', (e) => {
      if (!this._open || this._awaitingChoice) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this._advance();
      }
    });
  }

  _setHeader(speaker = GAME_META.narratorName, subrole = GAME_META.narratorSubrole) {
    this.speakerEl.textContent = speaker.toUpperCase();
    this.subroleEl.textContent = subrole;
    this.portraitEl.src = GAME_META.portrait;
  }

  playLines(lines, { speaker, subrole, onLineStart, onComplete } = {}) {
    this._stopTyping();
    this._open = true;
    this._awaitingChoice = false;
    this._lines = Array.isArray(lines) ? lines : [String(lines || '')];
    this._lineIdx = 0;
    this._onLineStart = onLineStart || null;
    this._onComplete = onComplete || null;

    this._setHeader(speaker, subrole);
    this.choicesEl.classList.add('hidden');
    this.choicesEl.innerHTML = '';
    this.nextBtn.classList.remove('hidden');
    this.overlay.classList.remove('hidden');
    this.onPauseControls?.(true);

    this._showCurrentLine();
  }

  askChoice({ prompt, choices, speaker, subrole, onSelect }) {
    this._stopTyping();
    this._open = true;
    this._awaitingChoice = true;
    this._setHeader(speaker, subrole);

    this.textEl.textContent = prompt;
    this.nextBtn.classList.add('hidden');
    this.progressHintEl.textContent = 'Select a reflection';
    this.choicesEl.innerHTML = '';
    this.choicesEl.classList.remove('hidden');
    this.overlay.classList.remove('hidden');
    this.onPauseControls?.(true);
    this.world?.triggerStorytellerNod();

    choices.forEach((choice) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.innerHTML = `
        <span class="choice-btn-title">${choice.title}</span>
        <span class="choice-btn-sub">${choice.sub || ''}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        sound.playChoiceChime();
        this._awaitingChoice = false;
        this.playLines([choice.reply], {
          onComplete: () => onSelect?.(choice)
        });
      });
      this.choicesEl.appendChild(btn);
    });
  }

  _showCurrentLine() {
    this._stopTyping();
    const rawItem = this._lines[this._lineIdx];
    const lineObj =
      rawItem && typeof rawItem === 'object' ? rawItem : { text: String(rawItem || '') };
    this._fullText = lineObj.text || '';
    this._charIdx = 0;
    this.textEl.textContent = '';

    const isLast = this._lineIdx >= this._lines.length - 1;
    this.nextBtn.querySelector('span').textContent = isLast ? 'Continue' : 'Next';
    this.progressHintEl.textContent = `${this._lineIdx + 1} / ${this._lines.length}`;

    this.world?.triggerStorytellerNod();
    this._onLineStart?.(this._lineIdx);

    let tickCounter = 0;
    this._typingTimer = setInterval(() => {
      this._charIdx += 2;
      if (this._charIdx >= this._fullText.length) {
        this.textEl.textContent = this._fullText;
        this._stopTyping();
        return;
      }
      this.textEl.textContent = this._fullText.slice(0, this._charIdx);
      tickCounter++;
      if (tickCounter % 4 === 0) sound.playTypeTick();
    }, 22);
  }

  _advance() {
    if (!this._open || this._awaitingChoice) return;
    if (this._typingTimer) {
      this._stopTyping();
      this.textEl.textContent = this._fullText;
      return;
    }

    sound.playClick();
    if (this._lineIdx < this._lines.length - 1) {
      this._lineIdx += 1;
      this._showCurrentLine();
      return;
    }

    const doneCb = this._onComplete;
    this.close();
    doneCb?.();
  }

  _stopTyping() {
    if (this._typingTimer) {
      clearInterval(this._typingTimer);
      this._typingTimer = null;
    }
  }

  close() {
    this._stopTyping();
    this._open = false;
    this._awaitingChoice = false;
    this._onComplete = null;
    this._onLineStart = null;
    this.overlay.classList.add('hidden');
    this.onPauseControls?.(false);
  }
}
