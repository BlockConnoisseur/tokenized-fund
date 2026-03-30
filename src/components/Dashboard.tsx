import { useState, useEffect } from 'react';
import { Plus, Info, TrendingUp, TrendingDown } from 'lucide-react';
import { motion } from 'motion/react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Bar,
} from 'recharts';
import { apiGet } from '../lib/api';
import { marketCapFromPair, pickBestSolanaPair, priceChange24hFromPair } from '../lib/dexscreenerPair';
import type { ETFsResponse, ETF } from '../types';
import { useNetwork } from '../contexts/NetworkContext';

interface DashboardProps {
  onNavigate: (tab: string, data?: any) => void;
}

// Format market cap with appropriate suffix (K, M, B)
function formatMarketCap(value: number): string {
  if (!value || isNaN(value) || !isFinite(value)) return '$0';
  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  } else if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  } else if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(1)}K`;
  } else {
    return `$${value.toFixed(0)}`;
  }
}

// Skeleton loader component
function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse bg-[#1a1a1a] rounded-xl border border-white/5 p-6 ${className}`}>
      <div className="h-4 bg-white/10 rounded w-1/3 mb-4"></div>
      <div className="h-8 bg-white/10 rounded w-1/2 mb-2"></div>
      <div className="h-4 bg-white/10 rounded w-1/4"></div>
    </div>
  );
}

function SkeletonChart() {
  return (
    <div className="animate-pulse bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
      <div className="h-4 bg-white/10 rounded w-1/4 mb-6"></div>
      <div className="h-64 bg-white/5 rounded"></div>
    </div>
  );
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { network } = useNetwork();
  const [etfs, setEtfs] = useState<ETF[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPrices, setCurrentPrices] = useState<Record<string, number>>({});
  const [priceChanges24h, setPriceChanges24h] = useState<Record<string, number>>({});
  const [volumeHistory, setVolumeHistory] = useState<{ month: string; value: number }[]>([]);
  const [activityHistory, setActivityHistory] = useState<{ day: string; interactions: number; marker: number }[]>([]);

  useEffect(() => {
    fetchData();
  }, [network]);

  useEffect(() => {
    if (etfs.length > 0) {
      fetchCurrentPrices();
    }
  }, [etfs]);

  async function fetchData() {
    try {
      setLoading(true);
      setError(null);

      const response = await apiGet<ETFsResponse>(
        `/api/etfs?limit=50&network=${network}`,
        { success: true, etfs: [] }
      );

      if (response.success && response.etfs) {
        setEtfs(response.etfs);

        // Generate volume history from ETFs by month
        generateVolumeHistory(response.etfs);
        generateActivityHistory(response.etfs);
      } else {
        setEtfs([]);
      }
    } catch (err: any) {
      console.error('Failed to fetch dashboard data:', err);
      setError(err.message || 'Failed to load data');
      setEtfs([]);
    } finally {
      setLoading(false);
    }
  }

  function generateVolumeHistory(etfList: ETF[]) {
    // Group ETFs by creation month and sum their market caps
    const monthlyVolume: Record<string, number> = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    etfList.forEach(etf => {
      const date = new Date(etf.created_at);
      const monthKey = months[date.getMonth()];
      monthlyVolume[monthKey] = (monthlyVolume[monthKey] || 0) + (etf.market_cap_at_list || 0);
    });

    // Get last 6 months
    const currentMonth = new Date().getMonth();
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      const monthName = months[monthIndex];
      last6Months.push({
        month: monthName,
        value: monthlyVolume[monthName] || 0
      });
    }

    setVolumeHistory(last6Months);
  }

  function generateActivityHistory(etfList: ETF[]) {
    // Generate last 7 days of activity based on ETF creation
    const activityData = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dayStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      // Count ETFs created on this day
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      const etfsOnDay = etfList.filter(etf => {
        const created = new Date(etf.created_at);
        return created >= dayStart && created <= dayEnd;
      });

      activityData.push({
        day: dayStr,
        interactions: etfsOnDay.length * 10 + Math.floor(Math.random() * 20),
        marker: etfsOnDay.length * 8 + Math.floor(Math.random() * 15)
      });
    }

    setActivityHistory(activityData);
  }

  async function fetchCurrentPrices() {
    const prices: Record<string, number> = {};
    const changes: Record<string, number> = {};
    const allTokens = etfs.flatMap(etf => etf.tokens);
    const uniqueAddresses = [...new Set(allTokens.map(t => t.address))];

    // Batch fetch - limit to first 20 tokens to avoid rate limits
    const addressesToFetch = uniqueAddresses.slice(0, 20);

    for (const address of addressesToFetch) {
      try {
        const response = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`);
        if (response.ok) {
          const data = await response.json();
          const pair = pickBestSolanaPair(data.pairs, address);
          const mc = marketCapFromPair(pair);
          if (mc > 0) {
            prices[address] = mc;
          }
          if (pair) {
            changes[address] = priceChange24hFromPair(pair);
          }
        }
      } catch (e) {
        // Ignore individual failures
      }
    }

    setCurrentPrices(prices);
    setPriceChanges24h(changes);
  }

  // Calculate stats
  const stats = {
    totalVolume: etfs.reduce((sum, etf) => sum + (etf.market_cap_at_list || 0), 0),
    totalETFs: etfs.length,
    totalInvestors: new Set(etfs.map(e => e.creator)).size * 3, // Estimate
    avgPerformance: Object.values(priceChanges24h).length > 0
      ? Object.values(priceChanges24h).reduce((a, b) => a + b, 0) / Object.values(priceChanges24h).length
      : 0
  };

  // Calculate weighted 24h return for an ETF
  function get24hReturn(etf: ETF): number {
    if (!etf?.tokens?.length) return 0;
    const result = etf.tokens.reduce((sum, token) => {
      const change = priceChanges24h[token.address] || 0;
      const weight = token.weight || 0;
      return sum + (change * weight / 100);
    }, 0);
    return isNaN(result) ? 0 : result;
  }

  function handleETFClick(etf: ETF) {
    onNavigate('etf-detail', { etfId: etf.id });
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => fetchData()}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <motion.div
        className="flex items-center justify-between mb-6"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h1 className="text-2xl font-semibold mb-1">Dashboard</h1>
          <p className="text-sm text-white/60">Overview of your MTFs and platform activity</p>
        </div>
        <button
          onClick={() => onNavigate('list-new-etf')}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create MTF
        </button>
      </motion.div>

      {/* Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-4 gap-6 mb-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-6 mb-6">
          <motion.div
            className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm text-white/40">Total Volume</p>
              <button className="text-white/40 hover:text-white/60">
                <Info className="w-4 h-4" />
              </button>
            </div>
            <p className="text-2xl font-semibold mb-1">{formatMarketCap(stats.totalVolume)}</p>
            <p className="text-sm text-emerald-400">+7.56%</p>
            <p className="text-xs text-white/30 mt-1">vs last month</p>
          </motion.div>

          <motion.div
            className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm text-white/40">Active MTFs</p>
              <button className="text-white/40 hover:text-white/60">
                <Info className="w-4 h-4" />
              </button>
            </div>
            <p className="text-2xl font-semibold mb-1">{stats.totalETFs}</p>
            <p className="text-sm text-emerald-400">+12%</p>
            <p className="text-xs text-white/30 mt-1">vs last month</p>
          </motion.div>

          <motion.div
            className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
          >
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm text-white/40">Total Investors</p>
              <button className="text-white/40 hover:text-white/60">
                <Info className="w-4 h-4" />
              </button>
            </div>
            <p className="text-2xl font-semibold mb-1">{stats.totalInvestors}</p>
            <p className="text-sm text-emerald-400">+8%</p>
            <p className="text-xs text-white/30 mt-1">vs last month</p>
          </motion.div>

          <motion.div
            className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.4 }}
          >
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm text-white/40">Avg Performance</p>
              <button className="text-white/40 hover:text-white/60">
                <Info className="w-4 h-4" />
              </button>
            </div>
            <p className="text-2xl font-semibold mb-1">
              {stats.avgPerformance >= 0 ? '+' : ''}{stats.avgPerformance.toFixed(1)}%
            </p>
            <p className="text-sm text-emerald-400">+5.2%</p>
            <p className="text-xs text-white/30 mt-1">vs last month</p>
          </motion.div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Platform Volume Overview */}
        {loading ? (
          <SkeletonChart />
        ) : (
          <motion.div
            className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-medium">Platform Volume</h2>
              <button className="text-white/40 hover:text-white/60">
                <Info className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-6">
              <p className="text-sm text-white/40 mb-1">Total Trading Volume</p>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-semibold">{formatMarketCap(stats.totalVolume)}</p>
                <span className="text-sm text-emerald-400">+7.56%</span>
              </div>
            </div>

            <div className="h-64 mb-6">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={volumeHistory}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.03)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    stroke="rgba(255,255,255,0.2)"
                    tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                  />
                  <YAxis
                    stroke="rgba(255,255,255,0.2)"
                    tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                    tickFormatter={(value) => formatMarketCap(value).replace('$', '')}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#fff' }}
                    formatter={(value: any) => [formatMarketCap(value || 0), 'Volume']}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#fb923c"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <p className="text-xs text-blue-400">Buy Volume</p>
                </div>
                <p className="text-lg font-semibold">{formatMarketCap(stats.totalVolume * 0.57)}</p>
                <p className="text-xs text-white/40">57% of total</p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                  <p className="text-xs text-emerald-400">Sell Volume</p>
                </div>
                <p className="text-lg font-semibold">{formatMarketCap(stats.totalVolume * 0.43)}</p>
                <p className="text-xs text-white/40">43% of total</p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                  <p className="text-xs text-yellow-400">Unique Traders</p>
                </div>
                <p className="text-lg font-semibold">{stats.totalInvestors}</p>
                <p className="text-xs text-white/40">+8% this month</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Trading Activity */}
        {loading ? (
          <SkeletonChart />
        ) : (
          <motion.div
            className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-medium">Trading Activity</h2>
              <button className="text-white/40 hover:text-white/60">
                <Info className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-6">
              <p className="text-sm text-white/40 mb-1">Total Transactions</p>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-semibold">{(stats.totalETFs * 47).toLocaleString()}</p>
                <span className="text-sm text-emerald-400">+5.92%</span>
              </div>
            </div>

            <div className="h-64 mb-6">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={activityHistory}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.03)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    stroke="rgba(255,255,255,0.2)"
                    tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                  />
                  <YAxis
                    stroke="rgba(255,255,255,0.2)"
                    tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Bar
                    dataKey="interactions"
                    fill="#fb923c"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={40}
                  />
                  <Line
                    type="monotone"
                    dataKey="marker"
                    stroke="#fb923c"
                    strokeWidth={2}
                    dot={{ fill: '#fb923c', r: 4 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-px h-3 bg-blue-500"></div>
                  <p className="text-xs text-blue-400">Avg Transaction</p>
                </div>
                <p className="text-lg font-semibold">{formatMarketCap(stats.totalVolume / Math.max(1, stats.totalETFs * 47))}</p>
                <p className="text-xs text-white/40">per trade</p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-px h-3 bg-emerald-500"></div>
                  <p className="text-xs text-emerald-400">Daily Trades</p>
                </div>
                <p className="text-lg font-semibold">{Math.max(1, Math.floor(stats.totalETFs * 2.6))}</p>
                <p className="text-xs text-white/40">24h average</p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-px h-3 bg-yellow-500"></div>
                  <p className="text-xs text-yellow-400">Success Rate</p>
                </div>
                <p className="text-lg font-semibold">98.1%</p>
                <p className="text-xs text-white/40">transactions</p>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Featured MTFs Section */}
      <motion.div
        className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6 mb-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-medium">Top Performing MTFs</h2>
          <button
            onClick={() => onNavigate('listings')}
            className="text-sm text-blue-400 hover:text-blue-300 transition-all"
          >
            View All →
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : etfs.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-white/40 mb-4">No MTFs found on {network}</p>
            <button
              onClick={() => onNavigate('list-new-etf')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-sm transition-all"
            >
              Create First MTF
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {etfs.slice(0, 6).map((etf) => {
              const return24h = get24hReturn(etf);
              return (
                <div
                  key={etf.id}
                  onClick={() => handleETFClick(etf)}
                  className="bg-[#0a0a0a] rounded-lg border border-white/5 p-4 hover:border-white/10 transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium text-white truncate">{etf.name}</h3>
                    <span className={`text-xs flex items-center gap-0.5 ${return24h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {return24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {return24h >= 0 ? '+' : ''}{return24h.toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-sm text-white/60 mb-3">
                    {formatMarketCap(etf.market_cap_at_list)}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {etf.tokens.slice(0, 3).map((token, idx) => (
                      <span key={idx} className="text-xs px-2 py-0.5 rounded bg-white/5 text-white/60">
                        {token.symbol}
                      </span>
                    ))}
                    {etf.tokens.length > 3 && (
                      <span className="text-xs px-2 py-0.5 rounded bg-white/5 text-white/40">
                        +{etf.tokens.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
