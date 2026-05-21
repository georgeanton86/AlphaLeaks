import asyncio
import httpx
import feedparser
import logging
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from backend.models import NewsSignal

logger = logging.getLogger(__name__)

RSS_FEEDS = [
    ("Reuters", "https://feeds.reuters.com/reuters/topNews"),
    ("BBC News", "http://feeds.bbci.co.uk/news/world/rss.xml"),
    ("AP News", "https://rsshub.app/apnews/topics/apf-topnews"),
    ("Politico", "https://rss.politico.com/politics-news.rss"),
]


def _parse_date(entry) -> str:
    """Try to parse published date from feed entry, return ISO string."""
    for attr in ("published", "updated", "created"):
        date_str = getattr(entry, attr, None)
        if date_str:
            try:
                dt = parsedate_to_datetime(date_str)
                return dt.isoformat()
            except Exception:
                pass
            try:
                # feedparser also provides _parsed variants
                parsed = getattr(entry, f"{attr}_parsed", None)
                if parsed:
                    dt = datetime(*parsed[:6], tzinfo=timezone.utc)
                    return dt.isoformat()
            except Exception:
                pass
    return datetime.now(timezone.utc).isoformat()


def _get_summary(entry) -> str:
    """Extract and truncate summary from feed entry."""
    summary = getattr(entry, "summary", "") or getattr(entry, "description", "") or ""
    # Strip basic HTML tags if present
    import re
    summary = re.sub(r"<[^>]+>", "", summary)
    summary = summary.strip()
    return summary[:200]


async def _fetch_feed(source: str, url: str) -> list[NewsSignal]:
    """Fetch a single RSS feed and parse into NewsSignal objects."""
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(
                url,
                headers={"User-Agent": "AlphaLeaks/1.0 RSS Reader"},
                follow_redirects=True,
            )
            response.raise_for_status()
            xml_content = response.text

        feed = feedparser.parse(xml_content)
        signals = []

        for entry in feed.entries[:15]:  # max 15 per feed
            title = getattr(entry, "title", "").strip()
            link = getattr(entry, "link", "").strip()
            if not title or not link:
                continue

            signal = NewsSignal(
                title=title,
                url=link,
                source=source,
                published_at=_parse_date(entry),
                summary=_get_summary(entry),
                relevance_score=0.5,
            )
            signals.append(signal)

        logger.info(f"Fetched {len(signals)} signals from {source}")
        return signals

    except httpx.TimeoutException:
        logger.warning(f"RSS feed timed out: {source}")
        return []
    except httpx.HTTPStatusError as e:
        logger.warning(f"RSS feed HTTP error {e.response.status_code}: {source}")
        return []
    except Exception as e:
        logger.warning(f"RSS feed fetch failed for {source}: {e}")
        return []


async def fetch_signals() -> list[NewsSignal]:
    """Fetch news signals from all RSS feeds concurrently."""
    tasks = [_fetch_feed(source, url) for source, url in RSS_FEEDS]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    all_signals: list[NewsSignal] = []
    seen_titles: set[str] = set()

    for result in results:
        if isinstance(result, list):
            for signal in result:
                # Deduplicate by normalized title
                normalized = signal.title.lower().strip()
                if normalized not in seen_titles:
                    seen_titles.add(normalized)
                    all_signals.append(signal)

    # Sort by published_at descending
    def sort_key(s: NewsSignal) -> str:
        try:
            return s.published_at
        except Exception:
            return ""

    all_signals.sort(key=sort_key, reverse=True)

    logger.info(f"Total deduplicated signals: {len(all_signals)}")
    return all_signals[:30]
