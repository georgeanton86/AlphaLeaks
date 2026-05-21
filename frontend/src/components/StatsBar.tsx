import React from 'react'
import type { DashboardData } from '../api/client'

interface StatsBarProps {
  data: DashboardData | null
  isLoading: boolean
}

function formatVolume(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`
  return `$${value.toFixed(0)}`
}

function avgEdgeScore(data: DashboardData | null): string {
  if (!data || data.edge_alerts.length === 0) return '—'
  const avg =
    data.edge_alerts.reduce((sum, a) => sum + a.edge_score, 0) /
    data.edge_alerts.length
  return (avg * 100).toFixed(0) + '%'
}

const Skeleton: React.FC = () => (
  <div className="h-6 w-20 rounded bg-bg-elevated animate-pulse" />
)

const StatItem: React.FC<{
  label: string
  value: string | number
  icon: React.ReactNode
  accent?: string
  isLoading: boolean
}> = ({ label, value, icon, accent = 'text-text-primary', isLoading }) => (
  <div className="flex items-center gap-3 px-6 py-4 flex-1 min-w-0">
    <div className="w-10 h-10 rounded-lg bg-bg-elevated border border-border flex items-center justify-center flex-shrink-0">
      {icon}
    </div>
    <div className="min-w-0">
      <p className="stat-label">{label}</p>
      {isLoading ? (
        <Skeleton />
      ) : (
        <p className={`text-xl font-bold mt-0.5 ${accent}`}>{value}</p>
      )}
    </div>
  </div>
)

const StatsBar: React.FC<StatsBarProps> = ({ data, isLoading }) => {
  const stats = [
    {
      label: 'Markets Tracked',
      value: data ? data.markets.length.toLocaleString() : '0',
      accent: 'text-accent-blue',
      icon: (
        <svg className="w-5 h-5 text-accent-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      ),
    },
    {
      label: '24h Volume',
      value: data ? formatVolume(data.total_volume) : '$0',
      accent: 'text-accent-green',
      icon: (
        <svg className="w-5 h-5 text-accent-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      label: 'Edge Alerts',
      value: data ? data.edge_alerts.length : '0',
      accent: 'text-accent-yellow',
      icon: (
        <svg className="w-5 h-5 text-accent-yellow" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      ),
    },
    {
      label: 'Avg Edge Score',
      value: avgEdgeScore(data),
      accent: 'text-accent-purple',
      icon: (
        <svg className="w-5 h-5 text-accent-purple" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
        </svg>
      ),
    },
    {
      label: 'News Signals',
      value: data ? data.signals.length : '0',
      accent: 'text-accent-red',
      icon: (
        <svg className="w-5 h-5 text-accent-red" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
        </svg>
      ),
    },
  ]

  return (
    <div className="border-b border-border bg-bg-card/50">
      <div className="max-w-screen-2xl mx-auto">
        <div className="flex items-stretch divide-x divide-border overflow-x-auto">
          {stats.map((stat) => (
            <StatItem
              key={stat.label}
              label={stat.label}
              value={stat.value}
              icon={stat.icon}
              accent={stat.accent}
              isLoading={isLoading}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default StatsBar
