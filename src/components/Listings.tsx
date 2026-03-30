import { Search, Plus, ArrowUpDown, Star, TrendingUp, TrendingDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { apiGet } from '../lib/api';
import { getTokenLogo } from '../lib/tokenLogos';
import { marketCapFromPair, pickBestSolanaPair, priceChange24hFromPair } from '../lib/dexscreenerPair';
import type { ETFsResponse, ETF } from '../types';
import { useNetwork } from '../contexts/NetworkContext';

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
    getTokenLogo(address),
    image,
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
    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-[10px] font-bold">
      {symbol?.charAt(0) || '?'}
    </div>
  );
}

// Skeleton card component
function SkeletonCard() {
  return (
    <div className="animate-pulse bg-[#1a1a1a] rounded-xl border border-white/10 p-5">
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
  const { network } = useNetwork();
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
    const saved = localStorage.getItem('mtf-favorites');
    if (saved) {
      setFavorites(JSON.parse(saved));
    }
  }, []);

  async function fetchETFs() {
    try {
      setLoading(true);
      setError(null);
      const data = await apiGet<ETFsResponse>(
        `/api/etfs?filter=${activeFilter}&network=${network}`,
        { success: true, etfs: [] }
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

    const allTokens = etfs.flatMap(etf => etf.tokens);
    const uniqueAddresses = [...new Set(allTokens.map(t => t.address))];

    // Limit to first 30 tokens to avoid rate limits
    const addressesToFetch = uniqueAddresses.slice(0, 30);

    for (const address of addressesToFetch) {
      try {
        const response = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`);
        if (response.ok) {
          const data = await response.json();
          const pair = pickBestSolanaPair(data.pairs, address);
          if (pair) {
            const mc = marketCapFromPair(pair);
            if (mc > 0) {
              prices[address] = mc;
            }
            changes[address] = priceChange24hFromPair(pair);
            if (pair.info?.imageUrl) {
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

  // Calculate return percentage since listing
  function getReturnSinceListing(etf: ETF): number {
    const currentMC = getCurrentMC(etf);
    const weightedList = etf.tokens.reduce((sum, t) => {
      return sum + (t.market_cap || 0) * ((t.weight || 0) / 100);
    }, 0);
    const listingMC =
      (typeof etf.market_cap_at_list === 'number'
        ? etf.market_cap_at_list
        : parseFloat(String(etf.market_cap_at_list || 0))) || weightedList;

    if (listingMC <= 0) return 0;

    const returnPct = ((currentMC - listingMC) / listingMC) * 100;
    return isNaN(returnPct) ? 0 : returnPct;
  }

  function toggleFavorite(etfId: string) {
    setFavorites(prev => {
      const newFavorites = prev.includes(etfId)
        ? prev.filter(id => id !== etfId)
        : [...prev, etfId];
      localStorage.setItem('mtf-favorites', JSON.stringify(newFavorites));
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
          <h1 className="text-2xl font-semibold mb-1">MTF Listings</h1>
          <p className="text-sm text-white/60">Browse and invest in Meme Traded Funds</p>
        </div>
        <button
          onClick={() => onNavigate('list-new-etf')}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create MTF
        </button>
      </motion.div>

      {/* Search Bar */}
      <motion.div
        className="mb-6"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search MTFs or tokens..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#1a1a1a] border border-white/10 text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-white/20 transition-all"
          />
        </div>
      </motion.div>

      {/* Filter Tabs & Sort */}
      <motion.div
        className="flex items-center justify-between mb-6"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm transition-all ${
              activeFilter === 'all'
                ? 'bg-white/10 text-white border border-white/20'
                : 'bg-transparent text-white/60 border border-white/5 hover:bg-white/5'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveFilter('kol')}
            className={`px-4 py-2 rounded-lg text-sm transition-all ${
              activeFilter === 'kol'
                ? 'bg-white/10 text-white border border-white/20'
                : 'bg-transparent text-white/60 border border-white/5 hover:bg-white/5'
            }`}
          >
            KOL
          </button>
          <button
            onClick={() => setActiveFilter('trending')}
            className={`px-4 py-2 rounded-lg text-sm transition-all ${
              activeFilter === 'trending'
                ? 'bg-white/10 text-white border border-white/20'
                : 'bg-transparent text-white/60 border border-white/5 hover:bg-white/5'
            }`}
          >
            Trending
          </button>
        </div>

        {/* Sort Dropdown */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="w-4 h-4 text-white/40" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 rounded-lg bg-[#1a1a1a] text-white text-sm border border-white/10 hover:border-white/20 transition-all cursor-pointer focus:outline-none focus:border-white/30"
          >
            <option value="default">Default</option>
            <option value="perf-high">Performance: High to Low</option>
            <option value="perf-low">Performance: Low to High</option>
            <option value="volume-high">Volume: High to Low</option>
            <option value="volume-low">Volume: Low to High</option>
            <option value="listing-high">Since Listing: High to Low</option>
            <option value="listing-low">Since Listing: Low to High</option>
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
        <div className="bg-[#1a1a1a] rounded-xl border border-white/10 p-12 text-center">
          <p className="text-white/40 mb-4">No MTFs found on {network}</p>
          <button
            onClick={() => onNavigate('list-new-etf')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-sm transition-all inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create First MTF
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedETFs.map((etf, index) => {
            const currentMC = getCurrentMC(etf);
            const return24h = get24hReturn(etf);
            const returnSinceListing = getReturnSinceListing(etf);

            return (
              <motion.div
                key={etf.id}
                className="bg-[#1a1a1a] rounded-xl border border-white/10 p-5 hover:border-white/20 transition-all cursor-pointer relative"
                onClick={() => handleETFClick(etf)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
              >
                {/* Favorite Star */}
                <button
                  className="absolute top-4 right-4 p-1 rounded hover:bg-white/5 transition-colors z-10"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(etf.id);
                  }}
                >
                  <Star
                    className={`w-4 h-4 transition-colors ${
                      favorites.includes(etf.id)
                        ? 'text-yellow-400 fill-yellow-400'
                        : 'text-white/40'
                    }`}
                  />
                </button>

                {/* Header */}
                <div className="flex items-start justify-between mb-4 pr-8">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white truncate max-w-[150px]">{etf.name}</h3>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${
                        return24h >= 0
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {return24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      24h {return24h >= 0 ? '+' : ''}{return24h.toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Market Cap & Since Listing */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-black/20 rounded-lg border border-white/5 p-3">
                    <div className="text-xs text-white/40 mb-1">Current MC</div>
                    <div className="font-semibold text-white">{formatMarketCap(currentMC)}</div>
                  </div>
                  <div className="bg-black/20 rounded-lg border border-white/5 p-3">
                    <div className="text-xs text-white/40 mb-1">Since Listing</div>
                    <div
                      className={`font-semibold ${
                        returnSinceListing >= 0
                          ? 'text-emerald-400'
                          : 'text-red-400'
                      }`}
                    >
                      {returnSinceListing >= 0 ? '+' : ''}{returnSinceListing.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* Tokens */}
                <div className="mb-4">
                  <div className="text-xs text-white/40 mb-2">Tokens ({etf.tokens.length})</div>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {etf.tokens.slice(0, 5).map((token, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <TokenImage
                            address={token.address}
                            symbol={token.symbol}
                            image={tokenImages[token.address] || token.image || token.pfp_url}
                          />
                          <span className="text-sm text-white/80">{token.symbol}</span>
                        </div>
                        <span className="text-xs text-white/40">{token.weight}%</span>
                      </div>
                    ))}
                    {etf.tokens.length > 5 && (
                      <div className="text-xs text-white/40 text-center py-1">
                        +{etf.tokens.length - 5} more tokens
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-white/40 pt-3 border-t border-white/5">
                  <span>By {etf.creator.slice(0, 4)}...{etf.creator.slice(-4)}</span>
                  <span>{new Date(etf.created_at).toLocaleDateString()}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
