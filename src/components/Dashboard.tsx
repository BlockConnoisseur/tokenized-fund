import { useState, useEffect } from 'react';
import { Plus, TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { apiGet } from '../lib/api';
import { assetToTokenInfo, heliusGetAssetBatch } from '../lib/helius';
import type { ETF, ETFsResponse } from '../types';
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

// Ease-out-expo — smooth, confident entrance
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse bg-[#0d0d14] rounded-2xl border border-white/[0.06] p-6 ${className}`}>
      <div className="flex items-center gap-2.5 mb-5">
        <div className="w-8 h-8 bg-white/[0.06] rounded-xl"></div>
        <div className="h-2.5 bg-white/[0.06] rounded w-24"></div>
      </div>
      <div className="h-12 bg-white/[0.06] rounded w-1/2 mb-4"></div>
      <div className="h-7 bg-white/[0.04] rounded-full w-32"></div>
    </div>
  );
}

function SkeletonChart() {
  return (
    <div className="animate-pulse bg-[#0d0d14] rounded-2xl border border-white/[0.06] p-6">
      <div className="h-3 bg-white/[0.06] rounded w-1/4 mb-8"></div>
      <div className="h-56 bg-white/[0.03] rounded-xl"></div>
    </div>
  );
}

// Overlapping token circle stack — shows token identity without listing every symbol
function TokenStack({ tokens }: { tokens: Array<{ symbol?: string; address: string }> }) {
  const shown = tokens.slice(0, 4);
  return (
    <div className="flex -space-x-1.5">
      {shown.map((t, i) => (
        <div
          key={i}
          title={t.symbol}
          className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500/80 to-teal-600/80 border-2 border-[#0d0d14] flex items-center justify-center text-[9px] font-bold text-white"
          style={{ zIndex: shown.length - i }}
        >
          {t.symbol?.charAt(0) ?? '?'}
        </div>
      ))}
      {tokens.length > 4 && (
        <div className="w-6 h-6 rounded-full bg-white/10 border-2 border-[#0d0d14] flex items-center justify-center text-[9px] text-white/50">
          +{tokens.length - 4}
        </div>
      )}
    </div>
  );
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { network, heliusRpcUrl } = useNetwork();
  const [etfs, setEtfs] = useState<ETF[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [priceChanges24h, setPriceChanges24h] = useState<Record<string, number>>({});
  const [volumeHistory, setVolumeHistory] = useState<{ month: string; value: number }[]>([]);
  const [tokenImages, setTokenImages] = useState<Record<string, string>>({});
  const [tokenSymbols, setTokenSymbols] = useState<Record<string, string>>({});

  useEffect(() => { fetchData(); }, [network]);
  useEffect(() => { if (etfs.length > 0) fetchCurrentPrices(); }, [etfs]);

  async function fetchData() {
    try {
      setLoading(true);
      setError(null);
      const response = await apiGet<ETFsResponse>(
        `/api/etfs?limit=50&network=${network}`
      );
      if (response.success && response.etfs) {
        setEtfs(response.etfs);
        generateVolumeHistory(response.etfs);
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
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyVolume: Record<string, number> = {};
    etfList.forEach(etf => {
      const key = months[new Date(etf.created_at).getMonth()];
      monthlyVolume[key] = (monthlyVolume[key] || 0) + (etf.market_cap_at_list || 0);
    });
    const cur = new Date().getMonth();
    const last6: { month: string; value: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const name = months[(cur - i + 12) % 12];
      last6.push({ month: name, value: monthlyVolume[name] || 0 });
    }
    setVolumeHistory(last6);
  }

  async function fetchCurrentPrices() {
    const changes: Record<string, number> = {};
    const addresses = [...new Set(etfs.flatMap(e => e.tokens).map(t => t.address))].slice(0, 20);

    if (heliusRpcUrl && addresses.length > 0) {
      try {
        const assets = await heliusGetAssetBatch(heliusRpcUrl, addresses);
        const imgs: Record<string, string> = {};
        const syms: Record<string, string> = {};
        for (const asset of assets) {
          const info = assetToTokenInfo(asset);
          if (info.image) imgs[info.address] = info.image;
          if (info.symbol) syms[info.address] = info.symbol;
        }
        setTokenImages(prev => ({ ...prev, ...imgs }));
        if (Object.keys(syms).length > 0) setTokenSymbols(prev => ({ ...prev, ...syms }));
      } catch {}
    }

    for (const address of addresses) {
      try {
        const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`);
        if (res.ok) {
          const data = await res.json();
          const h24 = data.pairs?.[0]?.priceChange?.h24;
          if (h24 !== undefined) changes[address] = parseFloat(h24);
        }
      } catch {}
    }
    setPriceChanges24h(changes);
  }

  function getFundAvatar(etf: ETF): string | undefined {
    if (!etf?.tokens?.length) return undefined;
    const top = [...etf.tokens].sort((a: any, b: any) => (b.weight || 0) - (a.weight || 0))[0];
    const addr = top?.address;
    return (addr ? tokenImages[addr] : undefined) || (top as any)?.image || (top as any)?.pfp_url;
  }

  const stats = {
    totalListedMarketCap: etfs.reduce((s, e) => s + (e.market_cap_at_list || 0), 0),
    totalETFs: etfs.length,
    avgPerformance: Object.values(priceChanges24h).length > 0
      ? Object.values(priceChanges24h).reduce((a, b) => a + b, 0) / Object.values(priceChanges24h).length
      : 0,
  };

  function get24hReturn(etf: ETF): number {
    if (!etf?.tokens?.length) return 0;
    const r = etf.tokens.reduce((s, t) => s + ((priceChanges24h[t.address] || 0) * (t.weight || 0) / 100), 0);
    return isNaN(r) ? 0 : r;
  }

  const isAvgPos = stats.avgPerformance >= 0;

  const statCards = [
    {
      label: 'Listed Market Cap',
      value: formatMarketCap(stats.totalListedMarketCap),
      accentBar: 'bg-cyan-500',
      labelColor: 'text-cyan-400/70',
    },
    {
      label: 'Active Funds',
      value: String(stats.totalETFs),
      accentBar: 'bg-violet-500',
      labelColor: 'text-violet-400/70',
    },
    {
      label: 'Creators',
      value: String(new Set(etfs.map(e => e.creator)).size),
      accentBar: 'bg-teal-500',
      labelColor: 'text-teal-400/70',
    },
    {
      label: 'Avg Performance',
      value: `${isAvgPos ? '+' : ''}${stats.avgPerformance.toFixed(1)}%`,
      change: isAvgPos ? 'Bullish' : 'Bearish',
      changePos: isAvgPos,
      accentBar: isAvgPos ? 'bg-emerald-500' : 'bg-red-500',
      labelColor: isAvgPos ? 'text-emerald-400/70' : 'text-red-400/70',
    },
  ];

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={fetchData} className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-all">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">

      {/* Header */}
      <motion.div
        className="flex items-center justify-between mb-10"
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
      >
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 mb-1">
            {network === 'mainnet-beta' ? 'Mainnet' : 'Devnet'} · Overview
          </p>
          <h1 className="text-3xl font-black tracking-tight">Dashboard</h1>
        </div>
        <button
          onClick={() => onNavigate('list-new-etf')}
          className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-black text-sm font-bold flex items-center gap-2"
          style={{ transition: 'transform 100ms cubic-bezier(0.16,1,0.3,1), background-color 150ms', boxShadow: '0 0 24px rgba(34,211,238,0.25)' }}
        >
          <Plus className="w-4 h-4" />
          Create Fund
        </button>
      </motion.div>

      {/* Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[0,1,2,3].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              className="relative bg-[#0d0d14] rounded-2xl border border-white/[0.06] p-6 overflow-hidden"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.07, ease: EASE_OUT_EXPO }}
            >
              {/* Left accent bar */}
              <div className={`absolute left-0 top-6 bottom-6 w-[3px] rounded-r-full ${card.accentBar}`} />

              {/* Label */}
              <div className="mb-5 pl-3">
                <p className={`text-[10px] font-bold uppercase tracking-[0.18em] leading-tight ${card.labelColor}`}>{card.label}</p>
              </div>

              {/* Big number */}
              <p className="text-5xl font-black tracking-tight leading-none mb-5 pl-3">{card.value}</p>

              {/* Change pill */}
              <div className="pl-3">
                {card.change ? (
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    card.changePos ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {card.changePos ? '↑' : '↓'} {card.change}
                  </span>
                ) : (
                  <span className="text-xs text-white/25">—</span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Platform Volume chart */}
      <div className="mb-10">
        {loading ? <SkeletonChart /> : (
          <motion.div
            className="bg-[#0d0d14] rounded-2xl border border-white/[0.06] p-6"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3, ease: EASE_OUT_EXPO }}
          >
            <div className="flex items-start justify-between mb-8">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/30 mb-2">Listed Market Cap</p>
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-black tracking-tight">{formatMarketCap(stats.totalListedMarketCap)}</span>
                </div>
              </div>
              <div className="flex gap-8">
                {[
                  { label: 'Funds', val: String(stats.totalETFs), cls: 'text-cyan-400' },
                  { label: 'Creators', val: String(new Set(etfs.map(e => e.creator)).size), cls: 'text-teal-400' },
                  { label: 'Network', val: network === 'mainnet-beta' ? 'Mainnet' : 'Devnet', cls: 'text-white/60' },
                ].map(item => (
                  <div key={item.label} className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 mb-1">{item.label}</p>
                    <p className={`text-sm font-bold ${item.cls}`}>{item.val}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={volumeHistory} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 6" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => formatMarketCap(v).replace('$', '')} width={38} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0d0d14', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', fontSize: '12px', boxShadow: '0 16px 48px rgba(0,0,0,0.6)' }}
                    itemStyle={{ color: '#22d3ee' }}
                    formatter={(v: any) => [formatMarketCap(v || 0), 'Volume']}
                    cursor={{ stroke: 'rgba(255,255,255,0.05)', strokeWidth: 1 }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#22d3ee" strokeWidth={2.5} fill="url(#volGrad)" dot={false} activeDot={{ r: 5, fill: '#22d3ee', strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}
      </div>

      {/* Top Performing Funds */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4, ease: EASE_OUT_EXPO }}
      >
        <div className="flex items-end justify-between mb-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/30 mb-1">Tokenized Funds</p>
            <h2 className="text-xl font-black tracking-tight">Top Performers</h2>
          </div>
          <button onClick={() => onNavigate('listings')} className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1">
            View all <span className="opacity-60">→</span>
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[0,1,2].map(i => <SkeletonCard key={i} />)}
          </div>
        ) : etfs.length === 0 ? (
          <div className="text-center py-20 bg-[#0d0d14] rounded-2xl border border-white/[0.06]">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center mx-auto mb-4">
              <Activity className="w-6 h-6 text-white/20" />
            </div>
            <p className="text-white/50 font-bold mb-1">No funds listed yet</p>
            <p className="text-xs text-white/25 mb-6">Be the first to create a Tokenized Fund on {network}</p>
            <button
              onClick={() => onNavigate('list-new-etf')}
              className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 active:scale-95 rounded-xl text-black text-sm font-bold"
              style={{ transition: 'transform 100ms, background-color 150ms' }}
            >
              Create First Fund
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {etfs.slice(0, 6).map((etf, i) => {
              const ret = get24hReturn(etf);
              const pos = ret >= 0;
              return (
                <motion.div
                  key={etf.id}
                  onClick={() => onNavigate('etf-detail', { etfId: etf.id })}
                  className="group relative bg-[#0d0d14] rounded-2xl border border-white/[0.06] p-5 cursor-pointer hover:border-cyan-500/25"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.44 + i * 0.05, ease: EASE_OUT_EXPO }}
                  style={{ transition: 'border-color 200ms, background-color 200ms' }}
                >
                  {/* Rank badge */}
                  <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-white/[0.04] flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white/30">#{i + 1}</span>
                  </div>

                  <div className="flex items-start gap-3 mb-5 pr-8">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-teal-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {getFundAvatar(etf) ? (
                        <img src={getFundAvatar(etf)} alt="Fund" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm font-black text-cyan-400">{etf.name.charAt(0)}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm leading-tight truncate">{etf.name}</h3>
                      <p className="text-[11px] text-white/30 mt-0.5">{formatMarketCap(etf.market_cap_at_list)} listed</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <TokenStack
                      tokens={etf.tokens.map((t: any) => ({
                        ...t,
                        symbol: t.symbol || tokenSymbols[t.address],
                      }))}
                    />
                    <span className={`flex items-center gap-1 text-xs font-bold tabular-nums px-2 py-1 rounded-full ${
                      pos ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                    }`}>
                      {pos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {pos ? '+' : ''}{ret.toFixed(2)}%
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
