import { Search, Plus, ArrowUpDown, Star, TrendingUp, TrendingDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { apiGet } from '../lib/api';
import { getTokenLogo } from '../lib/tokenLogos';
import { assetToTokenInfo, heliusGetAssetBatch, normalizeTokenSupply } from '../lib/helius';
import type { ETFsResponse, ETF } from '../types';
import { useNetwork } from '../contexts/NetworkContext';

function shortenAddress(address: string) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

// Token image component with fallback
function TokenImage({
  address,
  symbol,
  image,
}: {
  address: string;
  symbol?: string;
  image?: string;
}) {
  const [currentSrc, setCurrentSrc] = useState<string | null>(null);
  const [tried, setTried] = useState(0);

  const imageSources = [
    image,
    getTokenLogo(address),
    `https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/${address}/logo.png`,
    `https://tokens.jup.ag/token/${address}/logo`,
  ].filter(Boolean) as string[];

  useEffect(() => {
    if (imageSources[tried]) {
      setCurrentSrc(imageSources[tried]);
    }
  }, [tried, address]);

  const handleError = () => {
    if (tried < imageSources.length - 1) {
      setTried(t => t + 1);
    } else {
      setCurrentSrc(null);
    }
  };

  if (currentSrc) {
    return (
      <img
        src={currentSrc}
        alt={symbol || 'Token'}
        className="w-5 h-5 rounded-full object-cover"
        onError={handleError}
      />
    );
  }

  // Fallback with first letter
  return (
    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center text-[10px] font-bold">
      {symbol?.charAt(0) || '?'}
    </div>
  );
}

// Skeleton card component
function SkeletonCard() {
  return (
    <div className="animate-pulse bg-[#0d0d14] rounded-2xl border border-white/[0.06] p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="h-5 bg-white/10 rounded w-1/2"></div>
        <div className="h-6 bg-white/10 rounded w-16"></div>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="h-16 bg-white/5 rounded-lg"></div>
        <div className="h-16 bg-white/5 rounded-lg"></div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-8 bg-white/5 rounded-lg"></div>
        <div className="h-8 bg-white/5 rounded-lg"></div>
        <div className="h-8 bg-white/5 rounded-lg"></div>
      </div>
      <div className="flex justify-between pt-3 border-t border-white/5">
        <div className="h-4 bg-white/10 rounded w-20"></div>
        <div className="h-4 bg-white/10 rounded w-24"></div>
      </div>
    </div>
  );
}

interface ListingsProps {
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

export function Listings({ onNavigate }: ListingsProps) {
  const { network, heliusRpcUrl } = useNetwork();
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [etfs, setEtfs] = useState<ETF[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPrices, setCurrentPrices] = useState<Record<string, number>>({});
  const [priceChanges24h, setPriceChanges24h] = useState<Record<string, number>>({});
  const [tokenImages, setTokenImages] = useState<Record<string, string>>({});
  const [tokenSupplies, setTokenSupplies] = useState<Record<string, number>>({});

  useEffect(() => {
    fetchETFs();
  }, [activeFilter, network]);

  // Fetch prices and images on load and refresh every 30 seconds
  useEffect(() => {
    if (etfs.length > 0) {
      fetchCurrentPricesAndImages();

      const interval = setInterval(() => {
        fetchCurrentPricesAndImages();
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [etfs]);

  // Load favorites from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('tf-favorites');
    if (saved) {
      setFavorites(JSON.parse(saved));
    }
  }, []);

  async function fetchETFs() {
    try {
      setLoading(true);
      setError(null);
      const data = await apiGet<ETFsResponse>(
        `/api/etfs?filter=${activeFilter}&network=${network}`
      );
      if (data.success) {
        setEtfs(data.etfs);
      } else {
        setEtfs([]);
      }
    } catch (err: any) {
      console.error('Failed to fetch ETFs:', err);
      setError(err.message || 'Failed to load ETFs');
      setEtfs([]);
    } finally {
      setLoading(false);
    }
  }

  async function fetchCurrentPricesAndImages() {
    const prices: Record<string, number> = {};
    const changes: Record<string, number> = {};
    const images: Record<string, string> = {};
    const supplies: Record<string, number> = {};

    const allTokens = etfs.flatMap(etf => etf.tokens);
    const uniqueAddresses = [...new Set(allTokens.map(t => t.address))];

    // Limit to first 30 tokens to avoid rate limits
    const addressesToFetch = uniqueAddresses.slice(0, 30);

    // Prefer Helius for token metadata/images (batch)
    if (heliusRpcUrl && addressesToFetch.length > 0) {
      try {
        const assets = await heliusGetAssetBatch(heliusRpcUrl, addressesToFetch);
        for (const asset of assets) {
          const info = assetToTokenInfo(asset);
          if (info.image) {
            images[info.address] = info.image;
          }
          const uiSupply = normalizeTokenSupply(info);
          if (uiSupply) supplies[info.address] = uiSupply;
        }
      } catch (e) {
        // Ignore Helius failures and continue with DexScreener
      }
    }

    for (const address of addressesToFetch) {
      try {
        const response = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`);
        if (response.ok) {
          const data = await response.json();
          const pair = data.pairs?.[0];
          if (pair) {
            const supply = supplies[address] ?? tokenSupplies[address];

            const priceUsd = pair.priceUsd ? parseFloat(pair.priceUsd) : NaN;
            const canComputeCap = isFinite(priceUsd) && supply && isFinite(supply);

            // Prefer computed cap when we have supply + price (more consistent than DexScreener mc/fdv)
            if (canComputeCap) {
              prices[address] = priceUsd * supply;
            } else if (pair.marketCap) {
              prices[address] = parseFloat(pair.marketCap);
            } else if (pair.fdv) {
              prices[address] = parseFloat(pair.fdv);
            }
            if (pair.priceChange?.h24 !== undefined) {
              changes[address] = parseFloat(pair.priceChange.h24);
            }
            if (!images[address] && pair.info?.imageUrl) {
              images[address] = pair.info.imageUrl;
            }
          }
        }
      } catch (e) {
        // Ignore individual failures
      }
    }

    setCurrentPrices(prices);
    setPriceChanges24h(changes);
    setTokenImages(images);
    if (Object.keys(supplies).length > 0) {
      setTokenSupplies(prev => ({ ...prev, ...supplies }));
    }
  }

  // Calculate current MC for an ETF
  function getCurrentMC(etf: ETF): number {
    if (!etf?.tokens?.length) return 0;
    const result = etf.tokens.reduce((sum, token) => {
      const mc = currentPrices[token.address] || token.market_cap || 0;
      const weight = token.weight || 0;
      return sum + (mc * weight / 100);
    }, 0);
    return isNaN(result) ? 0 : result;
  }

  function hasCurrentMC(etf: ETF): boolean {
    if (!etf?.tokens?.length) return false;
    return etf.tokens.some(t => {
      const mc = currentPrices[t.address] || t.market_cap || 0;
      return mc > 0;
    });
  }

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

  function has24hReturn(etf: ETF): boolean {
    if (!etf?.tokens?.length) return false;
    return etf.tokens.some(t => typeof priceChanges24h[t.address] === 'number');
  }

  // Calculate return percentage since listing
  function getReturnSinceListing(etf: ETF): number {
    const currentMC = getCurrentMC(etf);
    const listingMC = etf.market_cap_at_list || 0;

    if (listingMC <= 0 || currentMC <= 0) return 0;

    const returnPct = ((currentMC - listingMC) / listingMC) * 100;
    return isNaN(returnPct) ? 0 : returnPct;
  }

  function toggleFavorite(etfId: string) {
    setFavorites(prev => {
      const newFavorites = prev.includes(etfId)
        ? prev.filter(id => id !== etfId)
        : [...prev, etfId];
      localStorage.setItem('tf-favorites', JSON.stringify(newFavorites));
      return newFavorites;
    });
  }

  // Filter ETFs
  const filteredETFs = etfs.filter((etf) => {
    if (!searchQuery) return true;
    return (
      etf.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      etf.tokens.some(token =>
        token.symbol?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        token.name?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    );
  });

  // Sort ETFs
  const sortedETFs = [...filteredETFs].sort((a, b) => {
    switch (sortBy) {
      case 'perf-high':
        return get24hReturn(b) - get24hReturn(a);
      case 'perf-low':
        return get24hReturn(a) - get24hReturn(b);
      case 'volume-high':
        return getCurrentMC(b) - getCurrentMC(a);
      case 'volume-low':
        return getCurrentMC(a) - getCurrentMC(b);
      case 'listing-high':
        return getReturnSinceListing(b) - getReturnSinceListing(a);
      case 'listing-low':
        return getReturnSinceListing(a) - getReturnSinceListing(b);
      default:
        return 0;
    }
  });

  function handleETFClick(etf: ETF) {
    onNavigate('etf-detail', { etfId: etf.id });
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => fetchETFs()}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

  return (
    <div className="p-6 max-w-7xl mx-auto">

    {/* Header */}
    <motion.div
      className="flex items-center justify-between mb-8"
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
    >
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 mb-1">Tokenized Fund</p>
        <h1 className="text-3xl font-black tracking-tight">Fund Listings</h1>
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

    {/* Search Bar */}
    <motion.div
      className="mb-5"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.07, ease: EASE_OUT_EXPO }}
    >
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search funds or tokens..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#0d0d14] border border-white/[0.06] text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-cyan-500/30 transition-colors"
        />
      </div>
    </motion.div>

    {/* Filter Tabs & Sort */}
    <motion.div
      className="flex items-center justify-between mb-6"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.12, ease: EASE_OUT_EXPO }}
    >
      <div className="flex items-center gap-1.5">
        {['all', 'kol', 'trending'].map(f => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
              activeFilter === f
                ? 'bg-white/10 text-white'
                : 'text-white/40 hover:text-white/70'
            }`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <ArrowUpDown className="w-3.5 h-3.5 text-white/30" />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-[#0d0d14] text-white/60 text-xs border border-white/[0.06] hover:border-white/15 transition-colors cursor-pointer focus:outline-none"
        >
          <option value="default">Default</option>
          <option value="perf-high">Performance ↓</option>
          <option value="perf-low">Performance ↑</option>
          <option value="volume-high">Volume ↓</option>
          <option value="volume-low">Volume ↑</option>
          <option value="listing-high">Since Listing ↓</option>
          <option value="listing-low">Since Listing ↑</option>
        </select>
      </div>
    </motion.div>

    {/* Cards Grid */}
    {loading ? (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    ) : sortedETFs.length === 0 ? (
      <div className="text-center py-20">
        <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/5 flex items-center justify-center mx-auto mb-4">
          <Search className="w-5 h-5 text-white/25" />
        </div>
        <p className="text-white/50 font-medium mb-1">No funds found</p>
        <p className="text-xs text-white/25 mb-5">Try a different filter or create the first fund on {network}</p>
        <button
          onClick={() => onNavigate('list-new-etf')}
          className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 active:scale-95 rounded-lg text-black text-sm font-semibold inline-flex items-center gap-2"
          style={{ transition: 'transform 100ms, background-color 150ms' }}
        >
          <Plus className="w-4 h-4" />
          Create Fund
        </button>
      </div>
    ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedETFs.map((etf, index) => {
            const currentMC = getCurrentMC(etf);
            const return24h = get24hReturn(etf);
            const returnSinceListing = getReturnSinceListing(etf);
            const hasMC = hasCurrentMC(etf);
            const has24h = has24hReturn(etf);
            const hasSince = hasMC && (etf.market_cap_at_list || 0) > 0;
            const isPos = return24h >= 0;
            const isSincePos = returnSinceListing >= 0;

            return (
              <motion.div
                key={etf.id}
                className="group relative bg-[#0d0d14] rounded-2xl border border-white/[0.06] p-5 hover:border-cyan-500/25 cursor-pointer"
                onClick={() => handleETFClick(etf)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3), ease: EASE_OUT_EXPO }}
                style={{ transition: 'border-color 150ms, background-color 150ms' }}
              >
                {/* hover top accent */}
                <div className="absolute top-0 inset-x-8 h-px bg-gradient-to-r from-transparent via-cyan-500/0 group-hover:via-cyan-500/20 to-transparent" style={{ transition: 'opacity 200ms' }} />

                {/* Favorite Star */}
                <button
                  className="absolute top-4 right-4 p-1 rounded-md hover:bg-white/5 transition-colors z-10"
                  onClick={(e) => { e.stopPropagation(); toggleFavorite(etf.id); }}
                >
                  <Star className={`w-3.5 h-3.5 transition-colors ${ favorites.includes(etf.id) ? 'text-yellow-400 fill-yellow-400' : 'text-white/25 hover:text-white/50' }`} />
                </button>

                {/* Name + 24h badge */}
                <div className="flex items-start gap-2 mb-4 pr-6">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm leading-tight truncate">{etf.name}</h3>
                  </div>
                  <span className={`flex-shrink-0 flex items-center gap-0.5 text-xs font-bold tabular-nums ${ isPos ? 'text-emerald-400' : 'text-red-400' }`}>
                    {has24h ? (
                      <>
                        {isPos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {isPos ? '+' : ''}{return24h.toFixed(1)}%
                      </>
                    ) : (
                      <span className="text-white/30">—</span>
                    )}
                  </span>
                </div>

                {/* Stats row — no nested cards, inline layout */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/25 mb-1">Market Cap</p>
                    <p className="text-sm font-bold">{hasMC ? formatMarketCap(currentMC) : '—'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/25 mb-1">Since Listing</p>
                    {hasSince ? (
                      <p className={`text-sm font-semibold ${ isSincePos ? 'text-emerald-400' : 'text-red-400' }`}>
                        {isSincePos ? '+' : ''}{returnSinceListing.toFixed(1)}%
                      </p>
                    ) : (
                      <p className="text-sm font-semibold text-white/30">—</p>
                    )}
                  </div>
                </div>

                {/* Token composition — logo row + weight bars */}
                <div className="mb-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/25 mb-2">Composition</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {etf.tokens.slice(0, 5).map((token, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(token.address);
                        }}
                        className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-white/[0.04] transition-colors"
                        title="Click to copy contract address"
                      >
                        <TokenImage
                          address={token.address}
                          symbol={token.symbol}
                          image={tokenImages[token.address] || token.image || token.pfp_url}
                        />
                        <span className="text-xs text-white/70 font-medium">{token.symbol}</span>
                        <span className="text-[10px] text-white/30 font-mono">{shortenAddress(token.address)}</span>
                        <span className="text-[10px] text-white/25">{token.weight}%</span>
                      </button>
                    ))}
                    {etf.tokens.length > 5 && (
                      <span className="text-[10px] text-white/30">+{etf.tokens.length - 5} more</span>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.05]">
                  <span className="text-[11px] text-white/30 font-mono">{etf.creator.slice(0, 4)}…{etf.creator.slice(-4)}</span>
                  <span className="text-[11px] text-white/25">{new Date(etf.created_at).toLocaleDateString()}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
