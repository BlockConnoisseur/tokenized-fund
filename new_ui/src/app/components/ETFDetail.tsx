import { ArrowLeft, AlertCircle, Info } from 'lucide-react';
import { useState } from 'react';

interface ETFDetailProps {
  onBack: () => void;
}

export function ETFDetail({ onBack }: ETFDetailProps) {
  const [investAmount, setInvestAmount] = useState('0.00');

  const tokens = [
    {
      name: 'Somali Fraud',
      symbol: 'Somali',
      allocation: 33.3,
      marketCap: 61400,
      performance24h: -14.7,
      performanceListing: -57.0,
    },
    {
      name: 'The Bonk Guy',
      symbol: 'Unipcs',
      allocation: 33.3,
      marketCap: 847100,
      performance24h: 161.0,
      performanceListing: -10.9,
    },
    {
      name: 'The Official 67 Coin',
      symbol: '67',
      allocation: 33.3,
      marketCap: 14570000,
      performance24h: -5.9,
      performanceListing: 2.4,
    },
  ];

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(2)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`;
    }
    return `$${value.toFixed(2)}`;
  };

  const stats = [
    { label: 'Listed MC', value: '$5.11M' },
    { label: 'Current MC', value: '$5.16M' },
    { label: '24h Performance', value: '+46.78%', positive: true },
    { label: 'Since Listing', value: '+1.03%', positive: true },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <button onClick={onBack} className="flex items-center gap-2 text-white/60 hover:text-white mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Back to Listings
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* ETF Header */}
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-semibold mb-2">test ETF</h1>
                <div className="flex items-center gap-4 text-sm text-white/60">
                  <div className="flex items-center gap-2">
                    <span>Created by</span>
                    <span className="text-white">8F9moL...T7iwh3</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>Contract:</span>
                    <span className="text-white">HpKLNuaG...v2BGXRHd</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-medium">
                  LIVE
                </span>
                <span className="text-xs text-white/40">Updated 9:40:44 PM</span>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-4 gap-4">
              {stats.map((stat, index) => (
                <div key={index} className="bg-black/20 rounded-lg border border-white/5 p-4">
                  <p className="text-xs text-white/40 mb-1">{stat.label}</p>
                  <p className={`text-lg font-semibold ${stat.positive ? 'text-emerald-400' : ''}`}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Token Composition */}
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
            <h2 className="text-lg font-medium mb-4">Token Composition</h2>
            <div className="space-y-3">
              {tokens.map((token, index) => (
                <div key={index} className="bg-black/20 rounded-lg border border-white/5 p-4 hover:border-white/10 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-semibold">
                        {token.symbol.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{token.name}</p>
                        <p className="text-xs text-white/40">{token.symbol}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold">{token.allocation}%</p>
                      <p className="text-xs text-white/40">{formatCurrency(token.marketCap)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-xs">
                    <div>
                      <span className="text-white/40">24h: </span>
                      <span className={token.performance24h >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {token.performance24h >= 0 ? '+' : ''}
                        {token.performance24h}%
                      </span>
                    </div>
                    <div>
                      <span className="text-white/40">Listing: </span>
                      <span className={token.performanceListing >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {token.performanceListing >= 0 ? '+' : ''}
                        {token.performanceListing}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* About */}
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
            <h2 className="text-lg font-medium mb-4">About This ETF</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Tokens</p>
                <p className="text-sm font-medium">3</p>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Listed On</p>
                <p className="text-sm font-medium">12/27/2025</p>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Network</p>
                <p className="text-sm font-medium">Solana Devnet</p>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Fee Structure</p>
                <p className="text-sm font-medium">0.5% on trades</p>
              </div>
            </div>
          </div>
        </div>

        {/* Invest Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6 sticky top-6">
            <h2 className="text-lg font-medium mb-4">Invest</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-white/60 mb-2">Amount (SOL)</label>
                <input
                  type="number"
                  value={investAmount}
                  onChange={(e) => setInvestAmount(e.target.value)}
                  step="0.01"
                  min="0"
                  className="w-full px-4 py-2.5 rounded-lg bg-black/20 border border-white/5 text-white focus:outline-none focus:border-white/10 transition-all"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setInvestAmount('0.1')}
                  className="py-2 rounded-lg bg-black/20 border border-white/5 text-xs hover:bg-white/5 hover:border-white/10 transition-all"
                >
                  0.1 SOL
                </button>
                <button
                  onClick={() => setInvestAmount('0.5')}
                  className="py-2 rounded-lg bg-black/20 border border-white/5 text-xs hover:bg-white/5 hover:border-white/10 transition-all"
                >
                  0.5 SOL
                </button>
                <button
                  onClick={() => setInvestAmount('1')}
                  className="py-2 rounded-lg bg-black/20 border border-white/5 text-xs hover:bg-white/5 hover:border-white/10 transition-all"
                >
                  1 SOL
                </button>
              </div>

              <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3 flex gap-2">
                <AlertCircle className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-orange-200">
                  <strong>Devnet Mode:</strong> All tokens will be substituted with devnet USDC for testing purposes.
                </p>
              </div>

              <button className="w-full py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-all font-medium">
                Invest Now
              </button>

              <p className="text-xs text-white/40 text-center">
                1% fee (0.5% creator + 0.5% platform) • Tokens go directly to your wallet
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
