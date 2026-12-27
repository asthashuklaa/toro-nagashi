import Phaser from 'phaser';
import './styles/main.css';
import { GAME_WIDTH, GAME_HEIGHT, PALETTE } from './config/constants.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { ShrineService } from './services/ShrineService.js';
import { OverlayUI } from './ui/OverlayUI.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';

const audio = new AudioEngine();
const shrineService = new ShrineService();
const uiRoot = document.getElementById('ui-layer');
const overlayUI = new OverlayUI(uiRoot, shrineService);

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: PALETTE.deepNight,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: true,
    powerPreference: 'high-performance',
  },
  scene: [BootScene, MenuScene, GameScene],
};

const game = new Phaser.Game(config);
game.registry.set('audio', audio);
game.registry.set('shrineService', shrineService);
game.registry.set('overlayUI', overlayUI);

// Prevent accidental scrolling on touch screens during gameplay
window.addEventListener('touchmove', (e) => {
  if (e.target.closest('#game-container')) e.preventDefault();
}, { passive: false });
