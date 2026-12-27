# System Architecture & Technical Design

## High-Level Overview

*Tōrō Nagashi: River of Lanterns* uses a decoupled, browser-first game architecture that runs **100% client-side with zero blocking network calls**, optionally paired with a **FastAPI + SQLite Shrine Ledger** microservice when deployed via Docker/Render.

```text
┌────────────────────────────────────────────────────────────────┐
│                        Browser Client                          │
│                                                                │
│  ┌───────────────────────┐      ┌───────────────────────────┐  │
│  │    Phaser 3 Canvas    │◄────►│   DOM OverlayUI Layer     │  │
│  │  • BootScene          │      │  • Title & Night Select   │  │
│  │  • MenuScene (Live)   │      │  • HUD Gauges & Pause     │  │
│  │  • GameScene (Loop)   │      │  • Guide & Shrine Ledger  │  │
│  └───────────┬───────────┘      └─────────────┬─────────────┘  │
│              │                                │                │
│  ┌───────────▼───────────┐      ┌─────────────▼─────────────┐  │
│  │ Procedural AudioEngine│      │       ShrineService       │  │
│  │  (Web Audio API)      │      │  REST API + localStorage  │  │
│  └───────────────────────┘      └─────────────┬─────────────┘  │
└───────────────────────────────────────────────┼────────────────┘
                                                │ HTTP/JSON (optional)
                                  ┌─────────────▼─────────────┐
                                  │   FastAPI + SQLite API    │
                                  │  • GET  /api/health       │
                                  │  • GET/POST /leaderboard  │
                                  │  • GET/POST /wishes       │
                                  │  • Serves built dist/     │
                                  └───────────────────────────┘
```

## Core Physics: Incense Ribbon Vector Field

Each player brushstroke creates an `IncenseTrail` composed of smoothed sample points $p_i = (x_i, y_i, t_{x,i}, t_{y,i})$, where $\mathbf{t}_i$ is the exponentially smoothed unit tangent vector along the player's drag direction.

On every simulation step (`dt` clamped to `0.05s` for tab-switch safety), each lantern queries active trails within `incenseInfluenceRadius = 96 px`:

- Distance falloff: $w = \left(1 - \frac{d}{R}\right)^{1.35} \cdot \alpha_{\text{trail}}$
- Force applied:
  $$\mathbf{F} = F_{\max} \cdot w \cdot \mathbf{t}_{\text{nearest}} + F_{\text{center}} \cdot w \cdot \hat{\mathbf{u}}_{\text{to-curve}}$$

This dual term (tangent flow + gentle centering pull) makes lanterns curve organically along the painted ribbon without snapping rigidly or orbiting uncontrollably.

## Procedural Art & Audio

- **Zero External Media Failures**: Every texture (`glow_soft`, `spark_dot`), river gradient, swaying willow frond, stone shore lantern, vermilion *torii* gate, whirlpool spiral, and *washi* paper lantern is procedurally generated on Canvas/WebGL inside Phaser 3.
- **Web Audio Synthesis (`src/audio/AudioEngine.js`)**:
  - Flowing river bed: band-pass filtered brown/pink noise loop.
  - Incense brushstroke: Japanese *Yo* pentatonic scale (`D–E–G–A–B`) dual-oscillator koto plucks.
  - Torii passage & Harmonic chords: FM-modulated bronze bell synthesis (*bonshō* harmonic ratio `2.756`).
  - Automatic `localStorage` mute persistence and safe unlock on first pointer interaction.

## Backend API Contract (`backend/main.py`)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health probe for Render / Docker readiness checks |
| `GET` | `/api/leaderboard?limit=12` | Returns highest-scoring runs sorted by score & harmonics |
| `POST` | `/api/leaderboard` | Validates and persists a completed night run via Pydantic |
| `GET` | `/api/wishes?limit=15` | Returns recent ancestral paper lantern wishes |
| `POST` | `/api/wishes` | Validates and stores a short player wish (max 120 chars) |

If the API is unreachable (for example, on a static Vercel or GitHub Pages host), `ShrineService.js` gracefully times out after `2.6s` and persists seamlessly in `localStorage`, ensuring zero error dialogs for players.
