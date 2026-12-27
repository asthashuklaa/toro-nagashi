import Phaser from 'phaser';

/**
 * Generates crisp procedural textures (radial soft glows, particles, brush sparks)
 * so the game renders with zero external image requests and instant load time.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this._createSoftGlow('glow_soft', 128);
    this._createSpark('spark_dot', 24);
    this.scene.start('MenuScene');
  }

  _createSoftGlow(key, size) {
    const canvas = this.textures.createCanvas(key, size, size);
    const ctx = canvas.getContext();
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.68)');
    grad.addColorStop(0.62, 'rgba(255,255,255,0.2)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvas.refresh();
  }

  _createSpark(key, size) {
    const canvas = this.textures.createCanvas(key, size, size);
    const ctx = canvas.getContext();
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255,252,230,1)');
    grad.addColorStop(0.45, 'rgba(255,214,122,0.8)');
    grad.addColorStop(1, 'rgba(255,180,70,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvas.refresh();
  }
}
