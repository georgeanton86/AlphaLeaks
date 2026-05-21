from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class Market(BaseModel):
    id: str
    title: str
    platform: str  # "polymarket" | "kalshi"
    yes_price: float = Field(ge=0, le=1)
    no_price: float = Field(ge=0, le=1)
    volume_24h: float = 0.0
    end_date: Optional[str] = None
    url: str = ""
    category: str = "general"
    description: str = ""


class NewsSignal(BaseModel):
    title: str
    url: str
    source: str
    published_at: str
    summary: str
    relevance_score: float = Field(ge=0, le=1, default=0.5)


class EdgeAlert(BaseModel):
    market: Market
    edge_score: float = Field(ge=0, le=1)
    direction: str  # "YES" | "NO"
    reasoning: str
    signals: list[NewsSignal] = []
    confidence: str  # "low" | "medium" | "high"


class DashboardData(BaseModel):
    markets: list[Market]
    signals: list[NewsSignal]
    edge_alerts: list[EdgeAlert]
    last_updated: str
    total_volume: float
    demo_mode: bool = False
