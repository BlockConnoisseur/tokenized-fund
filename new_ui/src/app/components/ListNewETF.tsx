import { useState } from 'react';
import { Plus, X, Twitter, ArrowLeft } from 'lucide-react';

export function ListNewETF() {
  const [etfName, setEtfName] = useState('');
  const [tweetLink, setTweetLink] = useState('');
  const [tokenAllocations, setTokenAllocations] = useState<
    { id: string; address: string; percentage: string }[]
  >([
    { id: '1', address: '', percentage: '33.33' },
    { id: '2', address: '', percentage: '33.33' },
    { id: '3', address: '', percentage: '33.34' },
  ]);

  const calculateTotal = () => {
    return tokenAllocations.reduce((sum, token) => {
      const val = parseFloat(token.percentage) || 0;
      return sum + val;
    }, 0).toFixed(2);
  };

  const addToken = () => {
    setTokenAllocations([
      ...tokenAllocations,
      { id: Date.now().toString(), address: '', percentage: '0' },
    ]);
  };

  const removeToken = (id: string) => {
    if (tokenAllocations.length > 1) {
      setTokenAllocations(tokenAllocations.filter((token) => token.id !== id));
    }
  };

  const updateTokenAddress = (id: string, address: string) => {
    setTokenAllocations(
      tokenAllocations.map((token) => (token.id === id ? { ...token, address } : token))
    );
  };

  const updateTokenPercentage = (id: string, percentage: string) => {
    setTokenAllocations(
      tokenAllocations.map((token) => (token.id === id ? { ...token, percentage } : token))
    );
  };

  const total = calculateTotal();
  const isValid = parseFloat(total) === 100;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold mb-1">Create New MTF</h1>
        <p className="text-white/60 text-sm">
          Create a custom Meme Traded Fund on Solana
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="flex flex-col space-y-6">
          {/* MTF Name */}
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
            <label className="block text-sm text-white/60 mb-3">MTF Name</label>
            <input
              type="text"
              value={etfName}
              onChange={(e) => setEtfName(e.target.value)}
              placeholder="My Custom Token MTF"
              className="w-full px-4 py-2.5 rounded-lg bg-black/20 border border-white/5 text-white placeholder:text-white/30 focus:outline-none focus:border-white/10 transition-all"
            />
          </div>

          {/* Twitter Link - Expanded */}
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6 flex-1 flex flex-col justify-between">
            <div>
              <label className="block text-sm text-white/60 mb-2 flex items-center gap-2">
                <Twitter className="w-4 h-4" />
                Tweet Link (optional)
              </label>
              <input
                type="text"
                value={tweetLink}
                onChange={(e) => setTweetLink(e.target.value)}
                placeholder="https://x.com/yourhandle/status/..."
                className="w-full px-4 py-2.5 rounded-lg bg-black/20 border border-white/5 text-white placeholder:text-white/30 focus:outline-none focus:border-white/10 transition-all"
              />
            </div>
            <p className="text-xs text-white/40 mt-2">
              Share a tweet showing your conviction for this MTF
            </p>
          </div>
        </div>

        {/* Right Column - Token Allocations */}
        <div className="space-y-6">
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
            <div className="flex items-center justify-between mb-4">
              <label className="block text-sm text-white/60">Token Allocations</label>
              <div className={`text-sm ${isValid ? 'text-emerald-400' : 'text-orange-400'}`}>
                Total: {total}%
              </div>
            </div>
            <p className="text-xs text-white/40 mb-6">
              Add tokens and their percentage allocations (must total 100%)
            </p>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {tokenAllocations.map((token) => (
                <div key={token.id} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={token.address}
                    onChange={(e) => updateTokenAddress(token.id, e.target.value)}
                    placeholder="Token contract address..."
                    className="flex-1 px-4 py-2.5 rounded-lg bg-black/20 border border-white/5 text-white placeholder:text-white/30 focus:outline-none focus:border-white/10 transition-all text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={token.percentage}
                      onChange={(e) => updateTokenPercentage(token.id, e.target.value)}
                      step="0.01"
                      min="0"
                      max="100"
                      className="w-20 px-3 py-2.5 rounded-lg bg-black/20 border border-white/5 text-white focus:outline-none focus:border-white/10 transition-all text-center text-sm"
                    />
                    <span className="text-white/40 text-sm">%</span>
                  </div>
                  <button
                    onClick={() => removeToken(token.id)}
                    className="px-3 py-2.5 rounded-lg border border-white/5 text-white/60 hover:text-white hover:bg-white/5 hover:border-white/10 transition-all text-sm"
                    disabled={tokenAllocations.length === 1}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={addToken}
              className="mt-4 w-full py-2.5 rounded-lg border border-white/5 text-white/60 hover:text-white hover:bg-white/5 hover:border-white/10 transition-all flex items-center justify-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Token
            </button>
          </div>
        </div>
      </div>

      {/* Summary Card - Centered at Bottom */}
      <div className="mt-6 max-w-md mx-auto">
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <h3 className="text-sm font-medium text-white/80 mb-4">Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-white/40">Total Tokens</span>
              <span className="text-sm text-white">{tokenAllocations.length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-white/40">Allocation Status</span>
              <span className={`text-sm ${isValid ? 'text-emerald-400' : 'text-orange-400'}`}>
                {total}% / 100%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-white/40">MTF Status</span>
              <span
                className={`text-sm ${
                  isValid && etfName ? 'text-emerald-400' : 'text-white/40'
                }`}
              >
                {isValid && etfName ? 'Ready to Deploy' : 'Incomplete'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mt-6 max-w-6xl">
        <button className="flex-1 py-3 rounded-lg border border-white/5 text-white/60 hover:bg-white/5 hover:border-white/10 transition-all">
          Cancel
        </button>
        <button
          disabled={!isValid || !etfName}
          className={`flex-1 py-3 rounded-lg transition-all ${
            isValid && etfName
              ? 'bg-blue-600 text-white hover:bg-blue-500'
              : 'bg-white/5 text-white/40 border border-white/5 cursor-not-allowed'
          }`}
        >
          Deploy MTF
        </button>
      </div>
    </div>
  );
}