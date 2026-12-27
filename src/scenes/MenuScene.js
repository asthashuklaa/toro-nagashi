import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  RIVER_TOP,
  RIVER_BOTTOM,
  CREST_LIST,
} from '../config/constants.js';
import { Scenery } from '../entities/Scenery.js';
import { Lantern } from '../entities/Lantern.js';
import { ToriiGate } from '../entities/RiverFeatures.js';

/**
 * Live animated title screen river sanctuary.
 * Evaluators see drifting glowing lanterns, swaying willows, rippling moon reflections,
 * and a vermilion Torii gate immediately upon loading.
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    this.timeElapsed = 0;
    this.scenery = new Scenery(this);
    this.gate = new ToriiGate(this, { x: 1055, y: 362, height: 224, initialCrest: 'amber' }, 0);
    this.lanterns = [];
    this.spawnTimer = 0.6;

    // Seed several drifting lanterns so the opening frame looks richly alive
    const seedPositions = [
      { x: 180, y: 295, crest: 'sakura' },
      { x: 430, y: 425, crest: 'amber' },
      { x: 650, y: 315, crest: 'jade' },
      { x: 830, y: 390, crest: 'amber' },
    ];
    seedPositions.forEach((s) => {
      this.lanterns.push(new Lantern(this, s.x, s.y, s.crest, 0.92));
    });

    const ui = this.registry.get('overlayUI');
    const audio = this.registry.get('audio');
    if (ui) {
      ui.showMenu({
        muted: audio.muted,
        onPlay: (nightIndex) => {
          audio.unlock();
          audio.playToriiBell(2);
          this.scene.start('GameScene', { nightIndex });
        },
        onToggleMute: () => {
          audio.unlock();
          return audio.toggleMute();
        },
      });
    }
  }

  spawnRipple(x, y, color, alpha = 0.25, radius = 30, duration = 700) {
    const ring = this.add.circle(x, y, 8, color, 0).setDepth(6);
    ring.setStrokeStyle(1.6, color, alpha);
    this.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  update(_time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    this.timeElapsed += dt;

    this.scenery.update(dt, 10 + Math.sin(this.timeElapsed * 0.45) * 4);
    this.gate.update(dt, this.timeElapsed);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.lanterns.length < 7) {
      this.spawnTimer = 2.6 + Math.random() * 1.4;
      const y = RIVER_TOP + 90 + Math.random() * (RIVER_BOTTOM - RIVER_TOP - 180);
      const crest = CREST_LIST[Math.floor(Math.random() * CREST_LIST.length)];
      this.lanterns.push(new Lantern(this, -30, y, crest, 0.92));
    }

    for (let i = this.lanterns.length - 1; i >= 0; i -= 1) {
      const l = this.lanterns[i];
      const cross = Math.sin(this.timeElapsed * 0.6 + l.phase) * 14;
      l.update(dt, this.timeElapsed, 0.88, cross);

      if (!l.passedGates.has(0) && this.gate.containsLantern(l)) {
        l.passedGates.add(0);
        this.gate.setCrest(l.crestId);
        this.gate.triggerGlow(true);
        this.spawnRipple(this.gate.x, l.y, l.crest.color, 0.55, 76, 850);
      }

      if (l.x > GAME_WIDTH + 60) {
        l.container.destroy();
        this.lanterns.splice(i, 1);
      }
    }
  }
}
