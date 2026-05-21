import asyncio
import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

from backend.scrapers.polymarket import fetch_markets as fetch_polymarket
from backend.scrapers.kalshi import fetch_markets as fetch_kalshi
from backend.scrapers.news import fetch_signals
from backend.analysis.analyzer import analyze_markets
from backend.models import Market, NewsSignal, EdgeAlert, DashboardData

# ── In-memory cache ────────────────────────────────────────────────────────────
_cache_lock = asyncio.Lock()
_cache_data: DashboardData | None = None
_cache_timestamp: float = 0.0
CACHE_TTL_SECONDS = 300  # 5 minutes


async def _get_all_markets() -> list[Market]:
    """Fetch from both platforms concurrently, deduplicate by title."""
    poly_markets, kalshi_markets = await asyncio.gather(
        fetch_polymarket(),
        fetch_kalshi(),
        return_exceptions=True,
    )

    combined: list[Market] = []
    if isinstance(poly_markets, list):
        combined.extend(poly_markets)
    if isinstance(kalshi_markets, list):
        combined.extend(kalshi_markets)

    # Deduplicate by id (already platform-prefixed)
    seen_ids: set[str] = set()
    unique: list[Market] = []
    for m in combined:
        if m.id not in seen_ids:
            seen_ids.add(m.id)
            unique.append(m)

    # Sort by volume descending
    unique.sort(key=lambda m: m.volume_24h, reverse=True)
    return unique


async def _run_full_scan() -> DashboardData:
    """Run a full data scan: fetch markets, signals, and run analysis."""
    markets, signals = await asyncio.gather(
        _get_all_markets(),
        fetch_signals(),
    )

    edge_alerts = await analyze_markets(markets, signals)

    demo_mode = not bool(os.environ.get("ANTHROPIC_API_KEY", ""))
    total_volume = sum(m.volume_24h for m in markets)

    return DashboardData(
        markets=markets,
        signals=signals,
        edge_alerts=edge_alerts,
        last_updated=datetime.now(timezone.utc).isoformat(),
        total_volume=total_volume,
        demo_mode=demo_mode,
    )


async def _get_cached_scan() -> DashboardData:
    """Return cached scan result or refresh if stale."""
    global _cache_data, _cache_timestamp
    import time

    async with _cache_lock:
        now = time.monotonic()
        if _cache_data is None or (now - _cache_timestamp) > CACHE_TTL_SECONDS:
            logger.info("Cache miss — running full scan")
            _cache_data = await _run_full_scan()
            _cache_timestamp = now
        else:
            logger.info(
                f"Cache hit — {int(CACHE_TTL_SECONDS - (now - _cache_timestamp))}s remaining"
            )
    return _cache_data


# ── App ────────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("AlphaLeaks backend starting up")
    yield
    logger.info("AlphaLeaks backend shutting down")


app = FastAPI(
    title="AlphaLeaks API",
    description="AI-powered prediction market intelligence",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "demo_mode": not bool(os.environ.get("ANTHROPIC_API_KEY", "")),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/markets", response_model=list[Market])
async def get_markets():
    """Fetch all active markets from Polymarket and Kalshi."""
    markets = await _get_all_markets()
    return markets


@app.get("/api/signals", response_model=list[NewsSignal])
async def get_signals():
    """Fetch latest news signals from RSS feeds."""
    signals = await fetch_signals()
    return signals


@app.get("/api/scan", response_model=DashboardData)
async def get_scan():
    """Full dashboard scan: markets + signals + AI edge detection. Cached 5 min."""
    data = await _get_cached_scan()
    return data


@app.get("/api/analyze", response_model=list[EdgeAlert])
async def get_analyze():
    """Run edge analysis and return EdgeAlert list. Uses cache."""
    data = await _get_cached_scan()
    return data.edge_alerts


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
