import React from 'react'

interface HeaderProps {
  lastUpdated: string | null
  isLive: boolean
  isLoading: boolean
  onRefresh: () => void
  demoMode: boolean
}

function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)

  if (diffSec < 60) return `${diffSec}s ago`
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return date.toLocaleDateString()
}

const RefreshIcon: React.FC<{ spinning: boolean }> = ({ spinning }) => (
  <svg
    className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
)

const Header: React.FC<HeaderProps> = ({
  lastUpdated,
  isLive,
  isLoading,
  onRefresh,
  demoMode,
}) => {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg-primary/90 backdrop-blur-md">
      {demoMode && (
        <div className="bg-accent-yellow/10 border-b border-accent-yellow/20 px-6 py-2 text-center">
          <span className="text-accent-yellow text-xs font-semibold uppercase tracking-widest">
            ⚡ Demo Mode — Set ANTHROPIC_API_KEY to enable live AI analysis
          </span>
        </div>
      )}

      <div className="max-w-screen-2xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-accent-green/20 to-accent-blue/20 border border-accent-green/30 flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 text-accent-green"
                  fill="currentColor"
                >
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                </svg>
              </div>
              {isLive && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-accent-green rounded-full">
                  <span className="absolute inset-0 rounded-full bg-accent-green animate-ping opacity-75" />
                </span>
              )}
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight leading-none">
                <span className="text-text-primary">Alpha</span>
                <span className="text-gradient-green">Leaks</span>
              </h1>
              <p className="text-xs text-text-muted mt-0.5 tracking-wide">
                AI-Powered Market Intelligence
              </p>
            </div>
          </div>

          {/* Center — nav links (decorative) */}
          <nav className="hidden md:flex items-center gap-1">
            {['Markets', 'Signals', 'Alerts', 'Analysis'].map((item) => (
              <button
                key={item}
                className="px-3 py-1.5 text-sm text-text-secondary hover:text-text-primary rounded-lg hover:bg-white/5 transition-colors"
              >
                {item}
              </button>
            ))}
          </nav>

          {/* Right — status + refresh */}
          <div className="flex items-center gap-4">
            {lastUpdated && (
              <div className="hidden sm:flex items-center gap-2 text-xs text-text-muted">
                <span className="text-text-secondary">Updated</span>
                <span className="font-mono text-accent-blue">{formatRelativeTime(lastUpdated)}</span>
              </div>
            )}

            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border hover:border-accent-green/40 hover:text-accent-green text-text-secondary transition-all duration-200 text-sm disabled:opacity-50"
            >
              <RefreshIcon spinning={isLoading} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Live indicator */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-accent-green/5 border border-accent-green/20">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLive ? 'bg-accent-green animate-pulse' : 'bg-text-muted'
                }`}
              />
              <span className="text-xs font-semibold text-accent-green">
                {isLive ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
