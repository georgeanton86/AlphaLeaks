import React, { useState } from 'react'
import type { EdgeAlert as EdgeAlertType } from '../api/client'

interface EdgeAlertProps {
  alert: EdgeAlertType
  rank: number
}

function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString)
  const now = new Date()
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffSec < 60) return `${diffSec}s ago`
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return date.toLocaleDateString()
}

const ConfidenceBadge: React.FC<{ confidence: string }> = ({ confidence }) => {
  const config = {
    high: { cls: 'badge-green', label: 'HIGH CONFIDENCE', dot: 'bg-accent-green' },
    medium: { cls: 'badge-yellow', label: 'MED CONFIDENCE', dot: 'bg-accent-yellow' },
    low: { cls: 'badge-gray', label: 'LOW CONFIDENCE', dot: 'bg-text-muted' },
  }[confidence] ?? { cls: 'badge-gray', label: confidence.toUpperCase(), dot: 'bg-text-muted' }

  return (
    <span className={`${config.cls} flex items-center gap-1`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  )
}

const EdgeAlertCard: React.FC<EdgeAlertProps> = ({ alert, rank }) => {
  const [expanded, setExpanded] = useState(rank === 0)

  const isYes = alert.direction === 'YES'
  const edgePct = Math.round(alert.edge_score * 100)

  const directionColorClass = isYes ? 'text-accent-green' : 'text-accent-red'
  const directionBgClass = isYes
    ? 'bg-accent-green/10 border-accent-green/30 text-accent-green'
    : 'bg-accent-red/10 border-accent-red/30 text-accent-red'
  const cardGlowClass = isYes
    ? 'hover:border-accent-green/40 hover:shadow-lg hover:shadow-accent-green/5'
    : 'hover:border-accent-red/40 hover:shadow-lg hover:shadow-accent-red/5'
  const gradientBg = isYes
    ? 'bg-gradient-to-br from-accent-green/5 via-transparent to-transparent'
    : 'bg-gradient-to-br from-accent-red/5 via-transparent to-transparent'

  return (
    <div
      className={`card border transition-all duration-200 overflow-hidden ${cardGlowClass} animate-slide-in`}
    >
      {/* Gradient overlay */}
      <div className={`absolute inset-0 pointer-events-none ${gradientBg}`} />

      <div className="relative p-5">
        {/* Header Row */}
        <div className="flex items-start gap-4 mb-4">
          {/* Edge Score */}
          <div className="flex-shrink-0 text-center">
            <div
              className={`text-4xl font-bold font-mono leading-none ${directionColorClass} edge-score-glow`}
            >
              {edgePct}
            </div>
            <div className="text-xs text-text-muted mt-1 font-medium">EDGE</div>
          </div>

          {/* Market Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span
                className={`badge border text-xs font-bold tracking-wider ${directionBgClass}`}
              >
                {alert.direction}
              </span>
              <ConfidenceBadge confidence={alert.confidence} />
              <span className="badge-gray text-[10px]">
                {alert.market.platform === 'polymarket' ? 'Polymarket' : 'Kalshi'}
              </span>
            </div>

            <a
              href={alert.market.url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-text-primary hover:text-white transition-colors line-clamp-2 leading-snug"
            >
              {alert.market.title}
            </a>

            <div className="flex items-center gap-3 mt-2">
              <span className="text-xs text-text-muted">
                Current:{' '}
                <span className={`font-bold font-mono ${directionColorClass}`}>
                  {Math.round(alert.market.yes_price * 100)}%
                </span>{' '}
                YES
              </span>
              <span className="text-text-muted">·</span>
              <span className="text-xs text-text-muted">
                {alert.signals.length} signal{alert.signals.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {/* Expand toggle */}
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex-shrink-0 w-7 h-7 rounded-lg border border-border hover:border-border-light flex items-center justify-center text-text-muted hover:text-text-primary transition-all"
          >
            <svg
              className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* AI Reasoning */}
        {expanded && (
          <div className="animate-fade-in">
            <div className="bg-bg-elevated rounded-lg p-4 mb-3 border border-border">
              <div className="flex items-center gap-2 mb-2">
                <svg
                  className="w-3.5 h-3.5 text-accent-purple"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                  />
                </svg>
                <span className="text-xs font-semibold text-accent-purple uppercase tracking-wider">
                  AI Analysis
                </span>
              </div>
              <p className="text-sm text-text-secondary leading-relaxed">{alert.reasoning}</p>
            </div>

            {/* Related Signals */}
            {alert.signals.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
                  Related News Signals
                </p>
                <div className="space-y-2">
                  {alert.signals.map((signal, idx) => (
                    <a
                      key={idx}
                      href={signal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-2 p-2.5 rounded-lg bg-bg-elevated border border-border hover:border-border-light transition-colors group"
                    >
                      <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-accent-blue mt-1.5" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-text-primary group-hover:text-white transition-colors leading-snug">
                          {signal.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-accent-blue font-medium">{signal.source}</span>
                          <span className="text-[10px] text-text-muted">
                            {formatRelativeTime(signal.published_at)}
                          </span>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default EdgeAlertCard
