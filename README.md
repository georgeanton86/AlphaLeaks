# AlphaLeaks — AI-Powered Prediction Market Intelligence

A full-stack dashboard that aggregates prediction market data from Polymarket and Kalshi, scrapes live news via RSS, and uses Claude AI to detect mispricings and trading edges.

## Stack

- **Backend**: Python 3.11+, FastAPI, httpx, feedparser, Anthropic SDK
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Axios

## Quick Start

### 1. Backend

```bash
cd backend
pip install -r requirements.txt

# Optional: set your Anthropic API key for live AI analysis
export ANTHROPIC_API_KEY=sk-ant-...

# Run the server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Demo Mode

Without an `ANTHROPIC_API_KEY`, the app runs in demo mode — it still fetches real market data and news, but generates mock edge alerts instead of calling Claude. A yellow banner in the UI indicates demo mode.

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | Health check |
| `GET /api/markets` | All active markets (Polymarket + Kalshi) |
| `GET /api/signals` | Latest news signals |
| `GET /api/scan` | Full scan: markets + signals + AI edge alerts (cached 5min) |
| `GET /api/analyze` | Edge alerts only |

## Architecture

```
AlphaLeaks/
├── backend/
│   ├── main.py              FastAPI app + cache
│   ├── models.py            Pydantic models
│   ├── scrapers/
│   │   ├── polymarket.py    Gamma API scraper
│   │   ├── kalshi.py        Kalshi API scraper
│   │   └── news.py          RSS feed aggregator
│   └── analysis/
│       └── analyzer.py      Claude edge detection
└── frontend/
    └── src/
        ├── App.tsx           Main layout + data fetching
        ├── api/client.ts     Axios API client + types
        └── components/       Header, StatsBar, MarketCard,
                              EdgeAlert, SignalFeed
```
