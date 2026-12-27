import Phaser from 'phaser';
import { CRESTS, PALETTE } from '../config/constants.js';

/**
 * Vermilion Shinto Torii Gate standing in the misty river.
 * Displays its active Resonance Crest on its central gold plaque (gakuzuka).
 * Passing a matching lantern triggers a Harmonic Resonance shockwave!
 */
export class ToriiGate {
  constructor(scene, config, index = 0) {
    this.scene = scene;
    this.index = index;
    this.x = config.x;
    this.y = config.y;
    this.height = config.height || 170;
    this.crestId = config.initialCrest || 'amber';
    this.pulse = 0;

    this.gfx = scene.add.graphics().setDepth(16);
    this.aura = scene.add.image(this.x, this.y, 'glow_soft');
    this.aura.setDepth(5);
    this.aura.setBlendMode(Phaser.BlendModes.ADD);
    this.aura.setScale(1.6, this.height / 85);

    this.plaqueText = scene.add.text(this.x, this.y - this.height / 2 - 4, CRESTS[this.crestId].kanji, {
      fontFamily: '"Shippori Mincho", serif',
      fontSize: '15px',
      color: '#ffe8a8',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(17);

    this.setCrest(this.crestId);
  }

  get topY() {
    return this.y - this.height / 2;
  }

  get bottomY() {
    return this.y + this.height / 2;
  }

  setCrest(crestId) {
    this.crestId = crestId;
    const c = CRESTS[crestId] || CRESTS.amber;
    this.aura.setTint(c.color);
    this.plaqueText.setText(c.kanji);
  }

  triggerGlow(isHarmonic = false) {
    this.pulse = isHarmonic ? 1.5 : 0.9;
  }

  containsLantern(lantern) {
    const insideY = lantern.y >= this.topY + 10 && lantern.y <= this.bottomY - 10;
    const crossedX = Math.abs(lantern.x - this.x) < 22;
    return insideY && crossedX;
  }

  update(dt, time) {
    this.pulse = Math.max(0, this.pulse - dt * 1.9);
    const crest = CRESTS[this.crestId] || CRESTS.amber;
    const breathe = 0.85 + 0.15 * Math.sin(time * 2.4 + this.index);

    this.aura.setAlpha((0.18 + this.pulse * 0.32) * breathe);
    this.aura.setScale(1.3 + this.pulse * 0.55, (this.height / 84) * (0.98 + this.pulse * 0.08));

    const g = this.gfx;
    g.clear();

    const x = this.x;
    const ty = this.topY;
    const by = this.bottomY;

    // Glowing threshold curtain across gate opening
    g.fillStyle(crest.color, (0.08 + this.pulse * 0.24) * breathe);
    g.fillRect(x - 10, ty + 14, 20, this.height - 26);

    // Subtle shimmer lines inside opening
    g.lineStyle(2, crest.glow, (0.28 + this.pulse * 0.4) * breathe);
    g.beginPath();
    g.moveTo(x, ty + 18);
    g.lineTo(x, by - 14);
    g.strokePath();

    // Water reflections beneath both pillars
    g.fillStyle(PALETTE.vermilion, 0.22);
    g.fillRect(x - 14, ty - 2, 28, 22);
    g.fillRect(x - 14, by + 6, 28, 28);

    // Pillars (north & south perspective viewed from above-angle)
    this._drawPillar(g, x, ty + 10);
    this._drawPillar(g, x, by - 8);

    // Spanning nuki crossbeam overhead connecting both pillars
    g.fillStyle(PALETTE.vermilion, 0.96);
    g.fillRoundedRect(x - 8, ty - 14, 16, this.height + 24, 5);
    g.fillStyle(PALETTE.vermilionBright, 0.85);
    g.fillRoundedRect(x - 4, ty - 12, 5, this.height + 20, 3);

    // Black lacquered kasagi top beam accent
    g.fillStyle(0x1f1415, 0.95);
    g.fillRoundedRect(x - 11, ty - 20, 22, 12, 4);
    g.fillRoundedRect(x - 11, by + 6, 22, 12, 4);

    // Gold collar rings on ends
    g.fillStyle(PALETTE.gold, 0.92);
    g.fillRect(x - 9, ty - 7, 18, 4);
    g.fillRect(x - 9, by + 2, 18, 4);

    // Hanging white shide paper streamers swaying along rope
    const shideCount = 4;
    for (let i = 1; i <= shideCount; i += 1) {
      const sy = ty + (i / (shideCount + 1)) * this.height;
      const sway = Math.sin(time * 2.8 + i * 1.1 + this.index) * 3.5;
      g.fillStyle(0xfdf7e7, 0.9);
      g.beginPath();
      g.moveTo(x + 8, sy - 3);
      g.lineTo(x + 15 + sway, sy);
      g.lineTo(x + 11 + sway, sy + 5);
      g.lineTo(x + 17 + sway, sy + 9);
      g.lineTo(x + 8, sy + 5);
      g.closePath();
      g.fillPath();
    }

    // Active crest badge medallion at top pillar center
    g.fillStyle(0x2a1410, 0.98);
    g.fillCircle(x, ty - 4, 13);
    g.lineStyle(2.4, crest.color, 0.98);
    g.strokeCircle(x, ty - 4, 13);
  }

  _drawPillar(g, x, y) {
    g.fillStyle(0x241310, 0.95);
    g.fillCircle(x, y, 13);
    g.fillStyle(PALETTE.vermilion, 1);
    g.fillCircle(x, y, 10);
    g.fillStyle(PALETTE.gold, 0.85);
    g.fillCircle(x, y, 4);
    // White ripple ring around submerged base
    g.lineStyle(1.4, 0x99dce8, 0.36);
    g.strokeEllipse(x, y + 6, 30, 14);
  }

  destroy() {
    this.gfx.destroy();
    this.aura.destroy();
    this.plaqueText.destroy();
  }
}

/**
 * Swirling river whirlpool vortex that gently tugs nearby lanterns inward & tangentially.
 * Can be calmed temporarily by ringing a Spirit Bell.
 */
export class Whirlpool {
  constructor(scene, config) {
    this.scene = scene;
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius || 96;
    this.strength = config.strength || 140;
    this.spin = config.spin || 1;
    this.angle = Math.random() * Math.PI * 2;
    this.calmTimer = 0;

    this.gfx = scene.add.graphics().setDepth(4);
  }

  calm(duration = 4.5) {
    this.calmTimer = Math.max(this.calmTimer, duration);
  }

  getForceAt(x, y) {
    const dx = this.x - x;
    const dy = this.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > this.radius || dist < 6) return null;

    const calmFactor = this.calmTimer > 0 ? 0.16 : 1;
    const norm = 1 - dist / this.radius;
    const rx = dx / dist;
    const ry = dy / dist;
    // Tangential swirl vector
    const tx = -ry * this.spin;
    const ty = rx * this.spin;

    const inward = this.strength * 0.42 * norm * calmFactor;
    const swirl = this.strength * 0.92 * norm * calmFactor;

    return {
      fx: rx * inward + tx * swirl,
      fy: ry * inward + ty * swirl,
    };
  }

  update(dt) {
    this.calmTimer = Math.max(0, this.calmTimer - dt);
    const speed = this.calmTimer > 0 ? 0.65 : 2.6;
    this.angle += dt * speed * this.spin;

    const g = this.gfx;
    g.clear();
    const calmed = this.calmTimer > 0;
    const mainColor = calmed ? PALETTE.gold : PALETTE.whirlpool;
    const alphaMult = calmed ? 0.36 : 0.72;

    // Dark recessed center
    g.fillStyle(0x040d17, 0.32 * alphaMult);
    g.fillCircle(this.x, this.y, this.radius * 0.46);

    // Three layered rotating spiral arms
    for (let arm = 0; arm < 3; arm += 1) {
      const baseAngle = this.angle + (arm * Math.PI * 2) / 3;
      g.lineStyle(calmed ? 2 : 3.2, mainColor, 0.28 * alphaMult);
      g.beginPath();
      for (let s = 0; s <= 18; s += 1) {
        const t = s / 18;
        const r = 10 + t * (this.radius - 12);
        const a = baseAngle + t * 2.55 * this.spin;
        const px = this.x + Math.cos(a) * r;
        const py = this.y + Math.sin(a) * r;
        if (s === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    }

    // Outer subtle rim ring
    g.lineStyle(1.4, calmed ? 0xffe6a6 : 0x7fd1e2, 0.16 * alphaMult);
    g.strokeCircle(this.x, this.y, this.radius);
  }

  destroy() {
    this.gfx.destroy();
  }
}

/**
 * Mossy dark river boulder with white upstream water-foam lapping against it.
 */
export class RiverRock {
  constructor(scene, config) {
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius || 32;
    this.phase = Math.random() * Math.PI * 2;
    this.gfx = scene.add.graphics().setDepth(9);
  }

  update(time) {
    const g = this.gfx;
    g.clear();
    const r = this.radius;

    // Underwater shadow
    g.fillStyle(0x030a12, 0.5);
    g.fillEllipse(this.x + 5, this.y + 8, r * 2.25, r * 1.75);

    // Animated upstream foam arc (left edge facing flow)
    const foam = 0.22 + 0.12 * Math.sin(time * 3.1 + this.phase);
    g.lineStyle(3, 0xa8e4f0, foam);
    g.beginPath();
    g.arc(this.x - 2, this.y, r + 5 + Math.sin(time * 2.2 + this.phase) * 2, Math.PI * 0.65, Math.PI * 1.35);
    g.strokePath();

    // Base slate rock
    g.fillStyle(PALETTE.rockDark, 1);
    g.fillEllipse(this.x, this.y, r * 2.02, r * 1.66);

    // Moss patch
    g.fillStyle(0x284e43, 0.65);
    g.fillEllipse(this.x - r * 0.22, this.y - r * 0.18, r * 0.9, r * 0.62);

    // Moonlit rim highlight
    g.fillStyle(PALETTE.rockHighlight, 0.68);
    g.fillEllipse(this.x + r * 0.2, this.y - r * 0.26, r * 0.95, r * 0.54);
  }

  destroy() {
    this.gfx.destroy();
  }
}

/**
 * Interactive Spirit Bell (Suzukane) mounted above a lotus float.
 * Ring it by brushing incense over it, clicking near it, or passing a lantern through it.
 * Calms whirlpools, pushes back mist, and refills Incense Ink!
 */
export class SpiritBell {
  constructor(scene, config) {
    this.scene = scene;
    this.x = config.x;
    this.y = config.y;
    this.radius = 24;
    this.cooldown = 0;
    this.maxCooldown = 8.5;
    this.ringGlow = 0;

    this.gfx = scene.add.graphics().setDepth(14);
    this.glow = scene.add.image(this.x, this.y, 'glow_soft').setDepth(13);
    this.glow.setTint(0xffdc80).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9);
  }

  get isReady() {
    return this.cooldown <= 0;
  }

  ring() {
    if (!this.isReady) return false;
    this.cooldown = this.maxCooldown;
    this.ringGlow = 1.4;
    return true;
  }

  update(dt, time) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.ringGlow = Math.max(0, this.ringGlow - dt * 1.5);

    const g = this.gfx;
    g.clear();
    const bob = Math.sin(time * 2.2 + this.x) * 2.5;
    const y = this.y + bob;

    const readyPulse = this.isReady ? 0.8 + 0.2 * Math.sin(time * 4) : 0.25;
    this.glow.setPosition(this.x, y);
    this.glow.setAlpha((0.28 + this.ringGlow * 0.42) * readyPulse);
    this.glow.setScale(0.85 + this.ringGlow * 0.65);

    // Cooldown ring indicator
    if (!this.isReady) {
      const pct = 1 - this.cooldown / this.maxCooldown;
      g.lineStyle(2.5, 0x80a3ad, 0.35);
      g.strokeCircle(this.x, y, 22);
      g.lineStyle(2.5, 0xffd578, 0.85);
      g.beginPath();
      g.arc(this.x, y, 22, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      g.strokePath();
    } else {
      g.lineStyle(1.8, 0xffe49e, 0.6 * readyPulse);
      g.strokeCircle(this.x, y, 22 + Math.sin(time * 3.5) * 3);
    }

    // Lotus ring float
    g.fillStyle(0x2d4d44, 0.9);
    g.fillCircle(this.x, y, 14);
    g.fillStyle(this.isReady ? 0xf5c85b : 0x67757d, 0.96);
    g.fillCircle(this.x, y, 9.5);
    g.fillStyle(0xfff5d4, this.isReady ? 0.9 : 0.35);
    g.fillCircle(this.x - 2, y - 2, 3.2);
  }

  destroy() {
    this.gfx.destroy();
    this.glow.destroy();
  }
}

/**
 * Drifting Firefly Orb collectible that restores Incense Ink and Lantern flame.
 */
export class FireflyOrb {
  constructor(scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.vx = 22 + Math.random() * 14;
    this.baseY = y;
    this.age = 0;
    this.collected = false;

    this.glow = scene.add.image(x, y, 'glow_soft').setDepth(14);
    this.glow.setTint(0x9bf7cf).setBlendMode(Phaser.BlendModes.ADD).setScale(0.68);
    this.core = scene.add.circle(x, y, 6, 0xfff8c8, 1).setDepth(15);
  }

  update(dt, time) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y = this.baseY + Math.sin(time * 2.8 + this.age) * 18;
    const pulse = 0.8 + 0.25 * Math.sin(time * 7 + this.age);

    this.glow.setPosition(this.x, this.y).setScale(0.68 * pulse).setAlpha(0.62 * pulse);
    this.core.setPosition(this.x, this.y).setScale(pulse);
  }

  destroy() {
    this.glow.destroy();
    this.core.destroy();
  }
}
