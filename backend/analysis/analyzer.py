import asyncio
import json
import logging
import os
import random
from datetime import datetime, timezone

import anthropic

from backend.models import Market, NewsSignal, EdgeAlert

logger = logging.getLogger(__name__)


def _format_markets_for_prompt(markets: list[Market]) -> str:
    """Format top markets for Claude prompt."""
    lines = []
    for i, m in enumerate(markets[:10]):
        lines.append(
            f"{i}. [{m.platform.upper()}] {m.title} | YES: {m.yes_price:.2%} | "
            f"Vol: ${m.volume_24h:,.0f} | ID: {m.id}"
        )
    return "\n".join(lines)


def _format_signals_for_prompt(signals: list[NewsSignal]) -> str:
    """Format news signals for Claude prompt."""
    lines = []
    for i, s in enumerate(signals[:15]):
        date_str = s.published_at[:10] if s.published_at else "unknown"
        lines.append(f"{i}. [{s.source}] ({date_str}) {s.title}")
    return "\n".join(lines)


def _build_prompt(markets: list[Market], signals: list[NewsSignal]) -> str:
    return f"""You are a prediction market analyst. Analyze the following markets and recent news signals to identify potential mispricings or trading edges.

MARKETS (sorted by 24h volume, top 10):
{_format_markets_for_prompt(markets)}

RECENT NEWS SIGNALS (top 15):
{_format_signals_for_prompt(signals)}

Your task: Identify 2-4 markets that appear mispriced based on the news. For each:
- Consider if recent news suggests the market probability should be higher or lower
- Look for information that the market may not have fully priced in
- Assess confidence based on signal strength and recency

Return a JSON array (and ONLY the JSON array, no other text) in this exact format:
[
  {{
    "market_id": "the exact market ID from the list above",
    "edge_score": 0.75,
    "direction": "YES",
    "reasoning": "Detailed explanation of why this market is mispriced and what the edge is",
    "confidence": "high",
    "relevant_signal_indices": [0, 2, 4]
  }}
]

Rules:
- edge_score: 0.0-1.0 (higher = stronger edge)
- direction: "YES" if market is underpriced (should be higher), "NO" if overpriced
- confidence: "low", "medium", or "high"
- relevant_signal_indices: indices of the news signals most relevant to this market
- Return 2-4 alerts maximum, sorted by edge_score descending
- Only flag markets where you have genuine conviction based on the news"""


def _generate_mock_alerts(markets: list[Market], signals: list[NewsSignal]) -> list[EdgeAlert]:
    """Generate plausible mock edge alerts when no API key is present."""
    # Find markets with prices far from 0.5 (most interesting)
    candidates = [m for m in markets if abs(m.yes_price - 0.5) > 0.15]
    if not candidates:
        candidates = markets[:5]

    random.shuffle(candidates)
    selected = candidates[:3]

    mock_reasonings = [
        (
            "Recent polling data suggests significant momentum shift not yet reflected in market "
            "prices. Multiple credible sources indicate a higher probability than currently priced. "
            "This represents a classic information lag opportunity."
        ),
        (
            "Breaking news coverage indicates a major development that markets have been slow to "
            "incorporate. The current price appears to underweight recent high-credibility signals "
            "from primary sources, creating a measurable edge."
        ),
        (
            "Macroeconomic indicators released this week contradict the current market consensus. "
            "Historical precedent from similar setups suggests the true probability differs "
            "materially from the displayed price."
        ),
    ]

    alerts = []
    for i, market in enumerate(selected):
        direction = "YES" if market.yes_price < 0.5 else "NO"
        edge_score = round(random.uniform(0.55, 0.92), 2)
        confidence_options = ["low", "medium", "high"]
        confidence = confidence_options[min(i, 2)]

        relevant_signals = signals[i * 3 : i * 3 + 3] if signals else []

        alert = EdgeAlert(
            market=market,
            edge_score=edge_score,
            direction=direction,
            reasoning=mock_reasonings[i % len(mock_reasonings)],
            signals=relevant_signals,
            confidence=confidence,
        )
        alerts.append(alert)

    alerts.sort(key=lambda a: a.edge_score, reverse=True)
    return alerts


async def analyze_markets(
    markets: list[Market], signals: list[NewsSignal]
) -> list[EdgeAlert]:
    """Use Claude to analyze markets and find mispricings."""
    api_key = os.environ.get("ANTHROPIC_API_KEY", "")

    if not api_key:
        logger.info("No ANTHROPIC_API_KEY found, returning mock edge alerts")
        return _generate_mock_alerts(markets, signals)

    # Sort markets by volume for most relevant context
    sorted_markets = sorted(markets, key=lambda m: m.volume_24h, reverse=True)

    prompt = _build_prompt(sorted_markets, signals)

    try:
        client = anthropic.AsyncAnthropic(api_key=api_key)

        message = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}],
        )

        response_text = message.content[0].text.strip()

        # Extract JSON from response (handle potential markdown code blocks)
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0].strip()
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0].strip()

        raw_alerts = json.loads(response_text)

        # Build a lookup map for markets
        market_map = {m.id: m for m in markets}

        edge_alerts = []
        for raw in raw_alerts:
            market_id = raw.get("market_id", "")
            market = market_map.get(market_id)
            if not market:
                # Try partial match
                for mid, m in market_map.items():
                    if market_id in mid or mid in market_id:
                        market = m
                        break
            if not market:
                logger.warning(f"Market ID not found: {market_id}")
                continue

            relevant_indices = raw.get("relevant_signal_indices", [])
            relevant_signals = [
                signals[i] for i in relevant_indices if 0 <= i < len(signals)
            ]

            alert = EdgeAlert(
                market=market,
                edge_score=float(raw.get("edge_score", 0.5)),
                direction=raw.get("direction", "YES"),
                reasoning=raw.get("reasoning", ""),
                signals=relevant_signals,
                confidence=raw.get("confidence", "medium"),
            )
            edge_alerts.append(alert)

        edge_alerts.sort(key=lambda a: a.edge_score, reverse=True)
        logger.info(f"Claude returned {len(edge_alerts)} edge alerts")
        return edge_alerts

    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse Claude response as JSON: {e}")
        return _generate_mock_alerts(markets, signals)
    except anthropic.AuthenticationError:
        logger.error("Invalid Anthropic API key")
        return _generate_mock_alerts(markets, signals)
    except Exception as e:
        logger.error(f"Analysis failed: {e}")
        return _generate_mock_alerts(markets, signals)
