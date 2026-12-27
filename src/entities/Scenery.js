import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  RIVER_TOP,
  RIVER_BOTTOM,
  PALETTE,
} from '../config/constants.js';

/**
 * Renders the atmospheric Ukiyo-e inspired river sanctuary:
 * - Moonlit indigo gradient & shimmering reflection pillar
 * - Parallax water flow ribbons
 * - Riverbanks with stone tōrō shore lanterns, shrine silhouettes & swaying willows
 * - Drifting sakura petals & ambient bank fireflies
 * - Dynamic Midnight Mist creeping from the upstream (left) bank
 */
export class Scenery {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;

    this.bgGfx = scene.add.graphics().setDepth(0);
    this.waterGfx = scene.add.graphics().setDepth(2);
    this.bankGfx = scene.add.graphics().setDepth(18);
    this.willowGfx = scene.add.graphics().setDepth(22);
    this.mistGfx = scene.add.graphics().setDepth(32);

    // Soft radial moon & glow sprites (silky falloff instead of hard circle edges)
    this.horizonGlow = scene.add.image(1165, 360, 'glow_soft').setDepth(1);
    this.horizonGlow.setTint(0x3a8499).setAlpha(0.28).setScale(6.2);

    this.moonHalo = scene.add.image(1168, 180, 'glow_soft').setDepth(1);
    this.moonHalo.setTint(0xdcf0ff).setAlpha(0.42).setScale(2.8);

    this.moonCore = scene.add.image(1168, 180, 'glow_soft').setDepth(1);
    this.moonCore.setTint(0xf8fcff).setAlpha(0.55).setScale(1.1);

    this.mistSprites = [];
    for (let i = 0; i < 14; i += 1) {
      const sp = scene.add.image(0, 0, 'glow_soft').setDepth(33);
      sp.setTint(i % 2 === 0 ? 0x1d4a5d : 0x0b1f31);
      sp.setAlpha(0.45);
      this.mistSprites.push(sp);
    }

    this.flowLines = [];
    this.petals = [];
    this.ambientFireflies = [];
    this.shoreLanterns = [];
    this.willows = [];
    this.topRocks = [];
    this.bottomRocks = [];
    this.mistPuffs = [];

    this._initProceduralDetails();
    this._drawStaticBackground();
  }

  _initProceduralDetails() {
    // Flowing current silk lines across the river
    for (let i = 0; i < 38; i += 1) {
      this.flowLines.push({
        x: Math.random() * GAME_WIDTH,
        y: RIVER_TOP + 18 + Math.random() * (RIVER_BOTTOM - RIVER_TOP - 36),
        len: 75 + Math.random() * 140,
        speed: 24 + Math.random() * 44,
        alpha: 0.04 + Math.random() * 0.09,
        amp: 3 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Floating sakura petals across the river
    for (let i = 0; i < 20; i += 1) {
      this.petals.push({
        x: Math.random() * GAME_WIDTH,
        y: RIVER_TOP + Math.random() * (RIVER_BOTTOM - RIVER_TOP),
        vx: 16 + Math.random() * 26,
        vy: 5 + Math.random() * 14,
        size: 2.5 + Math.random() * 2.5,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 2.2,
        alpha: 0.3 + Math.random() * 0.38,
      });
    }

    // Ambient golden bank fireflies
    for (let i = 0; i < 24; i += 1) {
      const top = Math.random() < 0.5;
      this.ambientFireflies.push({
        x: Math.random() * GAME_WIDTH,
        y: top ? 18 + Math.random() * 90 : GAME_HEIGHT - 18 - Math.random() * 90,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.4,
        driftX: (Math.random() - 0.5) * 14,
        size: 1.5 + Math.random() * 2.2,
      });
    }

    // Stone tōrō shore lanterns framing top & bottom banks
    const lanternPositions = [
      { x: 165, y: 74, top: true },
      { x: 460, y: 66, top: true },
      { x: 825, y: 68, top: true },
      { x: 1120, y: 74, top: true },
      { x: 245, y: 652, top: false },
      { x: 615, y: 660, top: false },
      { x: 990, y: 654, top: false },
    ];
    this.shoreLanterns = lanternPositions.map((p, idx) => ({
      ...p,
      phase: idx * 1.37,
    }));

    // Swaying willow clusters overhanging the banks
    this.willows = [
      { x: 105, y: -4, top: true, strands: 7, len: 86 },
      { x: 690, y: -4, top: true, strands: 8, len: 92 },
      { x: 1195, y: -4, top: true, strands: 6, len: 78 },
      { x: 390, y: GAME_HEIGHT + 4, top: false, strands: 7, len: 76 },
      { x: 1150, y: GAME_HEIGHT + 4, top: false, strands: 7, len: 82 },
    ];

    // Bank rock contours for organic shoreline
    for (let x = 0; x <= GAME_WIDTH + 60; x += 48) {
      this.topRocks.push({
        x,
        h: 58 + Math.sin(x * 0.011) * 14 + Math.cos(x * 0.029) * 8,
      });
      this.bottomRocks.push({
        x,
        h: 62 + Math.cos(x * 0.009) * 14 + Math.sin(x * 0.024) * 9,
      });
    }

    // Soft layered mist puffs along upstream edge
    for (let i = 0; i < 16; i += 1) {
      this.mistPuffs.push({
        y: RIVER_TOP - 25 + (i / 15) * (RIVER_BOTTOM - RIVER_TOP + 50),
        radius: 68 + Math.random() * 58,
        speed: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        offsetX: (Math.random() - 0.5) * 32,
      });
    }
  }

  _drawStaticBackground() {
    const g = this.bgGfx;
    g.clear();

    // Multi-band twilight river gradient
    const bands = 28;
    for (let i = 0; i < bands; i += 1) {
      const t = i / (bands - 1);
      const y = (t * GAME_HEIGHT);
      const h = Math.ceil(GAME_HEIGHT / bands) + 2;
      const distCenter = Math.abs(t - 0.5) * 2;
      const r = Math.round(Phaser.Math.Linear(20, 7, distCenter));
      const gr = Math.round(Phaser.Math.Linear(58, 22, distCenter));
      const b = Math.round(Phaser.Math.Linear(79, 38, distCenter));
      g.fillStyle(Phaser.Display.Color.GetColor(r, gr, b), 1);
      g.fillRect(0, y, GAME_WIDTH, h);
    }

    // Distant warm glow across downstream horizon (softened via radial sprites)
    g.fillStyle(0xffd78c, 0.03);
    g.fillCircle(1185, 360, 175);

    // Top & bottom rocky bank silhouettes
    const b = this.bankGfx;
    b.clear();

    // Top bank
    b.fillStyle(PALETTE.bankDark, 1);
    b.beginPath();
    b.moveTo(0, 0);
    this.topRocks.forEach((p) => b.lineTo(p.x, p.h + 18));
    b.lineTo(GAME_WIDTH, 0);
    b.closePath();
    b.fillPath();

    b.fillStyle(PALETTE.bankMid, 0.92);
    b.beginPath();
    b.moveTo(0, 0);
    this.topRocks.forEach((p) => b.lineTo(p.x, p.h + 4));
    b.lineTo(GAME_WIDTH, 0);
    b.closePath();
    b.fillPath();

    // Shoreline foam edge (top)
    b.lineStyle(2, 0x70b8c9, 0.24);
    b.beginPath();
    this.topRocks.forEach((p, idx) => {
      if (idx === 0) b.moveTo(p.x, p.h + 20);
      else b.lineTo(p.x, p.h + 20);
    });
    b.strokePath();

    // Distant miniature shrine silhouette on top-right bank
    this._drawShrineSilhouette(b, 975, 42);

    // Bottom bank
    b.fillStyle(PALETTE.bankDark, 1);
    b.beginPath();
    b.moveTo(0, GAME_HEIGHT);
    this.bottomRocks.forEach((p) => b.lineTo(p.x, GAME_HEIGHT - p.h - 18));
    b.lineTo(GAME_WIDTH, GAME_HEIGHT);
    b.closePath();
    b.fillPath();

    b.fillStyle(PALETTE.bankMid, 0.92);
    b.beginPath();
    b.moveTo(0, GAME_HEIGHT);
    this.bottomRocks.forEach((p) => b.lineTo(p.x, GAME_HEIGHT - p.h - 4));
    b.lineTo(GAME_WIDTH, GAME_HEIGHT);
    b.closePath();
    b.fillPath();

    // Shoreline foam edge (bottom)
    b.lineStyle(2, 0x70b8c9, 0.24);
    b.beginPath();
    this.bottomRocks.forEach((p, idx) => {
      if (idx === 0) b.moveTo(p.x, GAME_HEIGHT - p.h - 20);
      else b.lineTo(p.x, GAME_HEIGHT - p.h - 20);
    });
    b.strokePath();

    // Stone steps on upstream-left where spirit lanterns enter
    b.fillStyle(0x1f3646, 0.88);
    for (let i = 0; i < 4; i += 1) {
      b.fillRoundedRect(-4, 248 + i * 56, 30 - (i % 2) * 5, 48, 6);
    }

    // Small wooden river dock post on bottom-left
    b.fillStyle(0x2d1b14, 0.95);
    b.fillRect(62, 616, 16, 56);
    b.fillRect(108, 622, 14, 52);
    b.fillStyle(0x3b2419, 0.95);
    b.fillRect(46, 636, 92, 14);
  }

  _drawShrineSilhouette(g, x, y) {
    // Curved temple eaves silhouette with warm glowing paper windows
    g.fillStyle(0x0c1b28, 0.96);
    g.fillRect(x - 38, y - 6, 76, 36);
    g.beginPath();
    g.moveTo(x - 56, y - 4);
    g.lineTo(x - 34, y - 24);
    g.lineTo(x + 34, y - 24);
    g.lineTo(x + 56, y - 4);
    g.closePath();
    g.fillPath();
    // Warm shoji windows
    g.fillStyle(0xffbd5c, 0.58);
    g.fillRect(x - 24, y + 6, 12, 14);
    g.fillRect(x - 6, y + 6, 12, 14);
    g.fillRect(x + 12, y + 6, 12, 14);
    // Tiny roof ridge gold ornament
    g.fillStyle(0xeeb95a, 0.6);
    g.fillRect(x - 18, y - 26, 36, 3);
  }

  update(dt, mistLevel = 12) {
    this.time += dt;

    // 1. Animated water surface, moon reflection, flow silk ribbons & petals
    const w = this.waterGfx;
    w.clear();

    // Shimmering moonlight ripples across right side of water
    for (let i = 0; i < 20; i += 1) {
      const ry = RIVER_TOP + 22 + i * 26;
      const sway = Math.sin(this.time * 1.4 + i * 0.9) * 14;
      const rw = 54 + Math.sin(this.time * 1.9 + i * 1.5) * 26;
      const alpha = 0.05 + 0.04 * Math.sin(this.time * 2.1 + i);
      w.fillStyle(0xdcf0ff, alpha);
      w.fillRoundedRect(1145 + sway - rw / 2, ry, rw, 3, 2);
    }

    // Flowing water current lines
    for (const line of this.flowLines) {
      line.x += line.speed * dt;
      if (line.x - line.len > GAME_WIDTH + 40) {
        line.x = -line.len - Math.random() * 80;
        line.y = RIVER_TOP + 18 + Math.random() * (RIVER_BOTTOM - RIVER_TOP - 36);
      }
      w.lineStyle(1.6, 0x8fd8e8, line.alpha);
      w.beginPath();
      const segs = 6;
      for (let s = 0; s <= segs; s += 1) {
        const px = line.x + (s / segs) * line.len;
        const py = line.y + Math.sin(this.time * 1.6 + line.phase + s * 0.7) * line.amp;
        if (s === 0) w.moveTo(px, py);
        else w.lineTo(px, py);
      }
      w.strokePath();
    }

    // Floating sakura petals on the river surface
    for (const p of this.petals) {
      p.x += p.vx * dt;
      p.y += (Math.sin(this.time * 1.3 + p.angle) * 8 + p.vy * 0.15) * dt;
      p.angle += p.rotSpeed * dt;
      if (p.x > GAME_WIDTH + 20) {
        p.x = -20;
        p.y = RIVER_TOP + 20 + Math.random() * (RIVER_BOTTOM - RIVER_TOP - 40);
      }
      w.fillStyle(0xffbfd0, p.alpha);
      w.fillEllipse(
        p.x,
        p.y,
        p.size * 2.1,
        p.size * (0.9 + Math.abs(Math.sin(p.angle)) * 0.6),
      );
    }

    // Warm flickering reflections from shore stone lanterns
    for (const sl of this.shoreLanterns) {
      const flick = 0.88 + 0.12 * Math.sin(this.time * 4.5 + sl.phase);
      const ry = sl.top ? RIVER_TOP + 20 : RIVER_BOTTOM - 20;
      w.fillStyle(0xffa838, 0.16 * flick);
      w.fillEllipse(sl.x, ry, 52 * flick, 14);
      w.fillStyle(0xffe08a, 0.14 * flick);
      w.fillEllipse(sl.x, ry + (sl.top ? 8 : -8), 28 * flick, 7);
    }

    // 2. Swaying willow branches & stone tōrō shore lanterns (foreground banks)
    const wg = this.willowGfx;
    wg.clear();

    // Shore tōrō lantern structures
    for (const sl of this.shoreLanterns) {
      const flick = 0.86 + 0.14 * Math.sin(this.time * 5.2 + sl.phase);
      wg.fillStyle(0xffb443, 0.17 * flick);
      wg.fillCircle(sl.x, sl.y, 26 * flick);

      wg.fillStyle(0x3a4d5c, 1);
      wg.fillRect(sl.x - 5, sl.y + 4, 10, 12);
      wg.fillRect(sl.x - 9, sl.y - 10, 18, 5);
      wg.beginPath();
      wg.moveTo(sl.x - 13, sl.y - 10);
      wg.lineTo(sl.x, sl.y - 19);
      wg.lineTo(sl.x + 13, sl.y - 10);
      wg.closePath();
      wg.fillPath();

      // Warm candle core
      wg.fillStyle(0xffdf8c, 0.95 * flick);
      wg.fillRect(sl.x - 4, sl.y - 5, 8, 9);
    }

    // Swaying willow fronds
    for (const wil of this.willows) {
      for (let i = 0; i < wil.strands; i += 1) {
        const offset = (i - wil.strands / 2) * 14;
        const sway = Math.sin(this.time * 1.15 + i * 0.6 + wil.x * 0.02) * 11;
        const dir = wil.top ? 1 : -1;
        const endX = wil.x + offset + sway;
        const endY = wil.y + dir * (wil.len + (i % 3) * 14);
        wg.lineStyle(2, 0x16383a, 0.62);
        wg.beginPath();
        wg.moveTo(wil.x + offset * 0.4, wil.y);
        wg.lineTo(wil.x + offset * 0.75 + sway * 0.5, wil.y + dir * (wil.len * 0.52));
        wg.lineTo(endX, endY);
        wg.strokePath();

        // Tiny delicate leaves along each willow strand
        for (let l = 1; l <= 4; l += 1) {
          const lt = l / 5;
          const lx = Phaser.Math.Linear(wil.x + offset * 0.4, endX, lt);
          const ly = Phaser.Math.Linear(wil.y, endY, lt);
          wg.fillStyle(0x285952, 0.55);
          wg.fillEllipse(lx + (l % 2 === 0 ? 4 : -4), ly, 6, 3);
        }
      }
    }

    // Ambient bank fireflies drifting softly
    for (const f of this.ambientFireflies) {
      const fx = f.x + Math.sin(this.time * f.speed + f.phase) * 12;
      const fy = f.y + Math.cos(this.time * f.speed * 0.8 + f.phase) * 7;
      const pulse = 0.25 + 0.75 * Math.pow(Math.sin(this.time * 2.3 + f.phase) * 0.5 + 0.5, 2);
      wg.fillStyle(0xfff0a3, 0.25 * pulse);
      wg.fillCircle(fx, fy, f.size * 3.4);
      wg.fillStyle(0xfff8cf, 0.9 * pulse);
      wg.fillCircle(fx, fy, f.size);
    }

    // 3. Dynamic Midnight Mist creeping from the upstream (left) bank (soft feathered glow sprites)
    const mg = this.mistGfx;
    mg.clear();
    const mistRatio = Phaser.Math.Clamp(mistLevel / 100, 0, 1);
    const mistEdgeX = 28 + mistRatio * 290;

    // Gentle soft veil across upstream edge
    const veilSteps = 10;
    for (let i = 0; i < veilSteps; i += 1) {
      const t = i / veilSteps;
      const wStrip = (mistEdgeX + 120) * (1 - t);
      mg.fillStyle(0x091a2a, (0.09 + mistRatio * 0.1) * (1 - t * 0.55));
      mg.fillRect(0, 0, wStrip, GAME_HEIGHT);
    }

    // Feathered ink-teal mist plumes drifting gently
    this.mistSprites.forEach((sp, idx) => {
      const puff = this.mistPuffs[idx % this.mistPuffs.length];
      const wave = Math.sin(this.time * puff.speed + puff.phase) * 20;
      const px = mistEdgeX - 58 + puff.offsetX + wave;
      sp.setPosition(px, puff.y);
      sp.setScale((2.1 + mistRatio * 1.15) * (0.85 + (idx % 3) * 0.18));
      sp.setAlpha(0.28 + mistRatio * 0.24);
    });
  }
}
