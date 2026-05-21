import React from 'react'
import type { NewsSignal } from '../api/client'

interface SignalFeedProps {
  signals: NewsSignal[]
  isLoading: boolean
}

function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString)
  if (isNaN(date.getTime())) return 'recently'
  const now = new Date()
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffSec < 60) return `${diffSec}s ago`
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function relevanceBadge(score: number): { label: string; cls: string } {
  if (score >= 0.7) return { label: 'HIGH', cls: 'badge-green' }
  if (score >= 0.4) return { label: 'MED', cls: 'badge-yellow' }
  return { label: 'LOW', cls: 'badge-gray' }
}

function sourceColor(source: string): string {
  const map: Record<string, string> = {
    'Reuters': 'text-amber-400',
    'BBC News': 'text-red-400',
    'AP News': 'text-blue-400',
    'Politico': 'text-purple-400',
  }
  return map[source] ?? 'text-accent-blue'
}

const SignalSkeleton: React.FC = () => (
  <div className="p-3 animate-pulse">
    <div className="flex items-center gap-2 mb-2">
      <div className="h-3 w-14 rounded bg-bg-elevated" />
      <div className="h-3 w-10 rounded bg-bg-elevated" />
    </div>
    <div className="h-4 w-full rounded bg-bg-elevated mb-1" />
    <div className="h-4 w-3/4 rounded bg-bg-elevated" />
  </div>
)

const SignalFeed: React.FC<SignalFeedProps> = ({ signals, isLoading }) => {
  return (
    <div className="card flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-4 rounded-full bg-accent-red" />
          <h2 className="section-title">News Signals</h2>
        </div>
        <span className="badge-gray text-[10px]">
          {isLoading ? '...' : `${signals.length} items`}
        </span>
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto divide-y divide-border/50">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => <SignalSkeleton key={i} />)
        ) : signals.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-text-muted">
            <svg className="w-8 h-8 mb-2 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
            </svg>
            <p className="text-sm">No signals available</p>
          </div>
        ) : (
          signals.map((signal, idx) => {
            const badge = relevanceBadge(signal.relevance_score)
            const truncatedTitle =
              signal.title.length > 80
                ? signal.title.slice(0, 77) + '…'
                : signal.title

            return (
              <a
                key={idx}
                href={signal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block px-4 py-3 hover:bg-bg-elevated transition-colors group animate-fade-in"
              >
                {/* Source + time row */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${sourceColor(signal.source)}`}
                    >
                      {signal.source}
                    </span>
                    <span className="text-text-muted text-[10px]">·</span>
                    <span className="text-[10px] text-text-muted font-mono">
                      {formatRelativeTime(signal.published_at)}
                    </span>
                  </div>
                  <span className={`${badge.cls} flex-shrink-0 text-[9px]`}>{badge.label}</span>
                </div>

                {/* Headline */}
                <p className="text-sm text-text-secondary group-hover:text-text-primary transition-colors leading-snug">
                  {truncatedTitle}
                </p>

                {/* Summary snippet */}
                {signal.summary && (
                  <p className="text-xs text-text-muted mt-1 leading-relaxed line-clamp-1">
                    {signal.summary}
                  </p>
                )}
              </a>
            )
          })
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-bg-primary/50 flex-shrink-0">
        <span className="text-[10px] text-text-muted">
          Reuters · BBC News · AP News · Politico
        </span>
        <span className="flex items-center gap-1 text-[10px] text-accent-green">
          <span className="w-1 h-1 rounded-full bg-accent-green animate-pulse" />
          Live feed
        </span>
      </div>
    </div>
  )
}

export default SignalFeed
