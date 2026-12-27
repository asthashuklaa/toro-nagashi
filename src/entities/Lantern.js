import Phaser from 'phaser';
import { CRESTS, PHYSICS, RIVER_TOP, RIVER_BOTTOM } from '../config/constants.js';

let nextLanternId = 1;

/**
 * Floating tōrō spirit paper lantern entity.
 * Carries an ancestral crest (sakura / jade / amber), flickering candle flame,
 * inverted shimmering water reflection, and gentle wake ripples.
 */
export class Lantern {
  constructor(scene, x, y, crestId, flowMultiplier = 1) {
    this.scene = scene;
    this.id = nextLanternId;
    nextLanternId += 1;

    this.crestId = crestId;
    this.crest = CRESTS[crestId] || CRESTS.amber;

    this.x = x;
    this.y = y;
    this.vx = PHYSICS.baseFlowX * flowMultiplier + 18;
    this.vy = (Math.random() - 0.5) * 20;
    this.radius = PHYSICS.lanternRadius;

    this.hp = 3;
    this.maxHp = 3;
    this.phase = Math.random() * Math.PI * 2;
    this.hitCooldown = 0;
    this.pairCooldown = 0;
    this.passedGates = new Set();
    this.resolved = false;
    this.boostGlow = 0;
    this.mistExposure = 0;
    this.rippleTimer = Math.random() * 0.6;

    // Visual container
    this.container = scene.add.container(x, y).setDepth(12);

    // Inverted shimmering water reflection beneath lantern
    this.reflection = scene.add.image(0, 26, 'glow_soft');
    this.reflection.setTint(this.crest.color);
    this.reflection.setAlpha(0.28);
    this.reflection.setScale(0.88, 0.42);
    this.container.add(this.reflection);

    // Outer ambient glow halo
    this.glowHalo = scene.add.image(0, 0, 'glow_soft');
    this.glowHalo.setTint(this.crest.color);
    this.glowHalo.setAlpha(0.45);
    this.glowHalo.setBlendMode(Phaser.BlendModes.ADD);
    this.glowHalo.setScale(1.15);
    this.container.add(this.glowHalo);

    // Detailed lantern body drawn once on crisp local Graphics
    this.bodyGfx = scene.add.graphics();
    this._drawBody();
    this.container.add(this.bodyGfx);

    // Minimalist crest glyph for instant readability & colorblind friendliness
    this.glyph = scene.add.text(0, -1, this.crest.kanji, {
      fontFamily: '"Shippori Mincho", serif',
      fontSize: '14px',
      color: '#5a2b14',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.container.add(this.glyph);

    // Flickering inner flame crown
    this.flame = scene.add.image(0, -18, 'glow_soft');
    this.flame.setTint(0xffe799);
    this.flame.setScale(0.28);
    this.flame.setBlendMode(Phaser.BlendModes.ADD);
    this.container.add(this.flame);

    // Small wax/flame integrity pips underneath raft
    this.pipGfx = scene.add.graphics();
    this.container.add(this.pipGfx);
    this._drawPips();

    // Gentle spawn fade-in
    this.container.setScale(0.35);
    this.container.setAlpha(0);
    scene.tweens.add({
      targets: this.container,
      scale: 1,
      alpha: 1,
      duration: 420,
      ease: 'Back.easeOut',
    });
  }

  _drawBody() {
    const g = this.bodyGfx;
    g.clear();

    // Dark cedar raft tray floating on water
    g.fillStyle(0x2d170f, 0.95);
    g.fillRoundedRect(-20, 10, 40, 9, 4);
    g.lineStyle(1.4, 0x8f5b2f, 0.8);
    g.strokeRoundedRect(-20, 10, 40, 9, 4);

    // Soft colored crest rim glowing around lantern base
    g.lineStyle(2.2, this.crest.color, 0.85);
    g.strokeRoundedRect(-17, -14, 34, 26, 6);

    // Translucent warm washi paper sides
    g.fillStyle(this.crest.paper, 0.96);
    g.fillRoundedRect(-15, -13, 30, 24, 5);

    // Subtle crest wash across paper panel
    g.fillStyle(this.crest.color, 0.28);
    g.fillRoundedRect(-12, -10, 24, 18, 4);

    // Vertical wooden corner struts
    g.fillStyle(0x4a2415, 0.95);
    g.fillRect(-16, -15, 3.2, 28);
    g.fillRect(12.8, -15, 3.2, 28);

    // Top lacquered rim cap
    g.fillStyle(0x3a1c11, 0.98);
    g.fillRoundedRect(-18, -17, 36, 5, 2);

    // Tiny gold top finial
    g.fillStyle(0xeeb95a, 0.9);
    g.fillRect(-6, -19, 12, 2.5);
  }

  _drawPips() {
    const g = this.pipGfx;
    g.clear();
    const total = this.maxHp;
    const spacing = 8;
    const startX = -((total - 1) * spacing) / 2;
    for (let i = 0; i < total; i += 1) {
      const px = startX + i * spacing;
      const alive = i < this.hp;
      g.fillStyle(alive ? 0xffe484 : 0x26323d, alive ? 0.95 : 0.65);
      g.fillCircle(px, 23, alive ? 2.4 : 2);
    }
  }

  damage(amount = 1) {
    if (this.hitCooldown > 0 || this.resolved) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitCooldown = 0.85;
    this._drawPips();

    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1.18,
      scaleY: 0.84,
      duration: 95,
      yoyo: true,
    });
    return this.hp <= 0;
  }

  heal(amount = 1) {
    if (this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + amount);
      this._drawPips();
    }
    this.boostGlow = 1;
  }

  pulseResonance() {
    this.boostGlow = 1.2;
    this.scene.tweens.add({
      targets: this.container,
      scale: 1.22,
      duration: 180,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  update(dt, time, flowMultiplier = 1, crossWindY = 0) {
    if (this.resolved) return;

    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    this.pairCooldown = Math.max(0, this.pairCooldown - dt);
    this.boostGlow = Math.max(0, this.boostGlow - dt * 1.4);

    // Gentle natural river current baseline + mild sinusoidal cross-breeze
    const targetFlowX = PHYSICS.baseFlowX * flowMultiplier;
    this.vx += (targetFlowX - this.vx) * PHYSICS.dragPerSec * dt * 0.45;
    this.vy += (crossWindY - this.vy) * PHYSICS.dragPerSec * dt * 0.55;

    // Clamp top speed for graceful control
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > PHYSICS.maxLanternSpeed) {
      const s = PHYSICS.maxLanternSpeed / speed;
      this.vx *= s;
      this.vy *= s;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Soft cushioned bounce off riverbanks
    const topBound = RIVER_TOP + 28;
    const botBound = RIVER_BOTTOM - 28;
    if (this.y < topBound) {
      this.y = topBound;
      this.vy = Math.abs(this.vy) * 0.55 + 16;
    } else if (this.y > botBound) {
      this.y = botBound;
      this.vy = -Math.abs(this.vy) * 0.55 - 16;
    }

    // Bobbing & flicker visuals
    const bob = Math.sin(time * 2.6 + this.phase) * 3.2;
    const flick = 0.88 + 0.12 * Math.sin(time * 8.5 + this.phase * 1.7);
    const hpRatio = 0.45 + 0.55 * (this.hp / this.maxHp);

    this.container.setPosition(this.x, this.y + bob);
    this.container.setRotation(Phaser.Math.Clamp(this.vy * 0.0022, -0.22, 0.22));

    this.glowHalo.setScale((1.08 + this.boostGlow * 0.55) * flick * hpRatio);
    this.glowHalo.setAlpha((0.36 + this.boostGlow * 0.35) * flick * hpRatio);

    this.reflection.setScale(0.84 * (0.9 + Math.sin(time * 3.8 + this.phase) * 0.12), 0.38);
    this.reflection.setAlpha(0.24 * flick * hpRatio);

    this.flame.setScale(0.28 * flick * hpRatio);
    this.bodyGfx.setAlpha(this.hitCooldown > 0 && Math.floor(time * 16) % 2 === 0 ? 0.55 : 1);

    // Subtle expanding water wake ripples emitted by moving lanterns
    this.rippleTimer -= dt;
    if (this.rippleTimer <= 0 && this.scene.spawnRipple) {
      this.rippleTimer = 0.72 + Math.random() * 0.28;
      this.scene.spawnRipple(this.x - 10, this.y + 12, this.crest.color, 0.26, 28, 650);
    }
  }

  destroyWithFade(success = true) {
    if (this.resolved) return;
    this.resolved = true;

    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      scale: success ? 1.45 : 0.45,
      y: success ? this.container.y - 26 : this.container.y + 12,
      duration: success ? 480 : 340,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.container.destroy();
      },
    });
  }
}
