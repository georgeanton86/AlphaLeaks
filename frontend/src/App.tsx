import React, { useState, useEffect, useCallback } from 'react'
import { fetchDashboard } from './api/client'
import type { DashboardData } from './api/client'
import Header from './components/Header'
import StatsBar from './components/StatsBar'
import MarketCard from './components/MarketCard'
import EdgeAlertCard from './components/EdgeAlert'
import SignalFeed from './components/SignalFeed'

const REFRESH_INTERVAL_MS = 5 * 60 * 1000 // 5 minutes

const LoadingOverlay: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
    <div className="relative">
      <div className="spinner" />
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 text-accent-green"
          fill="currentColor"
        >
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      </div>
    </div>
    <div className="text-center">
      <p className="text-text-primary font-semibold">Scanning Markets</p>
      <p className="text-text-muted text-sm mt-1">Fetching data and running AI analysis…</p>
    </div>
  </div>
)

const ErrorBanner: React.FC<{ message: string; onRetry: () => void }> = ({
  message,
  onRetry,
}) => (
  <div className="max-w-screen-2xl mx-auto px-6 py-4">
    <div className="bg-accent-red/10 border border-accent-red/30 rounded-xl p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <svg
          className="w-5 h-5 text-accent-red flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
          />
        </svg>
        <div>
          <p className="text-sm font-semibold text-accent-red">Connection Error</p>
          <p className="text-xs text-text-muted mt-0.5">{message}</p>
        </div>
      </div>
      <button
        onClick={onRetry}
        className="px-3 py-1.5 text-sm rounded-lg border border-accent-red/40 text-accent-red hover:bg-accent-red/10 transition-colors"
      >
        Retry
      </button>
    </div>
  </div>
)

const EmptyState: React.FC<{ title: string; description: string }> = ({
  title,
  description,
}) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <div className="w-12 h-12 rounded-xl bg-bg-elevated border border-border flex items-center justify-center mb-4">
      <svg
        className="w-6 h-6 text-text-muted"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.5}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
        />
      </svg>
    </div>
    <p className="text-text-primary font-semibold">{title}</p>
    <p className="text-text-muted text-sm mt-1">{description}</p>
  </div>
)

const App: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isLive, setIsLive] = useState(false)

  const loadData = useCallback(async (showFullLoader = false) => {
    if (showFullLoader) setIsLoading(true)
    setError(null)

    try {
      const result = await fetchDashboard()
      setData(result)
      setIsLive(true)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to connect to backend. Make sure the server is running on port 8000.'
      setError(message)
      setIsLive(false)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadData(true)
  }, [loadData])

  // Auto-refresh
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isLoading) loadData(false)
    }, REFRESH_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [loadData, isLoading])

  const handleRefresh = useCallback(() => {
    loadData(false)
  }, [loadData])

  return (
    <div className="min-h-screen bg-bg-primary noise-bg">
      <Header
        lastUpdated={data?.last_updated ?? null}
        isLive={isLive}
        isLoading={isLoading}
        onRefresh={handleRefresh}
        demoMode={data?.demo_mode ?? false}
      />

      <StatsBar data={data} isLoading={isLoading} />

      {error && <ErrorBanner message={error} onRetry={() => loadData(true)} />}

      {isLoading && !data ? (
        <LoadingOverlay />
      ) : (
        <main className="max-w-screen-2xl mx-auto px-6 py-6">
          {/* ── Three-column layout ─────────────────────────────────────── */}
          <div className="flex gap-6 h-[calc(100vh-220px)] min-h-[600px]">
            {/* Left: Signal Feed (1/3) */}
            <aside className="w-1/3 min-w-0 flex-shrink-0">
              <SignalFeed
                signals={data?.signals ?? []}
                isLoading={isLoading && !data}
              />
            </aside>

            {/* Right: Alerts + Markets (2/3) */}
            <section className="flex-1 min-w-0 overflow-y-auto space-y-6">
              {/* Edge Alerts */}
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-1.5 h-4 rounded-full bg-accent-yellow" />
                  <h2 className="section-title">Edge Alerts</h2>
                  {data && data.edge_alerts.length > 0 && (
                    <span className="badge-yellow">{data.edge_alerts.length} found</span>
                  )}
                </div>

                {data && data.edge_alerts.length > 0 ? (
                  <div className="space-y-3">
                    {data.edge_alerts.map((alert, idx) => (
                      <EdgeAlertCard key={`${alert.market.id}-${idx}`} alert={alert} rank={idx} />
                    ))}
                  </div>
                ) : (
                  !isLoading && (
                    <EmptyState
                      title="No Edge Alerts"
                      description="Run a scan to detect potential market mispricings."
                    />
                  )
                )}
              </div>

              {/* Markets Grid */}
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-1.5 h-4 rounded-full bg-accent-blue" />
                  <h2 className="section-title">Active Markets</h2>
                  {data && (
                    <span className="badge-blue">{data.markets.length} tracked</span>
                  )}
                </div>

                {data && data.markets.length > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
                    {data.markets.map((market) => (
                      <MarketCard key={market.id} market={market} />
                    ))}
                  </div>
                ) : (
                  !isLoading && (
                    <EmptyState
                      title="No Markets Loaded"
                      description="Could not fetch market data. Check API connectivity."
                    />
                  )
                )}
              </div>
            </section>
          </div>
        </main>
      )}

      {/* Footer */}
      <footer className="border-t border-border mt-12 py-6">
        <div className="max-w-screen-2xl mx-auto px-6 flex items-center justify-between text-xs text-text-muted">
          <span>
            AlphaLeaks · AI-Powered Market Intelligence · Data from Polymarket & Kalshi
          </span>
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse" />
            Powered by Claude
          </span>
        </div>
      </footer>
    </div>
  )
}

export default App
