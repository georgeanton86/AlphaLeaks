import httpx
import logging
from typing import Optional
from backend.models import Market

logger = logging.getLogger(__name__)

KALSHI_API = "https://api.elections.kalshi.com/trade-api/v2/markets"


def _cents_to_prob(cents) -> float:
    """Convert cent price (0-100) to probability (0-1), clamp."""
    try:
        val = float(cents) / 100.0
        return max(0.0, min(1.0, val))
    except (TypeError, ValueError):
        return 0.5


def _parse_market(raw: dict) -> Optional[Market]:
    """Convert raw Kalshi API response to Market model."""
    try:
        ticker = raw.get("ticker", "")
        title = raw.get("title", raw.get("question", "Unknown Market"))

        yes_bid = raw.get("yes_bid", 50) or 50
        yes_ask = raw.get("yes_ask", 50) or 50
        no_bid = raw.get("no_bid", 50) or 50
        no_ask = raw.get("no_ask", 50) or 50

        yes_price = _cents_to_prob((yes_bid + yes_ask) / 2)
        no_price = _cents_to_prob((no_bid + no_ask) / 2)

        volume = float(raw.get("volume", 0) or 0)
        # Kalshi volume is in contracts; multiply by ~$0.50 avg price for dollar estimate
        volume_24h = volume * 0.5

        close_time = raw.get("close_time", None)
        if close_time:
            end_date = str(close_time)
        else:
            end_date = None

        url = f"https://kalshi.com/markets/{ticker}" if ticker else ""

        category = str(raw.get("category", "general")).lower()
        series_ticker = raw.get("series_ticker", "")
        subtitle = raw.get("subtitle", "")
        description = subtitle[:300] if subtitle else ""

        return Market(
            id=f"kalshi_{ticker}",
            title=title,
            platform="kalshi",
            yes_price=yes_price,
            no_price=no_price,
            volume_24h=volume_24h,
            end_date=end_date,
            url=url,
            category=category,
            description=description,
        )
    except Exception as e:
        logger.warning(f"Failed to parse Kalshi market: {e}")
        return None


async def fetch_markets() -> list[Market]:
    """Fetch open markets from Kalshi public API."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                KALSHI_API,
                params={"limit": 50, "status": "open"},
                headers={"Accept": "application/json"},
            )
            response.raise_for_status()
            data = response.json()

        markets = []
        raw_list = data.get("markets", [])
        for raw in raw_list:
            market = _parse_market(raw)
            if market:
                markets.append(market)

        logger.info(f"Fetched {len(markets)} markets from Kalshi")
        return markets

    except httpx.TimeoutException:
        logger.warning("Kalshi API timed out")
        return []
    except httpx.HTTPStatusError as e:
        logger.warning(f"Kalshi API HTTP error: {e.response.status_code}")
        return []
    except Exception as e:
        logger.warning(f"Kalshi fetch failed: {e}")
        return []
