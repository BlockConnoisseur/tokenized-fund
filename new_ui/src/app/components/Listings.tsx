import { Search, Plus, Filter, ArrowUpDown, MoreHorizontal, Star } from 'lucide-react';
import { useState } from 'react';

interface ListingsProps {
  onNavigate: (tab: string) => void;
}

export function Listings({ onNavigate }: ListingsProps) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [favorites, setFavorites] = useState<number[]>([]);
  const [sortBy, setSortBy] = useState('default');

  const etfs = [
    {
      name: 'OG BOMB',
      creator: 'test',
      performance: '+100.0%',
      performanceType: 'positive',
      currentMC: '$207.00M',
      sinceListing: '+47.9%',
      sinceListingType: 'positive',
      tokenNames: ['GIGA', 'SPX', 'SWF'],
      tokenAllocations: ['33.33%', '33.33%', '33.34%'],
      date: '12/27/2025',
    },
    {
      name: 'Shadowfolio',
      creator: 'test',
      performance: '+131.9%',
      performanceType: 'positive',
      currentMC: '$67.57M',
      sinceListing: '+288.7%',
      sinceListingType: 'positive',
      tokenNames: ['TROLL', 'mmlm', 'GIGA'],
      tokenAllocations: ['25%', '25%', '25%'],
      date: '12/27/2025',
    },
    {
      name: 'BULLSIGHT 2026',
      creator: 'test',
      performance: '+8.2%',
      performanceType: 'positive',
      currentMC: '$71.28M',
      sinceListing: '+1.7%',
      sinceListingType: 'positive',
      tokenNames: ['MACK', 'BULLISH', 'GT', 'FIAT', 'SPICE', 'snowball'],
      tokenAllocations: ['16.66%', '16.66%', '16.66%', '16.66%', '16.66%', '16.66%'],
      date: '12/27/2025',
    },
    {
      name: 'test ETF',
      creator: 'test',
      performance: '+21.7%',
      performanceType: 'positive',
      currentMC: '$5.10M',
      sinceListing: '-0.1%',
      sinceListingType: 'negative',
      tokenNames: ['Gemull', 'Unipcs', 'GT'],
      tokenAllocations: ['33.33%', '33.33%', '33.33%'],
      date: '12/27/2025',
    },
    {
      name: 'test tweet',
      creator: 'test',
      performance: '+66.3%',
      performanceType: 'positive',
      currentMC: '$51.3K',
      sinceListing: '-44.3%',
      sinceListingType: 'negative',
      tokenNames: ['Capybara', 'Dream', 'LOL'],
      tokenAllocations: ['33.33%', '33.33%', '33.34%'],
      date: '12/27/2025',
    },
    {
      name: "Gake's holding (unofficial)",
      creator: 'test',
      performance: '-3.7%',
      performanceType: 'negative',
      currentMC: '$3.48M',
      sinceListing: '-7.5%',
      sinceListingType: 'negative',
      tokenNames: ['GT', 'CAPY', 'DARK', 'Bitcoin', 'LAK'],
      tokenAllocations: ['20%', '20%', '20%', '20%', '20%'],
      date: '12/28/2025',
    },
  ];

  const toggleFavorite = (index: number) => {
    setFavorites(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  // Parse market cap to number for sorting
  const parseMarketCap = (mc: string) => {
    const num = parseFloat(mc.replace(/[$,]/g, ''));
    if (mc.includes('M')) return num * 1000000;
    if (mc.includes('K')) return num * 1000;
    return num;
  };

  // Parse percentage to number for sorting
  const parsePercentage = (perf: string) => {
    return parseFloat(perf.replace('%', ''));
  };

  // Sort ETFs based on selected sort option
  const sortedEtfs = [...etfs].sort((a, b) => {
    switch (sortBy) {
      case 'perf-high':
        return parsePercentage(b.performance) - parsePercentage(a.performance);
      case 'perf-low':
        return parsePercentage(a.performance) - parsePercentage(b.performance);
      case 'volume-high':
        return parseMarketCap(b.currentMC) - parseMarketCap(a.currentMC);
      case 'volume-low':
        return parseMarketCap(a.currentMC) - parseMarketCap(b.currentMC);
      case 'listing-high':
        return parsePercentage(b.sinceListing) - parsePercentage(a.sinceListing);
      case 'listing-low':
        return parsePercentage(a.sinceListing) - parsePercentage(b.sinceListing);
      default:
        return 0;
    }
  });

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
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
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between mb-6">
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
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedEtfs.map((etf, index) => (
          <div
            key={index}
            className="bg-[#1a1a1a] rounded-xl border border-white/10 p-5 hover:border-white/20 transition-all cursor-pointer relative"
            onClick={() => onNavigate('etf-detail')}
          >
            {/* Favorite Star */}
            <button
              className="absolute top-4 right-4 p-1 rounded hover:bg-white/5 transition-colors z-10"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(index);
              }}
            >
              <Star
                className={`w-4 h-4 transition-colors ${
                  favorites.includes(index)
                    ? 'text-yellow-400 fill-yellow-400'
                    : 'text-white/40'
                }`}
              />
            </button>

            {/* Header */}
            <div className="flex items-start justify-between mb-4 pr-8">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-white">{etf.name}</h3>
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    etf.performanceType === 'positive'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}
                >
                  24h {etf.performance}
                </span>
              </div>
            </div>

            {/* Market Cap & Since Listing */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-black/20 rounded-lg border border-white/5 p-3">
                <div className="text-xs text-white/40 mb-1">Current MC</div>
                <div className="font-semibold text-white">{etf.currentMC}</div>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-3">
                <div className="text-xs text-white/40 mb-1">Since Listing</div>
                <div
                  className={`font-semibold ${
                    etf.sinceListingType === 'positive'
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }`}
                >
                  {etf.sinceListing}
                </div>
              </div>
            </div>

            {/* Tokens */}
            <div className="mb-4">
              <div className="text-xs text-white/40 mb-2">Tokens ({etf.tokenNames.length})</div>
              <div className="space-y-2">
                {etf.tokenNames.map((token, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-[10px] font-bold">
                        {token.charAt(0)}
                      </div>
                      <span className="text-sm text-white/80">{token}</span>
                    </div>
                    <span className="text-xs text-white/40">{etf.tokenAllocations[idx]}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between text-xs text-white/40 pt-3 border-t border-white/5">
              <span>By {etf.creator}</span>
              <span>{etf.date}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}