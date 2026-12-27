const STORAGE_KEY_SCORES = 'toro_nagashi_scores_v1';
const STORAGE_KEY_WISHES = 'toro_nagashi_wishes_v1';

const SEED_SCORES = [
  { name: 'Aoi K.', night: 3, score: 4850, resonance: 11, wish: 'Peace for the quiet waters.', created_at: '2026-12-27T04:15:00Z' },
  { name: 'Haruki', night: 2, score: 3120, resonance: 7, wish: 'May every distant light find home.', created_at: '2026-12-27T05:40:00Z' },
  { name: 'Mei', night: 1, score: 1940, resonance: 5, wish: 'Good fortune for all travelers.', created_at: '2026-12-27T06:20:00Z' },
];

const SEED_WISHES = [
  { name: 'Aoi K.', message: 'May our memories drift warmly under the summer moon.', crest: 'sakura', created_at: '2026-12-27T04:15:00Z' },
  { name: 'Kenji', message: 'Sending gratitude to everyone who lit the way before us.', crest: 'amber', created_at: '2026-12-27T05:10:00Z' },
  { name: 'Yuki', message: 'Calm rivers and bright mornings ahead.', crest: 'jade', created_at: '2026-12-27T06:05:00Z' },
];

function getLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, 50)));
  } catch {
    // ignore quota issues
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 2600) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
}

/**
 * Talks to the optional FastAPI Shrine Ledger backend when deployed with Render/Docker
 * or run locally, and seamlessly falls back to localStorage when hosted as a static site
 * (e.g., Vercel or GitHub Pages) so gameplay and wish submission never break.
 */
export class ShrineService {
  constructor() {
    this.apiBase = import.meta.env.VITE_API_URL || '';
    this.online = false;
  }

  async getLeaderboard() {
    try {
      const res = await fetchWithTimeout(`${this.apiBase}/api/leaderboard`);
      if (res.ok) {
        this.online = true;
        const data = await res.json();
        return { source: 'live', items: data.entries || [] };
      }
    } catch {
      this.online = false;
    }

    const local = getLocal(STORAGE_KEY_SCORES, SEED_SCORES);
    return {
      source: 'local',
      items: [...local].sort((a, b) => b.score - a.score).slice(0, 12),
    };
  }

  async getWishes() {
    try {
      const res = await fetchWithTimeout(`${this.apiBase}/api/wishes`);
      if (res.ok) {
        this.online = true;
        const data = await res.json();
        return { source: 'live', items: data.wishes || [] };
      }
    } catch {
      this.online = false;
    }

    const local = getLocal(STORAGE_KEY_WISHES, SEED_WISHES);
    return { source: 'local', items: local.slice(0, 12) };
  }

  async submitScore({ name, night, score, resonance, wish, crest = 'amber' }) {
    const cleanName = (name || 'Wanderer').trim().slice(0, 20) || 'Wanderer';
    const cleanWish = (wish || '').trim().slice(0, 120);
    const payload = {
      name: cleanName,
      night: Number(night) || 1,
      score: Math.max(0, Math.round(Number(score) || 0)),
      resonance: Math.max(0, Math.round(Number(resonance) || 0)),
      wish: cleanWish,
      crest,
    };

    // Always persist locally for instant feedback
    const localScores = getLocal(STORAGE_KEY_SCORES, SEED_SCORES);
    localScores.push({ ...payload, created_at: new Date().toISOString() });
    localScores.sort((a, b) => b.score - a.score);
    saveLocal(STORAGE_KEY_SCORES, localScores);

    if (cleanWish) {
      const localWishes = getLocal(STORAGE_KEY_WISHES, SEED_WISHES);
      localWishes.unshift({
        name: cleanName,
        message: cleanWish,
        crest,
        created_at: new Date().toISOString(),
      });
      saveLocal(STORAGE_KEY_WISHES, localWishes);
    }

    try {
      const res = await fetchWithTimeout(`${this.apiBase}/api/leaderboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        this.online = true;
        if (cleanWish) {
          await fetchWithTimeout(`${this.apiBase}/api/wishes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: cleanName,
              message: cleanWish,
              crest,
            }),
          }).catch(() => {});
        }
        return { ok: true, source: 'live' };
      }
    } catch {
      this.online = false;
    }

    return { ok: true, source: 'local' };
  }
}
