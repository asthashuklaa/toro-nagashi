import Phaser from 'phaser';
import { PHYSICS, PALETTE } from '../config/constants.js';

/**
 * Player-drawn Incense Current Ribbon.
 * Each ribbon consists of smoothed sample points with tangent direction vectors.
 * Nearby lanterns smoothly curve and accelerate along the ribbon's flow direction.
 */
export class IncenseTrail {
  constructor(x, y) {
    this.points = [{ x, y, tx: 1, ty: 0 }];
    this.age = 0;
    this.maxAge = PHYSICS.incenseLifeSec;
    this.closed = false;
    this.phase = Math.random() * Math.PI * 2;
  }

  addPoint(x, y) {
    const last = this.points[this.points.length - 1];
    const dx = x - last.x;
    const dy = y - last.y;
    const dist = Math.hypot(dx, dy);
    if (dist < PHYSICS.incenseMinSegment) return 0;

    const tx = dx / dist;
    const ty = dy / dist;

    // Smooth tangent on previous point
    if (this.points.length === 1) {
      last.tx = tx;
      last.ty = ty;
    } else {
      last.tx = last.tx * 0.45 + tx * 0.55;
      last.ty = last.ty * 0.45 + ty * 0.55;
      const len = Math.hypot(last.tx, last.ty) || 1;
      last.tx /= len;
      last.ty /= len;
    }

    this.points.push({ x, y, tx, ty });
    if (this.points.length > PHYSICS.incenseMaxPoints) {
      this.points.shift();
    }
    return dist;
  }

  finish() {
    this.closed = true;
  }

  get alpha() {
    if (this.age <= 0.15) return Phaser.Math.Clamp(this.age / 0.15, 0.2, 1);
    const fadeStart = this.maxAge * 0.42;
    if (this.age < fadeStart) return 1;
    return Phaser.Math.Clamp(1 - (this.age - fadeStart) / (this.maxAge - fadeStart), 0, 1);
  }

  get isExpired() {
    return this.age >= this.maxAge;
  }

  update(dt) {
    this.age += dt;
  }

  /**
   * Computes smoothed tangent wind force at world coordinate (x, y).
   */
  getForceAt(x, y) {
    if (this.points.length < 2) return null;
    const r = PHYSICS.incenseInfluenceRadius;
    const r2 = r * r;
    let bestDist2 = r2;
    let bestPoint = null;

    for (let i = 0; i < this.points.length; i += 1) {
      const p = this.points[i];
      const dx = x - p.x;
      const dy = y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist2) {
        bestDist2 = d2;
        bestPoint = p;
      }
    }

    if (!bestPoint) return null;
    const dist = Math.sqrt(bestDist2);
    const falloff = Math.pow(1 - dist / r, 1.35) * this.alpha;
    const mag = PHYSICS.incenseForce * falloff;

    // Tiny gentle centering tug so lanterns glide right along the glowing stream
    const pull = 28 * falloff;
    const pdx = bestPoint.x - x;
    const pdy = bestPoint.y - y;
    const pLen = Math.hypot(pdx, pdy) || 1;

    return {
      fx: bestPoint.tx * mag + (pdx / pLen) * pull,
      fy: bestPoint.ty * mag + (pdy / pLen) * pull,
      intensity: falloff,
    };
  }

  draw(gfx, time) {
    if (this.points.length < 2) return;
    const a = this.alpha;
    if (a <= 0.01) return;

    // Outer luminous celadon smoke aura
    gfx.lineStyle(18, PALETTE.incenseGlow, 0.09 * a);
    this._traceCurve(gfx);

    // Mid warm amber ribbon
    gfx.lineStyle(7.5, PALETTE.incenseGold, 0.25 * a);
    this._traceCurve(gfx);

    // Inner silk core
    gfx.lineStyle(2.6, PALETTE.incenseCore, 0.72 * a);
    this._traceCurve(gfx);

    // Flowing directional chevrons along the ribbon
    const step = 4;
    for (let i = 1; i < this.points.length - 1; i += step) {
      const p = this.points[i];
      const pulse = 0.55 + 0.45 * Math.sin(time * 6 - i * 0.9 + this.phase);
      const nx = -p.ty;
      const ny = p.tx;
      const tipX = p.x + p.tx * 7;
      const tipY = p.y + p.ty * 7;
      gfx.lineStyle(1.8, 0xfff8dc, 0.58 * a * pulse);
      gfx.beginPath();
      gfx.moveTo(p.x - p.tx * 4 + nx * 6, p.y - p.ty * 4 + ny * 6);
      gfx.lineTo(tipX, tipY);
      gfx.lineTo(p.x - p.tx * 4 - nx * 6, p.y - p.ty * 4 - ny * 6);
      gfx.strokePath();
    }
  }

  _traceCurve(gfx) {
    const pts = this.points;
    if (pts.length < 2) return;
    if (pts.length === 2) {
      gfx.beginPath();
      gfx.moveTo(pts[0].x, pts[0].y);
      gfx.lineTo(pts[1].x, pts[1].y);
      gfx.strokePath();
      return;
    }

    // Quadratic Bezier midpoint smoothing for fluid, calligraphic brush arcs
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midX = (p0.x + p1.x) * 0.5;
      const midY = (p0.y + p1.y) * 0.5;
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(i === 1 ? pts[0].x : (pts[i - 1].x + p0.x) * 0.5, i === 1 ? pts[0].y : (pts[i - 1].y + p0.y) * 0.5),
        new Phaser.Math.Vector2(p0.x, p0.y),
        new Phaser.Math.Vector2(midX, midY),
      );
      const samples = curve.getPoints(5);
      for (let s = 1; s < samples.length; s += 1) {
        gfx.lineTo(samples[s].x, samples[s].y);
      }
    }
    const last = pts[pts.length - 1];
    gfx.lineTo(last.x, last.y);
    gfx.strokePath();
  }
}
