import React from 'react'
import type { Market } from '../api/client'

interface MarketCardProps {
  market: Market
}

function formatVolume(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`
  return `$${value.toFixed(0)}`
}

function formatEndDate(dateStr: string | null): string {
  if (!dateStr) return 'No expiry'
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return 'Unknown'

  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return 'Expired'
  if (diffDays === 0) return 'Expires today'
  if (diffDays === 1) return 'Expires tomorrow'
  if (diffDays < 7) return `in ${diffDays} days`
  if (diffDays < 30) return `in ${Math.floor(diffDays / 7)}w`
  if (diffDays < 365) {
    return `expires ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
  }
  return `expires ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

const PlatformBadge: React.FC<{ platform: string }> = ({ platform }) => {
  if (platform === 'polymarket') {
    return (
      <span className="badge bg-accent-blue/10 text-accent-blue border border-accent-blue/25 text-[10px]">
        Polymarket
      </span>
    )
  }
  return (
    <span className="badge bg-accent-purple/10 text-accent-purple border border-accent-purple/25 text-[10px]">
      Kalshi
    </span>
  )
}

const MarketCard: React.FC<MarketCardProps> = ({ market }) => {
  const isBullish = market.yes_price >= 0.5
  const pct = Math.round(market.yes_price * 100)

  const priceColorClass = isBullish
    ? 'text-accent-green'
    : 'text-accent-red'

  const barColorClass = isBullish
    ? 'bg-gradient-to-r from-accent-green to-emerald-400'
    : 'bg-gradient-to-r from-accent-red to-rose-400'

  const cardBorderClass = isBullish
    ? 'hover:border-accent-green/30'
    : 'hover:border-accent-red/30'

  return (
    <a
      href={market.url || '#'}
      target="_blank"
      rel="noopener noreferrer"
      className={`card-hover block p-4 group animate-fade-in cursor-pointer ${cardBorderClass}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary leading-snug line-clamp-2 group-hover:text-white transition-colors">
            {market.title}
          </p>
        </div>
        <div className="flex-shrink-0">
          <PlatformBadge platform={market.platform} />
        </div>
      </div>

      {/* Price Display */}
      <div className="flex items-end justify-between mb-3">
        <div>
          <p className="text-xs text-text-muted mb-1">YES Price</p>
          <div className={`text-3xl font-bold font-mono ${priceColorClass}`}>
            {pct}
            <span className="text-lg font-semibold opacity-70">%</span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-text-muted mb-1">NO Price</p>
          <div className="text-lg font-semibold font-mono text-text-secondary">
            {100 - pct}
            <span className="text-sm opacity-70">%</span>
          </div>
        </div>
      </div>

      {/* Probability Bar */}
      <div className="mb-3">
        <div className="w-full h-1.5 rounded-full bg-bg-elevated overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1 text-text-muted">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33" />
          </svg>
          <span className="font-medium text-text-secondary">{formatVolume(market.volume_24h)}</span>
          <span className="text-text-muted">24h vol</span>
        </div>

        <div className="flex items-center gap-1 text-text-muted">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{formatEndDate(market.end_date)}</span>
        </div>
      </div>
    </a>
  )
}

export default MarketCard
