import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  RIVER_TOP,
  RIVER_BOTTOM,
  PHYSICS,
  CRESTS,
} from '../config/constants.js';
import { NIGHTS } from '../config/nights.js';
import { Scenery } from '../entities/Scenery.js';
import { IncenseTrail } from '../entities/IncenseTrail.js';
import { Lantern } from '../entities/Lantern.js';
import {
  ToriiGate,
  Whirlpool,
  RiverRock,
  SpiritBell,
  FireflyOrb,
} from '../entities/RiverFeatures.js';

/**
 * Core gameplay scene for Tōrō Nagashi: River of Lanterns.
 * Manages incense current physics, crest resonance pairings, whirlpools,
 * spirit bells, midnight mist pressure, particles, audio & HUD updates.
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.nightIndex = Phaser.Math.Clamp(data?.nightIndex ?? 0, 0, NIGHTS.length - 1);
    this.night = NIGHTS[this.nightIndex];
  }

  create() {
    this.audio = this.registry.get('audio');
    this.ui = this.registry.get('overlayUI');

    // Simulation state
    this.timeElapsed = 0;
    this.score = 0;
    this.guided = 0;
    this.resonanceCount = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.lives = this.night.maxLives;
    this.incense = PHYSICS.maxIncense;
    this.mist = PHYSICS.mistStart;
    this.paused = false;
    this.ended = false;
    this.lastCrestGuided = null;
    this.hudTimer = 0;
    this.tutorialDismissed = !this.night.showTutorial;

    // Entity collections
    this.scenery = new Scenery(this);
    this.trails = [];
    this.activeTrail = null;
    this.lanterns = [];
    this.fireflies = [];
    this.gates = this.night.gates.map((g, i) => new ToriiGate(this, g, i));
    this.rocks = this.night.rocks.map((r) => new RiverRock(this, r));
    this.whirlpools = this.night.whirlpools.map((w) => new Whirlpool(this, w));
    this.bells = this.night.bells.map((b) => new SpiritBell(this, b));

    // Graphics layers for incense trails, harmonic links, and tutorial hint
    this.trailGfx = this.add.graphics().setDepth(10);
    this.linkGfx = this.add.graphics().setDepth(11);
    this.hintGfx = this.add.graphics().setDepth(24);
    this.hintText = this.add.text(445, 290, 'Drag to paint a glowing current →', {
      fontFamily: '"Inter", sans-serif',
      fontSize: '16px',
      color: '#fff4d4',
      backgroundColor: 'rgba(6, 20, 34, 0.62)',
      padding: { x: 14, y: 7 },
    }).setOrigin(0.5).setDepth(25);
    this.hintText.setVisible(!this.tutorialDismissed);

    // Subtle spark emitter for incense trails & celebrations
    this.sparkEmitter = this.add.particles(0, 0, 'spark_dot', {
      speed: { min: 14, max: 65 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.48, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: { min: 320, max: 760 },
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    }).setDepth(20);

    // Spawn timers
    this.spawnTimer = 0.8;
    this.fireflyTimer = 3.2;

    // Input handling
    this._setupInput();
    this._setupKeys();

    // Seed first lantern smoothly so player has immediate action
    this._spawnLantern(true);

    // Show clean HUD overlay
    this.ui.showHUD({
      night: this.night,
      muted: this.audio.muted,
      onPause: () => this.togglePause(),
      onRestart: () => this.scene.restart({ nightIndex: this.nightIndex }),
      onMenu: () => this.scene.start('MenuScene'),
      onToggleMute: () => {
        this.audio.unlock();
        return this.audio.toggleMute();
      },
    });
    this._pushHUD();

    // Subtle toast announcing the Night
    this.ui.showNightBanner(this.night);
  }

  _setupInput() {
    this.pointerDownPos = null;
    this.pointerMovedDist = 0;

    this.input.on('pointerdown', (pointer) => {
      if (this.paused || this.ended) return;
      this.audio.unlock();

      // Check Spirit Bell quick-tap
      if (this._tryRingBellAt(pointer.x, pointer.y)) return;

      this.pointerDownPos = { x: pointer.x, y: pointer.y };
      this.pointerMovedDist = 0;

      if (this.incense >= 4) {
        const clampedY = Phaser.Math.Clamp(pointer.y, RIVER_TOP + 12, RIVER_BOTTOM - 12);
        this.activeTrail = new IncenseTrail(pointer.x, clampedY);
        this.trails.push(this.activeTrail);
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (!this.activeTrail || !pointer.isDown || this.paused || this.ended) return;
      const clampedY = Phaser.Math.Clamp(pointer.y, RIVER_TOP + 12, RIVER_BOTTOM - 12);

      // Allow sweeping incense brush across Spirit Bells or Firefly Orbs
      this._tryRingBellAt(pointer.x, clampedY);
      this._tryCollectFireflyAt(pointer.x, clampedY, 34);

      if (this.incense <= 0.5) {
        this.activeTrail.finish();
        this.activeTrail = null;
        return;
      }

      const moved = this.activeTrail.addPoint(pointer.x, clampedY);
      if (moved > 0) {
        this.pointerMovedDist += moved;
        this.incense = Math.max(0, this.incense - moved * PHYSICS.incenseCostPerPx);
        this.sparkEmitter.emitParticleAt(pointer.x, clampedY, 1);
        this.audio.playKotoPluck(Phaser.Math.Clamp(moved / 40, 0.2, 1));

        if (this.pointerMovedDist > 36 && !this.tutorialDismissed) {
          this.tutorialDismissed = true;
          this.tweens.add({
            targets: this.hintText,
            alpha: 0,
            duration: 380,
            onComplete: () => this.hintText.setVisible(false),
          });
        }
      }
    });

    this.input.on('pointerup', (pointer) => {
      if (this.activeTrail) {
        this.activeTrail.finish();
        this.activeTrail = null;
      }

      // Quick tap without dragging emits a soothing tactile water ripple pulse
      if (this.pointerDownPos && this.pointerMovedDist < 18 && !this.paused && !this.ended) {
        if (this.incense >= PHYSICS.rippleCost) {
          this._emitWaterPulse(pointer.x, pointer.y);
        }
      }
      this.pointerDownPos = null;
    });
  }

  _setupKeys() {
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-R', () => {
      if (!this.ended) this.scene.restart({ nightIndex: this.nightIndex });
    });
    this.input.keyboard.on('keydown-M', () => {
      const muted = this.audio.toggleMute();
      this.ui.updateMuteButton(muted);
    });
  }

  togglePause() {
    if (this.ended) return;
    this.paused = !this.paused;
    this.ui.setPaused(this.paused);
  }

  _emitWaterPulse(x, y) {
    this.incense = Math.max(0, this.incense - PHYSICS.rippleCost);
    this.audio.playRipple();
    this.spawnRipple(x, y, 0x8ef0dc, 0.72, PHYSICS.rippleRadius, 560);

    for (const l of this.lanterns) {
      if (l.resolved) continue;
      const dx = l.x - x;
      const dy = l.y - y;
      const d = Math.hypot(dx, dy);
      if (d > 4 && d < PHYSICS.rippleRadius) {
        const push = (1 - d / PHYSICS.rippleRadius) * PHYSICS.rippleForce;
        l.vx += (dx / d) * push;
        l.vy += (dy / d) * push;
      }
    }
  }

  _tryRingBellAt(x, y) {
    for (const bell of this.bells) {
      if (!bell.isReady) continue;
      if (Math.hypot(bell.x - x, bell.y - y) <= bell.radius + 18) {
        if (bell.ring()) {
          this._onSpiritBellRung(bell);
          return true;
        }
      }
    }
    return false;
  }

  _onSpiritBellRung(bell) {
    this.audio.playSpiritBell();
    this.mist = Math.max(0, this.mist - 14);
    this.incense = Math.min(PHYSICS.maxIncense, this.incense + 36);
    this.score += 100;
    this.whirlpools.forEach((w) => w.calm(4.8));

    this.spawnRipple(bell.x, bell.y, 0xffe28a, 0.85, 220, 920);
    this.spawnRipple(bell.x, bell.y, 0x7ff2d6, 0.5, 310, 1180);
    this._spawnFloatingText(bell.x, bell.y - 24, 'Tide Calmed · +100', '#ffe49e');
    this.sparkEmitter.emitParticleAt(bell.x, bell.y, 12);
  }

  _tryCollectFireflyAt(x, y, extraRadius = 0) {
    for (let i = this.fireflies.length - 1; i >= 0; i -= 1) {
      const f = this.fireflies[i];
      if (f.collected) continue;
      if (Math.hypot(f.x - x, f.y - y) <= f.radius + extraRadius) {
        f.collected = true;
        this.audio.playFirefly();
        this.incense = Math.min(PHYSICS.maxIncense, this.incense + 28);
        this.score += 120;
        this.mist = Math.max(0, this.mist - 5);
        this.sparkEmitter.emitParticleAt(f.x, f.y, 10);
        this.spawnRipple(f.x, f.y, 0x9bf7cf, 0.65, 65, 520);
        this._spawnFloatingText(f.x, f.y - 16, '+Incense · +120', '#9af2db');

        // Heal nearest lantern slightly
        const nearest = this._findNearestLantern(f.x, f.y, 170);
        if (nearest) nearest.heal(1);

        f.destroy();
        this.fireflies.splice(i, 1);
      }
    }
  }

  _findNearestLantern(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const l of this.lanterns) {
      if (l.resolved) continue;
      const d = Math.hypot(l.x - x, l.y - y);
      if (d < bestD) {
        bestD = d;
        best = l;
      }
    }
    return best;
  }

  _spawnLantern(first = false) {
    const pool = this.night.crestPool;
    const crestId = pool[Math.floor(Math.random() * pool.length)];
    const y = first
      ? 358
      : RIVER_TOP + 84 + Math.random() * (RIVER_BOTTOM - RIVER_TOP - 168);
    const l = new Lantern(this, first ? 120 : 28, y, crestId, this.night.flowMultiplier);
    this.lanterns.push(l);
  }

  _spawnFirefly() {
    const y = RIVER_TOP + 85 + Math.random() * (RIVER_BOTTOM - RIVER_TOP - 170);
    this.fireflies.push(new FireflyOrb(this, 60, y));
  }

  spawnRipple(x, y, color, alpha = 0.35, radius = 44, duration = 680) {
    const ring = this.add.circle(x, y, 8, color, 0).setDepth(6);
    ring.setStrokeStyle(2, color, alpha);
    this.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  _spawnFloatingText(x, y, text, color = '#fff2ce', size = 17) {
    const t = this.add.text(x, y, text, {
      fontFamily: '"Inter", sans-serif',
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color,
      stroke: '#040d17',
      strokeThickness: 5,
      shadow: { offsetX: 0, offsetY: 2, color: '#000000', blur: 8, fill: true },
    }).setOrigin(0.5).setDepth(42);

    this.tweens.add({
      targets: t,
      y: y - 46,
      duration: 1350,
      ease: 'Cubic.easeOut',
    });
    this.tweens.add({
      targets: t,
      alpha: 0,
      delay: 680,
      duration: 670,
      ease: 'Quad.easeIn',
      onComplete: () => t.destroy(),
    });
  }

  _onGatePassed(lantern, gate) {
    lantern.passedGates.add(gate.index);
    const isHarmonic = lantern.crestId === gate.crestId;
    this.guided += 1;

    if (isHarmonic) {
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.resonanceCount += 1;
      const pts = 250 + this.combo * 75;
      this.score += pts;
      this.mist = Math.max(0, this.mist - 16);
      this.incense = Math.min(PHYSICS.maxIncense, this.incense + 22);
      lantern.heal(1);
      lantern.pulseResonance();
      gate.triggerGlow(true);
      this.audio.playHarmonicChord(this.combo);
      this.spawnRipple(gate.x, lantern.y, lantern.crest.color, 0.9, 155, 860);
      this.spawnRipple(gate.x, lantern.y, 0xfff1c4, 0.65, 220, 1080);
      this.sparkEmitter.emitParticleAt(gate.x, lantern.y, 18);
      this._spawnFloatingText(
        gate.x,
        lantern.y - 30,
        `HARMONY ×${this.combo}  +${pts}`,
        lantern.crest.css,
        18,
      );
      this.cameras.main.shake(120, 0.0028);
    } else {
      this.combo = 1;
      const pts = 140;
      this.score += pts;
      this.mist = Math.max(0, this.mist - 7);
      this.incense = Math.min(PHYSICS.maxIncense, this.incense + 10);
      gate.setCrest(lantern.crestId);
      gate.triggerGlow(false);
      this.audio.playToriiBell(1);
      this.spawnRipple(gate.x, lantern.y, lantern.crest.color, 0.68, 96, 680);
      this.sparkEmitter.emitParticleAt(gate.x, lantern.y, 8);
      this._spawnFloatingText(gate.x, lantern.y - 24, `GUIDED +${pts}`, '#f9efd8', 15);
    }

    this.lastCrestGuided = lantern.crestId;
    lantern.destroyWithFade(true);

    // Check Night victory
    if (!this.night.isEndless && this.guided >= this.night.targetLanterns) {
      this._finishNight(true);
    }
  }

  _onLanternLost(lantern, reason = 'extinguished') {
    if (lantern.resolved) return;
    this.lives = Math.max(0, this.lives - 1);
    this.combo = 0;
    this.mist = Math.min(PHYSICS.mistMax, this.mist + 9);
    this.audio.playLanternLost();
    this.spawnRipple(lantern.x, lantern.y, 0x7a9ab0, 0.55, 60, 560);

    const msg = reason === 'missed' ? 'Drifted Past' : 'Flame Dimmed';
    this._spawnFloatingText(
      Phaser.Math.Clamp(lantern.x, 120, GAME_WIDTH - 120),
      Phaser.Math.Clamp(lantern.y - 20, 120, GAME_HEIGHT - 120),
      msg,
      '#ff9aa8',
      15,
    );

    lantern.destroyWithFade(false);
    this.cameras.main.shake(160, 0.0045);

    if (this.lives <= 0) {
      this._finishNight(false);
    }
  }

  _finishNight(victory) {
    if (this.ended) return;
    this.ended = true;
    this.audio.playDawnBell();

    // Small delay so player savors final bell/explosion
    this.time.delayedCall(620, () => {
      const shrine = this.registry.get('shrineService');
      this.ui.showEndModal({
        victory,
        night: this.night,
        nightIndex: this.nightIndex,
        hasNextNight: this.nightIndex < NIGHTS.length - 1,
        score: this.score,
        guided: this.guided,
        resonance: this.resonanceCount,
        bestCombo: this.bestCombo,
        crest: this.lastCrestGuided || 'amber',
        shrineService: shrine,
        onReplay: () => this.scene.restart({ nightIndex: this.nightIndex }),
        onNext: () => this.scene.start('GameScene', { nightIndex: this.nightIndex + 1 }),
        onMenu: () => this.scene.start('MenuScene'),
      });
    });
  }

  _drawTutorialHint() {
    const g = this.hintGfx;
    g.clear();
    if (this.tutorialDismissed) return;

    const pulse = 0.55 + 0.45 * Math.sin(this.timeElapsed * 3.5);
    g.lineStyle(4, 0xffd578, 0.42 * pulse);
    g.beginPath();
    g.moveTo(220, 360);
    for (let i = 1; i <= 18; i += 1) {
      const t = i / 18;
      const x = 220 + t * 520;
      const y = 360 - Math.sin(t * Math.PI) * 58;
      g.lineTo(x, y);
    }
    g.strokePath();

    // Animated drifting glowing brush orb demonstrating the swipe path
    const phase = (this.timeElapsed * 0.55) % 1;
    const ox = 220 + phase * 520;
    const oy = 360 - Math.sin(phase * Math.PI) * 58;
    g.fillStyle(0xfff4c9, 0.9);
    g.fillCircle(ox, oy, 8);
    g.fillStyle(0x6ce8ca, 0.35);
    g.fillCircle(ox, oy, 18);
  }

  _pushHUD() {
    this.ui.updateHUD({
      score: this.score,
      combo: this.combo,
      guided: this.guided,
      target: this.night.targetLanterns,
      isEndless: Boolean(this.night.isEndless),
      lives: this.lives,
      maxLives: this.night.maxLives,
      incense: this.incense / PHYSICS.maxIncense,
      mist: this.mist / PHYSICS.mistMax,
    });
  }

  update(_time, delta) {
    if (this.paused || this.ended) return;

    const dt = Math.min(0.05, delta / 1000);
    this.timeElapsed += dt;

    // Gentle scaling difficulty in Endless Obon
    const difficultyBoost = this.night.isEndless
      ? Math.min(0.7, this.guided * 0.018)
      : Math.min(0.35, this.guided * 0.015);
    const flowMult = this.night.flowMultiplier + difficultyBoost * 0.35;

    // Regenerate Incense Ink smoothly
    this.incense = Math.min(
      PHYSICS.maxIncense,
      this.incense + PHYSICS.incenseRegenPerSec * dt,
    );

    // Midnight Mist creeps steadily inward
    this.mist = Math.min(
      PHYSICS.mistMax,
      this.mist + (this.night.mistRate + difficultyBoost * 0.7) * dt,
    );
    if (this.mist >= PHYSICS.mistMax) {
      this._finishNight(false);
      return;
    }

    // Update scenery & river structures
    this.scenery.update(dt, this.mist);
    this.gates.forEach((gate) => gate.update(dt, this.timeElapsed));
    this.rocks.forEach((rock) => rock.update(this.timeElapsed));
    this.whirlpools.forEach((w) => w.update(dt));
    this.bells.forEach((b) => b.update(dt, this.timeElapsed));
    this._drawTutorialHint();

    // Update & render incense trails
    const tg = this.trailGfx;
    tg.clear();
    for (let i = this.trails.length - 1; i >= 0; i -= 1) {
      const tr = this.trails[i];
      tr.update(dt);
      if (tr.isExpired) {
        if (tr === this.activeTrail) this.activeTrail = null;
        this.trails.splice(i, 1);
      } else {
        tr.draw(tg, this.timeElapsed);
      }
    }

    // Spawn lanterns
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const nextInterval = Math.max(
        this.night.minSpawnInterval,
        this.night.spawnInterval - difficultyBoost * 1.4,
      );
      this.spawnTimer = nextInterval;
      this._spawnLantern(false);
    }

    // Spawn collectible fireflies
    this.fireflyTimer -= dt;
    if (this.fireflyTimer <= 0 && this.fireflies.length < 2) {
      this.fireflyTimer = this.night.fireflyInterval;
      this._spawnFirefly();
    }

    // Update fireflies
    for (let i = this.fireflies.length - 1; i >= 0; i -= 1) {
      const f = this.fireflies[i];
      f.update(dt, this.timeElapsed);
      if (f.x > GAME_WIDTH + 30) {
        f.destroy();
        this.fireflies.splice(i, 1);
      }
    }

    // Cross-wind breeze
    const crossWindY =
      Math.sin(this.timeElapsed * this.night.crossWindFreq) * this.night.crossWindAmp;

    // Update lanterns & physics interactions
    const linkGfx = this.linkGfx;
    linkGfx.clear();

    for (let i = this.lanterns.length - 1; i >= 0; i -= 1) {
      const l = this.lanterns[i];
      if (l.resolved) {
        this.lanterns.splice(i, 1);
        continue;
      }

      // Apply incense current forces
      for (const tr of this.trails) {
        const f = tr.getForceAt(l.x, l.y);
        if (f) {
          l.vx += f.fx * dt;
          l.vy += f.fy * dt;
        }
      }

      // Apply whirlpool forces
      for (const w of this.whirlpools) {
        const f = w.getForceAt(l.x, l.y);
        if (f) {
          l.vx += f.fx * dt;
          l.vy += f.fy * dt;
        }
      }

      l.update(dt, this.timeElapsed, flowMult, crossWindY);

      // Collide with river rocks
      for (const rock of this.rocks) {
        const dx = l.x - rock.x;
        const dy = l.y - rock.y;
        const dist = Math.hypot(dx, dy);
        const minDist = rock.radius + l.radius - 4;
        if (dist < minDist && dist > 0.01) {
          const nx = dx / dist;
          const ny = dy / dist;
          l.x = rock.x + nx * minDist;
          l.y = rock.y + ny * minDist;
          l.vx += nx * 135;
          l.vy += ny * 135;

          const extinguished = l.damage(1);
          this.audio.playRockBump();
          this.spawnRipple(rock.x + nx * rock.radius, rock.y + ny * rock.radius, 0xffd2a1, 0.6, 52, 480);
          if (extinguished) {
            this._onLanternLost(l, 'extinguished');
            break;
          }
        }
      }
      if (l.resolved) continue;

      // Lantern rings Spirit Bell
      for (const bell of this.bells) {
        if (bell.isReady && Math.hypot(bell.x - l.x, bell.y - l.y) < bell.radius + l.radius) {
          if (bell.ring()) this._onSpiritBellRung(bell);
        }
      }

      // Lantern collects Firefly Orb
      this._tryCollectFireflyAt(l.x, l.y, l.radius + 10);

      // Check Torii Gate passage
      for (const gate of this.gates) {
        if (!l.passedGates.has(gate.index) && gate.containsLantern(l)) {
          this._onGatePassed(l, gate);
          break;
        }
      }
      if (l.resolved) continue;

      // Lantern swallowed past far right without gate passage
      if (l.x > GAME_WIDTH + 34) {
        this._onLanternLost(l, 'missed');
      }
    }

    // Same-crest Memory Resonance pairing between close drifting lanterns!
    for (let i = 0; i < this.lanterns.length; i += 1) {
      const a = this.lanterns[i];
      if (a.resolved) continue;
      for (let j = i + 1; j < this.lanterns.length; j += 1) {
        const b = this.lanterns[j];
        if (b.resolved || a.crestId !== b.crestId) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < PHYSICS.pairDistance + 36) {
          const glowAlpha = Phaser.Math.Clamp(1 - d / (PHYSICS.pairDistance + 36), 0.12, 0.85);
          linkGfx.lineStyle(2.5, CRESTS[a.crestId].glow, glowAlpha);
          linkGfx.beginPath();
          linkGfx.moveTo(a.x, a.y);
          linkGfx.lineTo(b.x, b.y);
          linkGfx.strokePath();

          if (d < PHYSICS.pairDistance && a.pairCooldown <= 0 && b.pairCooldown <= 0) {
            a.pairCooldown = PHYSICS.pairBonusCooldown;
            b.pairCooldown = PHYSICS.pairBonusCooldown;
            a.heal(1);
            b.heal(1);
            a.pulseResonance();
            b.pulseResonance();
            this.score += 150;
            this.mist = Math.max(0, this.mist - 8);
            this.audio.playHarmonicChord(this.combo + 1);
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            this.spawnRipple(mx, my, CRESTS[a.crestId].color, 0.72, 82, 680);
            this._spawnFloatingText(mx, my - 20, 'Memory Pair +150', CRESTS[a.crestId].css, 15);
          }
        }
      }
    }

    // Throttled DOM HUD sync (~15Hz)
    this.hudTimer += dt;
    if (this.hudTimer >= 0.065) {
      this.hudTimer = 0;
      this._pushHUD();
    }
  }
}
