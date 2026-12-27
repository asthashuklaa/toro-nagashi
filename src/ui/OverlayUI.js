import { NIGHTS } from '../config/nights.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Crisp DOM overlay layer floating cleanly over the Phaser river canvas.
 * Handles title menu, night selector, live HUD gauges, pause sheet,
 * tutorial guide, shrine ledger (leaderboard + wishes), and end-of-night modal.
 */
export class OverlayUI {
  constructor(root, shrineService) {
    this.root = root;
    this.shrineService = shrineService;
    this.selectedNight = 0;
    this.hudRefs = null;
    this.pauseEl = null;
    this.bannerTimer = null;
  }

  clear() {
    this.root.innerHTML = '';
    this.hudRefs = null;
    this.pauseEl = null;
    if (this.bannerTimer) {
      clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
  }

  showMenu({ muted, onPlay, onToggleMute }) {
    this.clear();

    const nightChips = NIGHTS.map((n, idx) => `
      <button
        type="button"
        class="night-chip ${idx === this.selectedNight ? 'active' : ''}"
        data-night-idx="${idx}"
      >
        <span class="night-kanji">${n.kanji}</span>
        <span class="night-label">${idx === 3 ? 'Endless' : `Night ${idx + 1}`}</span>
      </button>
    `).join('');

    this.root.innerHTML = `
      <div class="menu-shell">
        <div class="top-right-controls">
          <button type="button" class="icon-btn" id="btn-mute" title="Toggle Audio (M)">
            ${muted ? '🔇' : '🔊'}
          </button>
        </div>

        <header class="title-block">
          <p class="eyebrow">Obon Festival · 灯籠流し</p>
          <h1 class="game-title">Tōrō Nagashi</h1>
          <p class="game-subtitle">River of Lanterns</p>
          <p class="tagline">
            Paint glowing incense currents across twilight waters to guide ancestral
            paper lanterns through misty torii gates before dawn.
          </p>
        </header>

        <div class="night-selector" role="group" aria-label="Select Night">
          ${nightChips}
        </div>

        <div class="menu-actions">
          <button type="button" class="btn-primary" id="btn-play">Enter the River</button>
          <div class="menu-secondary-row">
            <button type="button" class="btn-ghost" id="btn-guide">How to Play</button>
            <button type="button" class="btn-ghost" id="btn-ledger">Shrine Ledger</button>
          </div>
        </div>

        <footer class="menu-footnote">
          Drag to paint currents · Tap to ripple · Match crests for Harmonic Resonance
        </footer>
      </div>
      <div id="modal-slot"></div>
    `;

    this.root.querySelectorAll('.night-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        this.selectedNight = Number(chip.dataset.nightIdx);
        this.root.querySelectorAll('.night-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
      });
    });

    this.root.querySelector('#btn-play').addEventListener('click', () => {
      onPlay(this.selectedNight);
    });

    this.root.querySelector('#btn-mute').addEventListener('click', (e) => {
      const next = onToggleMute();
      e.currentTarget.textContent = next ? '🔇' : '🔊';
    });

    this.root.querySelector('#btn-guide').addEventListener('click', () => {
      this._openGuideModal();
    });

    this.root.querySelector('#btn-ledger').addEventListener('click', () => {
      this._openLedgerModal();
    });
  }

  _openGuideModal() {
    const slot = this.root.querySelector('#modal-slot');
    if (!slot) return;
    slot.innerHTML = `
      <div class="modal-backdrop" id="guide-backdrop">
        <div class="modal-card guide-card" role="dialog" aria-modal="true" aria-labelledby="guide-title">
          <button type="button" class="modal-close" id="guide-close" aria-label="Close">✕</button>
          <p class="eyebrow">Obon Sanctuary Guide</p>
          <h2 id="guide-title">How to Guide the River</h2>

          <div class="guide-grid">
            <div class="guide-item">
              <div class="guide-icon">〰</div>
              <div>
                <strong>Paint Incense Currents</strong>
                <p>Click and drag (or swipe) on the water to leave a glowing ribbon that gently bends nearby lanterns along your brushstroke.</p>
              </div>
            </div>
            <div class="guide-item">
              <div class="guide-icon">⛩</div>
              <div>
                <strong>Harmonic Torii Gates</strong>
                <p>Match a lantern’s crest (桜 Sakura · 波 Wave · 灯 Flame) with the gate’s plaque emblem to unleash a Resonance Chord and push back the mist.</p>
              </div>
            </div>
            <div class="guide-item">
              <div class="guide-icon">✦</div>
              <div>
                <strong>Memory Pairing</strong>
                <p>Steer two matching lanterns close together to weave a golden thread, restoring their flames and awarding bonus points.</p>
              </div>
            </div>
            <div class="guide-item">
              <div class="guide-icon">🔔</div>
              <div>
                <strong>Spirit Bells & Fireflies</strong>
                <p>Tap or brush over golden Spirit Bells to calm whirlpools and refill incense. Collect drifting fireflies to restore lantern glow.</p>
              </div>
            </div>
          </div>

          <div class="guide-footer">
            <span class="pill-note">Shortcuts: <strong>P</strong> Pause · <strong>R</strong> Restart · <strong>M</strong> Mute</span>
            <button type="button" class="btn-primary compact" id="guide-ok">Begin</button>
          </div>
        </div>
      </div>
    `;

    const close = () => { slot.innerHTML = ''; };
    slot.querySelector('#guide-close').addEventListener('click', close);
    slot.querySelector('#guide-ok').addEventListener('click', close);
    slot.querySelector('#guide-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'guide-backdrop') close();
    });
  }

  async _openLedgerModal() {
    const slot = this.root.querySelector('#modal-slot');
    if (!slot) return;

    slot.innerHTML = `
      <div class="modal-backdrop" id="ledger-backdrop">
        <div class="modal-card ledger-card" role="dialog" aria-modal="true" aria-labelledby="ledger-title">
          <button type="button" class="modal-close" id="ledger-close" aria-label="Close">✕</button>
          <p class="eyebrow">Ancestral Shrine Ledger</p>
          <h2 id="ledger-title">High Scores & Lantern Wishes</h2>
          <p class="source-badge" id="ledger-source">Loading river ledger…</p>

          <div class="ledger-tabs">
            <button type="button" class="tab-btn active" data-tab="scores">Leaderboard</button>
            <button type="button" class="tab-btn" data-tab="wishes">Shrine Wishes</button>
          </div>

          <div class="ledger-body" id="ledger-body">
            <div class="empty-note">Gathering records from the shrine…</div>
          </div>
        </div>
      </div>
    `;

    const close = () => { slot.innerHTML = ''; };
    slot.querySelector('#ledger-close').addEventListener('click', close);
    slot.querySelector('#ledger-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'ledger-backdrop') close();
    });

    const [scoresRes, wishesRes] = await Promise.all([
      this.shrineService.getLeaderboard(),
      this.shrineService.getWishes(),
    ]);

    const sourceEl = slot.querySelector('#ledger-source');
    const bodyEl = slot.querySelector('#ledger-body');
    if (!sourceEl || !bodyEl) return;

    const live = scoresRes.source === 'live' || wishesRes.source === 'live';
    sourceEl.textContent = live
      ? '● Connected to live FastAPI Shrine Ledger'
      : '● Saved locally on this device (static preview mode)';
    sourceEl.className = `source-badge ${live ? 'live' : 'local'}`;

    const renderScores = () => {
      const rows = scoresRes.items
        .map((item, i) => `
          <tr>
            <td class="rank">#${i + 1}</td>
            <td class="name">${escapeHtml(item.name)}</td>
            <td>Night ${escapeHtml(item.night)}</td>
            <td class="num">${Number(item.score || 0).toLocaleString()}</td>
            <td class="num">${escapeHtml(item.resonance ?? 0)}</td>
          </tr>
        `)
        .join('');

      bodyEl.innerHTML = `
        <table class="ledger-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Keeper</th>
              <th>Stage</th>
              <th class="num">Score</th>
              <th class="num">Harmonies</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="5">No entries yet.</td></tr>'}</tbody>
        </table>
      `;
    };

    const renderWishes = () => {
      const cards = wishesRes.items
        .map((w) => `
          <div class="wish-card crest-${escapeHtml(w.crest || 'amber')}">
            <p class="wish-msg">“${escapeHtml(w.message)}”</p>
            <span class="wish-author">— ${escapeHtml(w.name)}</span>
          </div>
        `)
        .join('');
      bodyEl.innerHTML = `<div class="wish-list">${cards || '<p class="empty-note">Be the first to leave a wish.</p>'}</div>`;
    };

    renderScores();
    slot.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        slot.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (btn.dataset.tab === 'scores') renderScores();
        else renderWishes();
      });
    });
  }

  showHUD({ night, muted, onPause, onRestart, onMenu, onToggleMute }) {
    this.clear();

    this.root.innerHTML = `
      <div class="hud-layer">
        <div class="hud-top">
          <div class="hud-cluster left">
            <div class="hud-pill stage-pill">
              <span class="stage-kanji">${night.kanji}</span>
              <div>
                <div class="hud-label">${escapeHtml(night.isEndless ? 'ENDLESS OBON' : `NIGHT ${night.id}`)}</div>
                <div class="hud-value" id="hud-guided">0 / ${night.isEndless ? '∞' : night.targetLanterns}</div>
              </div>
            </div>

            <div class="hud-pill">
              <div class="hud-label">SCORE</div>
              <div class="hud-value" id="hud-score">0</div>
            </div>

            <div class="hud-pill combo-pill" id="hud-combo-wrap" style="opacity: 0.45;">
              <div class="hud-label">HARMONY</div>
              <div class="hud-value accent" id="hud-combo">×1</div>
            </div>
          </div>

          <div class="hud-cluster right">
            <div class="hud-pill meter-pill">
              <div class="meter-row">
                <span class="hud-label">INCENSE</span>
                <div class="meter-track"><div class="meter-fill incense" id="hud-incense"></div></div>
              </div>
              <div class="meter-row">
                <span class="hud-label">MIST</span>
                <div class="meter-track"><div class="meter-fill mist" id="hud-mist"></div></div>
              </div>
            </div>

            <div class="hud-pill lives-pill" id="hud-lives" aria-label="Lantern lives"></div>

            <button type="button" class="icon-btn" id="hud-mute" title="Mute (M)">${muted ? '🔇' : '🔊'}</button>
            <button type="button" class="icon-btn" id="hud-pause" title="Pause (P)">⏸</button>
          </div>
        </div>

        <div class="night-banner" id="night-banner">
          <span class="banner-kanji">${night.kanji}</span>
          <div>
            <div class="banner-title">${escapeHtml(night.title)}</div>
            <div class="banner-sub">${escapeHtml(night.subtitle)}</div>
          </div>
        </div>

        <div class="pause-overlay hidden" id="pause-overlay">
          <div class="modal-card compact-card" role="dialog" aria-modal="true" aria-labelledby="pause-title">
            <p class="eyebrow">Lanterns Paused</p>
            <h2 id="pause-title">Rest by the Willow Bank</h2>
            <div class="pause-actions">
              <button type="button" class="btn-primary" id="pause-resume">Resume</button>
              <button type="button" class="btn-ghost" id="pause-restart">Restart Night</button>
              <button type="button" class="btn-ghost" id="pause-menu">Return to Menu</button>
            </div>
          </div>
        </div>

        <div id="end-slot"></div>
      </div>
    `;

    this.hudRefs = {
      score: this.root.querySelector('#hud-score'),
      combo: this.root.querySelector('#hud-combo'),
      comboWrap: this.root.querySelector('#hud-combo-wrap'),
      guided: this.root.querySelector('#hud-guided'),
      incense: this.root.querySelector('#hud-incense'),
      mist: this.root.querySelector('#hud-mist'),
      lives: this.root.querySelector('#hud-lives'),
      mute: this.root.querySelector('#hud-mute'),
      banner: this.root.querySelector('#night-banner'),
      endSlot: this.root.querySelector('#end-slot'),
    };
    this.pauseEl = this.root.querySelector('#pause-overlay');

    this.hudRefs.mute.addEventListener('click', () => {
      const next = onToggleMute();
      this.updateMuteButton(next);
    });
    this.root.querySelector('#hud-pause').addEventListener('click', onPause);
    this.root.querySelector('#pause-resume').addEventListener('click', onPause);
    this.root.querySelector('#pause-restart').addEventListener('click', onRestart);
    this.root.querySelector('#pause-menu').addEventListener('click', onMenu);
  }

  updateMuteButton(muted) {
    if (this.hudRefs?.mute) {
      this.hudRefs.mute.textContent = muted ? '🔇' : '🔊';
    }
  }

  showNightBanner(night) {
    const el = this.hudRefs?.banner;
    if (!el) return;
    el.classList.add('visible');
    this.bannerTimer = setTimeout(() => {
      el.classList.remove('visible');
    }, 3400);
  }

  updateHUD({ score, combo, guided, target, isEndless, lives, maxLives, incense, mist }) {
    if (!this.hudRefs) return;
    this.hudRefs.score.textContent = score.toLocaleString();
    this.hudRefs.combo.textContent = `×${Math.max(1, combo)}`;
    this.hudRefs.comboWrap.style.opacity = combo >= 2 ? '1' : '0.5';
    this.hudRefs.comboWrap.classList.toggle('glowing', combo >= 2);
    this.hudRefs.guided.textContent = `${guided} / ${isEndless ? '∞' : target}`;
    this.hudRefs.incense.style.width = `${Math.round(incense * 100)}%`;
    this.hudRefs.mist.style.width = `${Math.round(mist * 100)}%`;
    this.hudRefs.mist.classList.toggle('danger', mist >= 0.72);

    let hearts = '';
    for (let i = 0; i < maxLives; i += 1) {
      hearts += `<span class="lotus-pip ${i < lives ? 'lit' : 'dim'}">✿</span>`;
    }
    this.hudRefs.lives.innerHTML = hearts;
  }

  setPaused(paused) {
    if (!this.pauseEl) return;
    this.pauseEl.classList.toggle('hidden', !paused);
  }

  showEndModal({
    victory,
    night,
    hasNextNight,
    score,
    guided,
    resonance,
    bestCombo,
    crest,
    shrineService,
    onReplay,
    onNext,
    onMenu,
  }) {
    const slot = this.hudRefs?.endSlot;
    if (!slot) return;

    const title = victory ? 'Dawn Touches the River' : 'The Mist Reclaims the Shore';
    const eyebrow = victory ? `${night.title} Complete` : `${night.title} Ended`;

    slot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card end-card" role="dialog" aria-modal="true">
          <p class="eyebrow">${escapeHtml(eyebrow)}</p>
          <h2>${escapeHtml(title)}</h2>

          <div class="stats-grid">
            <div class="stat-box">
              <span>Score</span>
              <strong>${score.toLocaleString()}</strong>
            </div>
            <div class="stat-box">
              <span>Guided</span>
              <strong>${guided}</strong>
            </div>
            <div class="stat-box">
              <span>Harmonies</span>
              <strong>${resonance}</strong>
            </div>
            <div class="stat-box">
              <span>Best Chain</span>
              <strong>×${Math.max(1, bestCombo)}</strong>
            </div>
          </div>

          <form class="wish-form" id="wish-form">
            <div class="wish-form-row">
              <input
                type="text"
                id="keeper-name"
                maxlength="20"
                placeholder="Your name (Lantern Keeper)"
                value="${escapeHtml(localStorage.getItem('toro_keeper_name') || '')}"
              />
            </div>
            <input
              type="text"
              id="keeper-wish"
              maxlength="120"
              placeholder="Write a lantern wish to release into the Shrine Ledger (optional)…"
            />
            <div class="wish-submit-row">
              <button type="submit" class="btn-ghost" id="btn-submit-wish">Inscribe in Shrine Ledger</button>
              <span class="wish-status" id="wish-status"></span>
            </div>
          </form>

          <div class="end-actions">
            ${victory && hasNextNight ? '<button type="button" class="btn-primary" id="end-next">Next Night →</button>' : ''}
            <button type="button" class="${victory && hasNextNight ? 'btn-ghost' : 'btn-primary'}" id="end-replay">Replay Night</button>
            <button type="button" class="btn-ghost" id="end-menu">Main Menu</button>
          </div>
        </div>
      </div>
    `;

    const form = slot.querySelector('#wish-form');
    const status = slot.querySelector('#wish-status');
    const submitBtn = slot.querySelector('#btn-submit-wish');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = slot.querySelector('#keeper-name').value.trim() || 'Wanderer';
      const wish = slot.querySelector('#keeper-wish').value.trim();
      localStorage.setItem('toro_keeper_name', name);

      submitBtn.disabled = true;
      status.textContent = 'Floating to shrine…';

      const res = await shrineService.submitScore({
        name,
        night: night.id,
        score,
        resonance,
        wish,
        crest,
      });

      status.textContent = res.source === 'live'
        ? '✓ Inscribed in live Shrine Ledger'
        : '✓ Saved to your device Shrine Ledger';
      submitBtn.textContent = 'Inscribed ✓';
    });

    const nextBtn = slot.querySelector('#end-next');
    if (nextBtn) nextBtn.addEventListener('click', onNext);
    slot.querySelector('#end-replay').addEventListener('click', onReplay);
    slot.querySelector('#end-menu').addEventListener('click', onMenu);
  }
}
