<div align="center">

# 🏮 Tōrō Nagashi — River of Lanterns

**A poetic Obon festival game built with Phaser 3, Vite, and FastAPI**

*Paint glowing incense currents across twilight waters to guide ancestral paper lanterns through misty torii gates before dawn.*

[![Play Live](https://img.shields.io/badge/▶_Play_Live-toro--nagashi--iota.vercel.app-c9382b.svg?style=for-the-badge)](https://toro-nagashi-iota.vercel.app)

[![MIT License](https://img.shields.io/badge/License-MIT-eeb95a.svg)](./LICENSE)
[![Phaser 3](https://img.shields.io/badge/Engine-Phaser%203.88-6ce8ca.svg)](https://phaser.io/)
[![Vite](https://img.shields.io/badge/Bundler-Vite%206-ff8da8.svg)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLite-5be3be.svg)](https://fastapi.tiangolo.com/)
[![Docker](https://img.shields.io/badge/Deploy-Docker%20%7C%20Render%20%7C%20Vercel%20%7C%20Pages-c9382b.svg)](./Dockerfile)

</div>

---

## Screenshots

| Title Sanctuary (Live Animated Canvas) | Night I · Dusk Crossing (Incense Currents) |
| :---: | :---: |
| ![Title Menu](./docs/screenshots/menu.png) | ![Night 1 Gameplay](./docs/screenshots/night1.png) |

| Night II · Whirlpool Bend (Dual Torii Gates & Spirit Bell) |
| :---: |
| ![Night 2 Whirlpools](./docs/screenshots/night2.png) |

---

## 1. Project Overview & Objectives

**Tōrō Nagashi — River of Lanterns** was created solo for **Round 2: Festival-Based Game Development Challenge** (Team Unstop Igniters Club, SRM University-AP).

Rather than building a conventional reflex or endless-runner clone with a festival skin, this project turns the **real cultural essence** of Japan's *Tōrō Nagashi* ceremony — **guidance, gentle flow, harmony, and remembrance** — into a tactile, original browser game.

**Core Objectives:**
- Deliver an **immediately playable, zero-loading-delay** web experience accessible via a single deployed link.
- Create an **original signature mechanic** (freehand **Incense Current Ribbon** vector fields) paired with **Harmonic Crest Resonance**.
- Achieve a cohesive **hand-crafted visual & acoustic atmosphere** using 100% procedural Phaser 3 graphics and Web Audio synthesis — zero broken external assets.
- Maintain a **production-clean repository** with modular code, full documentation, automated backend tests, Docker containerization, and multi-platform deployment configs.

---

## 2. Festival Theme & Concept

Every summer at the close of **Obon (お盆)**, communities across Japan release hundreds of delicate wooden-and-*washi* lanterns (*tōrō*) onto rivers and coastal bays. Each candle carries wishes, gratitude, and memories, symbolizing the gentle journey of ancestral spirits returning across the water.

Read the full cultural essay in [`docs/FESTIVAL_LORE.md`](./docs/FESTIVAL_LORE.md).

---

## 3. Original Gameplay Mechanics & Features

### Signature Mechanics
1. **Freehand Incense Current Painting (*Senkō Flow*)**
   - You **never grab or click lanterns directly**. Instead, click-and-drag (or swipe on touchscreens) anywhere on the river to paint luminous **incense ribbons** with animated directional chevrons.
   - Smooth quadratic-bezier ribbons apply a localized **tangent vector wind field** that gracefully bends and accelerates nearby lanterns along your brushstroke.
   - Quick taps on open water emit soothing **water ripple pulses** for fine nudges.

2. **Harmonic Torii Gate Resonance**
   - Each lantern bears one of three ancestral crest colors **and** distinct kanji emblems (accessible for colorblind players):
     - **桜 Sakura (Bloom)** · Rose-Gold
     - **波 Wave (Tide)** · Celadon-Jade
     - **灯 Flame (Light)** · Saffron-Amber
   - Guiding a lantern through a **vermilion Torii gate** whose glowing plaque matches its crest triggers a **Harmonic Resonance Chord**: a golden shockwave, combo multiplier (`×2`, `×3`, …), restored flame, refilled incense, and pushed-back mist.

3. **Memory Pairing Links**
   - Gently steering **two lanterns of the same crest** close together weaves a shimmering **golden memory thread** between them, restoring their flames and granting `+150` bonus points.

4. **Encroaching Midnight Mist & Interactive River Ecosystem**
   - **Midnight Mist** creeps slowly from the upstream bank, creating calm-yet-tense pacing until the **Dawn Bell** rings.
   - **Whirlpools** (Night II+) tug lanterns tangentially into swirling eddies.
   - **Spirit Bells (*Suzukane*)** can be tapped, brushed, or touched by a lantern to ring a calming chime that **slows whirlpools for 4.8 seconds**, pushes back the mist, and restores **+36 Incense Ink**.
   - **River Rocks** deflect lanterns and chip their candle integrity (3 flames per lantern).
   - **Drifting Firefly Orbs** replenish Incense Ink and heal nearby lanterns.

5. **Four Progressive Experiences**
   - **Night I · Dusk Crossing** — Interactive tutorial ribbon, gentle rocks, single Torii gate.
   - **Night II · Whirlpool Bend** — Twin Torii gates, opposing whirlpools, central Spirit Bell.
   - **Night III · Twin Sanctuary** — Three Torii gates, cross-river winds, dense boulder corridor.
   - **Endless Obon · Dawn Eternal** — Escalating currents and infinite scoring for leaderboard runs.

6. **Ancestral Shrine Ledger (Leaderboard + Paper Lantern Wishes)**
   - After any Night, players can inscribe their score **and a short personal lantern wish** (echoing real *Tōrō Nagashi* traditions) into the **Shrine Ledger**, backed by **FastAPI + SQLite** when self-hosted/Docker-deployed on Render — with automatic, zero-error **`localStorage` fallback** when hosted statically on Vercel or GitHub Pages.

### Audio & Polish
- **Procedural Web Audio Synthesizer (`AudioEngine.js`)**:
  - Soft band-pass filtered **flowing river brook** ambience.
  - Japanese *Yo* pentatonic (`D–E–G–A–B`) **koto plucks** as you paint incense currents.
  - FM-synthesized **bronze temple bells (*bonshō*)**, shimmering harmonic chords, and **wooden *hyōshigi*** rock knocks.
- **Keyboard Shortcuts**: `P` / `Esc` Pause · `R` Restart Night · `M` Mute / Unmute.
- **Responsive Design**: Scales cleanly across desktop and mobile viewports with touch support.

---

## 4. Technology Stack & Tools

| Layer | Technology | Purpose |
|---|---|---|
| **Game Engine** | **Phaser 3.88** | 2D rendering, scenes, particle emitters, tweens, input & scale management |
| **Build Tool** | **Vite 6** | Fast ES-module bundling & local dev proxy |
| **UI & Styling** | **HTML5 / CSS3** | Translucent *washi*-and-ink HUD, accessible dialogs (`role="dialog"`), responsive layout |
| **Audio** | **Web Audio API** | 100% procedural river ambience, pentatonic koto, and bronze bell synthesis |
| **Backend API** | **FastAPI + Pydantic + SQLite** | Persistent Shrine Ledger (`/api/leaderboard`, `/api/wishes`, `/api/health`) |
| **Container & Deploy** | **Docker, Render, Vercel, GitHub Pages** | Multi-stage Dockerfile serving both API & built game; static host configs included |

---

## 5. System Architecture & Project Structure

For physics formulas, audio synthesis details, and the REST API contract, see [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

```text
toro-nagashi/
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD auto-deploy workflow
├── backend/
│   ├── main.py                    # FastAPI Shrine Ledger + SQLite + static SPA serving
│   ├── requirements.txt           # Python dependencies
│   └── tests/test_api.py          # Automated API endpoint unit tests
├── docs/
│   ├── ARCHITECTURE.md            # Physics math, audio synthesis & API documentation
│   ├── FESTIVAL_LORE.md           # Cultural history of Obon & Tōrō Nagashi
│   └── screenshots/               # Captured gameplay screenshots
├── public/
│   └── favicon.svg                # Custom SVG paper lantern icon
├── src/
│   ├── audio/
│   │   └── AudioEngine.js         # Procedural Web Audio synthesizer
│   ├── config/
│   │   ├── constants.js           # Palette, crests, physics tuning & Yo scale
│   │   └── nights.js              # Handcrafted level data (Nights I–III + Endless)
│   ├── entities/
│   │   ├── IncenseTrail.js        # Quadratic-bezier wind current ribbons
│   │   ├── Lantern.js             # Floating tōrō lanterns with reflection & flame pips
│   │   ├── RiverFeatures.js       # Torii gates, whirlpools, rocks, bells & fireflies
│   │   └── Scenery.js             # Moon, water ripples, banks, willows & soft mist
│   ├── scenes/
│   │   ├── BootScene.js           # Procedural soft glow & spark texture generation
│   │   ├── MenuScene.js           # Live animated river title screen
│   │   └── GameScene.js           # Core simulation loop, collisions & combos
│   ├── services/
│   │   └── ShrineService.js       # FastAPI client with graceful localStorage fallback
│   ├── ui/
│   │   └── OverlayUI.js           # DOM overlays: HUD, guide, pause, ledger & end modal
│   ├── styles/
│   │   └── main.css               # Ukiyo-e inspired responsive styling
│   └── main.js                    # Phaser.Game bootstrap
├── Dockerfile                     # Multi-stage Vite build + FastAPI runtime
├── render.yaml                    # One-click Render Docker Blueprint
├── vercel.json                    # Zero-config Vercel static deployment
├── vite.config.js
├── package.json
├── LICENSE                        # MIT License
└── README.md
```

---

## 6. Installation, Setup & Execution

### Option A — Quick Play Locally (Frontend Only)
```bash
git clone https://github.com/asthashuklaa/toro-nagashi.git
cd toro-nagashi
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. (The Shrine Ledger automatically runs in local browser storage mode if the backend is not started.)

### Option B — Full Stack Locally (Game + FastAPI Shrine Ledger)
```bash
# Terminal 1 — FastAPI Backend
python -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000

# Terminal 2 — Vite Frontend (proxies /api -> localhost:8000)
npm install
npm run dev
```

### Option C — Production Build & Docker (Single Container)
```bash
docker build -t toro-nagashi .
docker run -p 8000:10000 toro-nagashi
```
Open `http://localhost:8000`. Both the Phaser game and live `/api/leaderboard` & `/api/wishes` endpoints are served from one container.

### Running Backend Tests
```bash
pip install -r backend/requirements.txt httpx
python -m unittest backend/tests/test_api.py
```

---

## 7. Deployment

This repository includes ready-to-use configs for three free hosts:

- **Render (Recommended Full-Stack via Docker):** Connect your GitHub repo on [Render](https://render.com) → **New Blueprint** → `render.yaml` automatically builds the `Dockerfile`, runs FastAPI + SQLite, and health-checks `/api/health`.
- **Vercel (Instant Global Static CDN):** Import the repo on [Vercel](https://vercel.com) → `vercel.json` builds `dist/` automatically with zero cold start. *(Optional: set `VITE_API_URL` to your Render URL to share the live leaderboard across both hosts.)*
- **GitHub Pages:** In your GitHub repo → **Settings → Pages → Source: GitHub Actions**. `.github/workflows/deploy.yml` auto-deploys every push to `main`.

> **Live Demo Link:** **[https://toro-nagashi-iota.vercel.app](https://toro-nagashi-iota.vercel.app)** *(deployed on Vercel — play directly in your browser with zero login or install!)*

### Live Deployment Links

| Service | URL |
|---|---|
| Primary Game (Vercel) | [Play Now](https://toro-nagashi-iota.vercel.app) |
| Backup Game (GitHub Pages) | [Play Now](https://asthashuklaa.github.io/toro-nagashi/) |
| Backend (Render) | [API Health](https://toro-nagashi-river-of-lanterns.onrender.com/api/health) |

### Backend Reliability

- All three automated backend tests passed.
- Vercel is connected to the live FastAPI backend.
- Local storage fallback keeps the game playable when the API is unavailable.

### Hosting Limitations

- Render's free instance may require 50 seconds or more to wake up after inactivity.
- SQLite data may reset after a backend restart or redeployment because free Render storage is ephemeral.
- Core gameplay remains available independently of backend availability.

---

## 8. Credits & References

- **Game Engine:** [Phaser 3](https://phaser.io/) (MIT License)
- **Build Tool:** [Vite](https://vitejs.dev/) (MIT License)
- **Backend Framework:** [FastAPI](https://fastapi.tiangolo.com/) & [Uvicorn](https://www.uvicorn.org/)
- **Typography:** [Cinzel](https://fonts.google.com/specimen/Cinzel), [Shippori Mincho](https://fonts.google.com/specimen/Shippori+Mincho), and [Inter](https://fonts.google.com/specimen/Inter) via Google Fonts
- **Visuals & Audio:** 100% original procedural Canvas/WebGL artwork and Web Audio API sound synthesis — no external sprites, textures, or audio files used.
- **Cultural Reference:** Historical traditions of Japanese *Obon* and *Tōrō Nagashi* (*floating lantern ceremonies*).
- **License:** Released under the [MIT License](./LICENSE).
