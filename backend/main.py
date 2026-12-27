"""
Tōrō Nagashi: River of Lanterns — FastAPI Shrine Ledger Service.

Provides persistent high scores and ancestral lantern wishes backed by SQLite,
and serves the compiled Phaser 3 + Vite static bundle when deployed in Docker.
"""

from __future__ import annotations

import os
import sqlite3
from contextlib import asynccontextmanager, closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.environ.get("SHRINE_DB_PATH", str(BASE_DIR / "backend" / "shrine.db")))
DIST_DIR = BASE_DIR / "dist"

CrestType = Literal["sakura", "jade", "amber"]


class ScoreEntryIn(BaseModel):
    name: str = Field(default="Wanderer", min_length=1, max_length=20)
    night: int = Field(default=1, ge=1, le=4)
    score: int = Field(ge=0, le=1_000_000)
    resonance: int = Field(default=0, ge=0, le=10_000)
    wish: str = Field(default="", max_length=120)
    crest: CrestType = "amber"


class WishEntryIn(BaseModel):
    name: str = Field(default="Wanderer", min_length=1, max_length=20)
    message: str = Field(min_length=1, max_length=120)
    crest: CrestType = "amber"


def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with closing(_connect()) as conn, conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS leaderboard (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                night INTEGER NOT NULL,
                score INTEGER NOT NULL,
                resonance INTEGER NOT NULL DEFAULT 0,
                wish TEXT NOT NULL DEFAULT '',
                crest TEXT NOT NULL DEFAULT 'amber',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS wishes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                message TEXT NOT NULL,
                crest TEXT NOT NULL DEFAULT 'amber',
                created_at TEXT NOT NULL
            )
            """
        )

        # Gentle initial shrine records so the ledger feels welcoming on first launch
        count_scores = conn.execute("SELECT COUNT(*) FROM leaderboard").fetchone()[0]
        if count_scores == 0:
            now = datetime.now(timezone.utc).isoformat()
            conn.executemany(
                """
                INSERT INTO leaderboard (name, night, score, resonance, wish, crest, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    ("Aoi K.", 3, 4850, 11, "Peace for the quiet waters.", "sakura", now),
                    ("Haruki", 2, 3120, 7, "May every distant light find home.", "amber", now),
                    ("Mei", 1, 1940, 5, "Good fortune for all travelers.", "jade", now),
                ],
            )

        count_wishes = conn.execute("SELECT COUNT(*) FROM wishes").fetchone()[0]
        if count_wishes == 0:
            now = datetime.now(timezone.utc).isoformat()
            conn.executemany(
                """
                INSERT INTO wishes (name, message, crest, created_at)
                VALUES (?, ?, ?, ?)
                """,
                [
                    ("Aoi K.", "May our memories drift warmly under the summer moon.", "sakura", now),
                    ("Kenji", "Sending gratitude to everyone who lit the way before us.", "amber", now),
                    ("Yuki", "Calm rivers and bright mornings ahead.", "jade", now),
                ],
            )
        conn.commit()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Tōrō Nagashi Shrine Ledger API",
    version="1.0.0",
    description="Persistent high score leaderboard & ancestral lantern wish board.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "service": "toro-nagashi-shrine-ledger",
        "version": "1.0.0",
    }


@app.get("/api/leaderboard")
def get_leaderboard(limit: int = 12) -> dict:
    safe_limit = max(1, min(limit, 50))
    init_db()
    with closing(_connect()) as conn, conn:
        rows = conn.execute(
            """
            SELECT id, name, night, score, resonance, wish, crest, created_at
            FROM leaderboard
            ORDER BY score DESC, resonance DESC, created_at ASC
            LIMIT ?
            """,
            (safe_limit,),
        ).fetchall()
    return {"entries": [dict(r) for r in rows]}


@app.post("/api/leaderboard", status_code=201)
def create_leaderboard_entry(payload: ScoreEntryIn) -> dict:
    clean_name = payload.name.strip() or "Wanderer"
    clean_wish = payload.wish.strip()
    created_at = datetime.now(timezone.utc).isoformat()
    init_db()

    with closing(_connect()) as conn, conn:
        cur = conn.execute(
            """
            INSERT INTO leaderboard (name, night, score, resonance, wish, crest, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                clean_name,
                payload.night,
                payload.score,
                payload.resonance,
                clean_wish,
                payload.crest,
                created_at,
            ),
        )
        conn.commit()
        entry_id = cur.lastrowid

    return {
        "id": entry_id,
        "name": clean_name,
        "night": payload.night,
        "score": payload.score,
        "resonance": payload.resonance,
        "wish": clean_wish,
        "crest": payload.crest,
        "created_at": created_at,
    }


@app.get("/api/wishes")
def get_wishes(limit: int = 15) -> dict:
    safe_limit = max(1, min(limit, 50))
    init_db()
    with closing(_connect()) as conn, conn:
        rows = conn.execute(
            """
            SELECT id, name, message, crest, created_at
            FROM wishes
            ORDER BY id DESC
            LIMIT ?
            """,
            (safe_limit,),
        ).fetchall()
    return {"wishes": [dict(r) for r in rows]}


@app.post("/api/wishes", status_code=201)
def create_wish(payload: WishEntryIn) -> dict:
    clean_name = payload.name.strip() or "Wanderer"
    clean_message = payload.message.strip()
    if not clean_message:
        raise HTTPException(status_code=400, detail="Wish message cannot be empty.")

    created_at = datetime.now(timezone.utc).isoformat()
    init_db()

    with closing(_connect()) as conn, conn:
        cur = conn.execute(
            """
            INSERT INTO wishes (name, message, crest, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (clean_name, clean_message, payload.crest, created_at),
        )
        conn.commit()
        wish_id = cur.lastrowid

    return {
        "id": wish_id,
        "name": clean_name,
        "message": clean_message,
        "crest": payload.crest,
        "created_at": created_at,
    }


# Serve built Phaser 3 + Vite app from the same container when dist/ exists
if DIST_DIR.exists():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (DIST_DIR / full_path).resolve()
        if candidate.is_file() and str(candidate).startswith(str(DIST_DIR.resolve())):
            return FileResponse(str(candidate))
        return FileResponse(str(DIST_DIR / "index.html"))
