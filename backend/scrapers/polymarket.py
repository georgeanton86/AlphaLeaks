import httpx
import logging
from typing import Optional
from backend.models import Market

logger = logging.getLogger(__name__)

POLYMARKET_API = "https://gamma-api.polymarket.com/markets"


def _parse_price(price_str) -> float:
    """Parse price from string or float, clamp to 0-1."""
    try:
        val = float(price_str)
        return max(0.0, min(1.0, val))
    except (TypeError, ValueError):
        return 0.5


def _parse_market(raw: dict) -> Optional[Market]:
    """Convert raw Polymarket API response to Market model."""
    try:
        market_id = str(raw.get("id", ""))
        title = raw.get("question", raw.get("title", "Unknown Market"))

        # outcomePrices is a list of stringified floats e.g. ["0.65", "0.35"]
        outcome_prices = raw.get("outcomePrices", [])
        if isinstance(outcome_prices, list) and len(outcome_prices) >= 2:
            yes_price = _parse_price(outcome_prices[0])
            no_price = _parse_price(outcome_prices[1])
        elif isinstance(outcome_prices, str):
            # Sometimes returned as JSON string
            import json
            try:
                prices = json.loads(outcome_prices)
                yes_price = _parse_price(prices[0]) if len(prices) > 0 else 0.5
                no_price = _parse_price(prices[1]) if len(prices) > 1 else 1 - yes_price
            except Exception:
                yes_price, no_price = 0.5, 0.5
        else:
            yes_price, no_price = 0.5, 0.5

        volume_24h = float(raw.get("volume24hr", raw.get("volume", 0)) or 0)

        end_date = raw.get("endDate", raw.get("end_date_iso", None))
        if end_date:
            # Normalize to ISO string
            end_date = str(end_date)

        slug = raw.get("slug", market_id)
        url = f"https://polymarket.com/event/{slug}" if slug else ""

        tags = raw.get("tags", [])
        category = "general"
        if tags:
            if isinstance(tags[0], dict):
                category = tags[0].get("label", "general").lower()
            elif isinstance(tags[0], str):
                category = tags[0].lower()

        description = str(raw.get("description", ""))[:300]

        return Market(
            id=f"poly_{market_id}",
            title=title,
            platform="polymarket",
            yes_price=yes_price,
            no_price=no_price,
            volume_24h=volume_24h,
            end_date=end_date,
            url=url,
            category=category,
            description=description,
        )
    except Exception as e:
        logger.warning(f"Failed to parse Polymarket market: {e}")
        return None


async def fetch_markets() -> list[Market]:
    """Fetch active markets from Polymarket Gamma API."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                POLYMARKET_API,
                params={
                    "active": "true",
                    "closed": "false",
                    "limit": 50,
                },
            )
            response.raise_for_status()
            data = response.json()

        markets = []
        raw_list = data if isinstance(data, list) else data.get("markets", [])
        for raw in raw_list:
            market = _parse_market(raw)
            if market:
                markets.append(market)

        logger.info(f"Fetched {len(markets)} markets from Polymarket")
        return markets

    except httpx.TimeoutException:
        logger.warning("Polymarket API timed out")
        return []
    except httpx.HTTPStatusError as e:
        logger.warning(f"Polymarket API HTTP error: {e.response.status_code}")
        return []
    except Exception as e:
        logger.warning(f"Polymarket fetch failed: {e}")
        return []
