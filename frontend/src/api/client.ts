import axios from 'axios'

export interface Market {
  id: string
  title: string
  platform: 'polymarket' | 'kalshi'
  yes_price: number
  no_price: number
  volume_24h: number
  end_date: string | null
  url: string
  category: string
  description: string
}

export interface NewsSignal {
  title: string
  url: string
  source: string
  published_at: string
  summary: string
  relevance_score: number
}

export interface EdgeAlert {
  market: Market
  edge_score: number
  direction: 'YES' | 'NO'
  reasoning: string
  signals: NewsSignal[]
  confidence: 'low' | 'medium' | 'high'
}

export interface DashboardData {
  markets: Market[]
  signals: NewsSignal[]
  edge_alerts: EdgeAlert[]
  last_updated: string
  total_volume: number
  demo_mode: boolean
}

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL ?? '') + '/api',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.status, error.message)
    return Promise.reject(error)
  }
)

export async function fetchDashboard(): Promise<DashboardData> {
  const response = await api.get<DashboardData>('/scan')
  return response.data
}

export async function fetchMarkets(): Promise<Market[]> {
  const response = await api.get<Market[]>('/markets')
  return response.data
}

export async function fetchSignals(): Promise<NewsSignal[]> {
  const response = await api.get<NewsSignal[]>('/signals')
  return response.data
}

export async function checkHealth(): Promise<{ status: string; demo_mode: boolean }> {
  const response = await api.get('/health')
  return response.data
}
