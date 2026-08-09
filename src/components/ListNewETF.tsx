import { useState } from 'react';
import { Plus, X, Twitter, Loader2 } from 'lucide-react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { Transaction } from '@solana/web3.js';
import { Buffer } from 'buffer';
import { apiPost } from '../lib/api';
import { assetToTokenInfo, heliusGetAsset } from '../lib/helius';
import { useToastContext } from '../contexts/ToastContext';
import { useNetwork } from '../contexts/NetworkContext';

interface TokenAllocation {
  id: string;
  address: string;
  symbol: string;
  name: string;
  image: string;
  marketCap: number;
  percentage: string;
  loading?: boolean;
}

interface ListNewETFProps {
  onNavigate: (tab: string, data?: any) => void;
}

// Format market cap with appropriate suffix (K, M, B)
function formatMarketCap(value: number): string {
  if (!value || value <= 0) return '$0';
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

export function ListNewETF({ onNavigate }: ListNewETFProps) {
  const { publicKey, connected, signTransaction } = useWallet();
  const { connection } = useConnection();
  const { addToast, updateToast } = useToastContext();
  const { network, heliusRpcUrl } = useNetwork();

  const [etfName, setEtfName] = useState('');
  const [tweetLink, setTweetLink] = useState('');
  const [tokenAllocations, setTokenAllocations] = useState<TokenAllocation[]>([
    { id: '1', address: '', symbol: '', name: '', image: '', marketCap: 0, percentage: '33.33' },
    { id: '2', address: '', symbol: '', name: '', image: '', marketCap: 0, percentage: '33.33' },
    { id: '3', address: '', symbol: '', name: '', image: '', marketCap: 0, percentage: '33.34' },
  ]);
  const [deploying, setDeploying] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [error, setError] = useState('');

  const fetchTokenInfo = async (address: string, tokenId: string) => {
    if (!address.trim() || address.length < 32) return;

    setTokenAllocations(prev => prev.map(t =>
      t.id === tokenId ? { ...t, loading: true } : t
    ));

    try {
      // Prefer Helius for metadata (name/symbol/image)
      if (heliusRpcUrl) {
        try {
          const asset = await heliusGetAsset(heliusRpcUrl, address);
          const info = assetToTokenInfo(asset);
          if (info.name || info.symbol || info.image) {
            setTokenAllocations(prev => prev.map(t =>
              t.id === tokenId ? {
                ...t,
                symbol: info.symbol || t.symbol,
                name: info.name || t.name,
                image: info.image || t.image,
              } : t
            ));
          }
        } catch (e) {
          // Ignore Helius failure and continue
        }
      }

      // Try DexScreener first
      const dexResponse = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`);
      if (dexResponse.ok) {
        const dexData = await dexResponse.json();
        const pair = dexData.pairs?.[0];
        if (pair) {
          const marketCap = pair.marketCap ? parseFloat(pair.marketCap) : (pair.fdv ? parseFloat(pair.fdv) : 0);
          setTokenAllocations(prev => prev.map(t =>
            t.id === tokenId ? {
              ...t,
              symbol: pair.baseToken?.symbol || 'UNKNOWN',
              name: pair.baseToken?.name || 'Unknown Token',
              image: t.image || pair.info?.imageUrl || `https://tokens.jup.ag/token/${address}/logo`,
              marketCap: marketCap,
              loading: false,
            } : t
          ));
          return;
        }
      }

      // Fallback - just mark as loaded with address
      setTokenAllocations(prev => prev.map(t =>
        t.id === tokenId ? { ...t, loading: false } : t
      ));
    } catch (error) {
      console.error('Failed to fetch token info:', error);
      setTokenAllocations(prev => prev.map(t =>
        t.id === tokenId ? { ...t, loading: false } : t
      ));
    }
  };

  const calculateTotal = () => {
    return tokenAllocations.reduce((sum, token) => {
      const val = parseFloat(token.percentage) || 0;
      return sum + val;
    }, 0).toFixed(2);
  };

  const addToken = () => {
    setTokenAllocations([
      ...tokenAllocations,
      { id: Date.now().toString(), address: '', symbol: '', name: '', image: '', marketCap: 0, percentage: '0' },
    ]);
  };

  const removeToken = (id: string) => {
    if (tokenAllocations.length > 1) {
      setTokenAllocations(tokenAllocations.filter((token) => token.id !== id));
    }
  };

  const updateTokenAddress = async (id: string, address: string) => {
    setTokenAllocations(prev =>
      prev.map((token) => (token.id === id ? { ...token, address } : token))
    );
    if (address.trim().length >= 32) {
      await fetchTokenInfo(address, id);
    }
  };

  const updateTokenPercentage = (id: string, percentage: string) => {
    setTokenAllocations(
      tokenAllocations.map((token) => (token.id === id ? { ...token, percentage } : token))
    );
  };

  const handleDeploy = async () => {
    setError('');
    if (!connected || !publicKey || !signTransaction) {
      setError('Please connect your wallet');
      return;
    }
    if (!etfName.trim()) {
      setError('Please enter a fund name');
      return;
    }

    const totalPct = parseFloat(calculateTotal());
    if (Math.abs(totalPct - 100) > 0.01) {
      setError('Token percentages must add up to 100%');
      return;
    }

    const validTokens = tokenAllocations.filter(t => t.address && t.marketCap > 0);
    if (validTokens.length === 0) {
      setError('Please add at least one token with valid market cap');
      return;
    }

    try {
      setDeploying(true);

      const toastId = addToast({
        type: 'etf_create',
        status: 'pending',
        message: `Preparing Fund "${etfName}"...`,
        network,
      })

      // Step 1: Prepare transaction
      setCurrentStep('Preparing transaction...');
      const prepareResponse = await apiPost<{
        success: boolean;
        error?: string;
        transaction?: string;
        etfPda?: string;
        etfIndex?: number;
      }>('/api/etfs/prepare', {
        name: etfName,
        userWallet: publicKey.toBase58(),
        network: network,
        tokens: validTokens.map(t => ({
          address: t.address,
          symbol: t.symbol || 'UNKNOWN',
          name: t.name || 'Unknown Token',
          market_cap: t.marketCap,
          weight: parseFloat(t.percentage),
          image: t.image || '',
        })),
      });

      if (!prepareResponse.success || !prepareResponse.transaction) {
        updateToast(toastId, { status: 'error', message: prepareResponse.error || 'Failed to prepare' });
        setError(prepareResponse.error || 'Failed to prepare transaction');
        return;
      }

      // Step 2: Sign
      setCurrentStep('Please sign the transaction...');
      updateToast(toastId, { status: 'pending', message: 'Sign the transaction in your wallet...' });

      const tx = Transaction.from(Buffer.from(prepareResponse.transaction, 'base64'));
      const signedTx = await signTransaction(tx);

      // Step 3: Send
      setCurrentStep('Sending transaction...');
      updateToast(toastId, { status: 'pending', message: 'Sending transaction to Solana...' });

      const txSignature = await connection.sendRawTransaction(signedTx.serialize());
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
      await connection.confirmTransaction({ signature: txSignature, blockhash, lastValidBlockHeight }, 'confirmed');

      // Step 4: Confirm with backend
      setCurrentStep('Registering Fund...');
      const confirmResponse = await apiPost<{ success: boolean; error?: string; etf?: any }>('/api/etfs/confirm', {
        name: etfName,
        userWallet: publicKey.toBase58(),
        txSignature,
        network: network,
        tweetUrl: tweetLink || undefined,
        etfIndex: prepareResponse.etfIndex,
        tokens: validTokens.map(t => ({
          address: t.address,
          symbol: t.symbol || 'UNKNOWN',
          name: t.name || 'Unknown Token',
          market_cap: t.marketCap,
          weight: parseFloat(t.percentage),
          image: t.image || '',
        })),
      });

      if (confirmResponse.success) {
        updateToast(toastId, { status: 'success', message: `Successfully created Fund "${etfName}"!`, txSignature });
        onNavigate('dashboard');
      } else {
        updateToast(toastId, { status: 'success', message: `Fund created on-chain!`, txSignature });
        onNavigate('dashboard');
      }
    } catch (err: any) {
      console.error('Error deploying fund:', err);
      setError(err?.message || 'Failed to deploy Fund');
    } finally {
      setDeploying(false);
      setCurrentStep('');
    }
  };

  const total = calculateTotal();
  const isValid = Math.abs(parseFloat(total) - 100) < 0.01 && connected && etfName.trim() && tokenAllocations.some(t => t.address && t.marketCap > 0);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <p className="mtf-subtitle mb-1">Solana</p>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-mtf-text mb-1">Create New Fund</h1>
        <p className="text-mtf-text-muted text-sm">Create a custom Dexora fund on Solana</p>
      </div>

      {!connected && (
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 mb-6">
          <p className="text-orange-200 text-sm">Please connect your wallet to create a fund</p>
        </div>
      )}

      {error && (
        <div className="bg-loss/10 border border-loss/20 rounded-xl p-4 mb-6">
          <p className="text-loss text-sm">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="flex flex-col space-y-6">
          {/* Fund Name */}
          <div className="mtf-card p-6">
            <label className="block text-sm text-mtf-text-muted mb-3">Fund Name</label>
            <input
              type="text"
              value={etfName}
              onChange={(e) => setEtfName(e.target.value)}
              placeholder="My Custom Fund"
              className="w-full px-4 py-2.5 rounded-lg bg-mtf-bg-subtle border border-mtf-border text-mtf-text placeholder:text-mtf-text-subtle focus:outline-none focus:border-mtf-border transition-all"
            />
          </div>

          {/* Twitter Link */}
          <div className="mtf-card p-6 flex-1 flex flex-col justify-between">
            <div>
              <label className="block text-sm text-mtf-text-muted mb-2 flex items-center gap-2">
                <Twitter className="w-4 h-4" />
                Tweet Link (optional)
              </label>
              <input
                type="text"
                value={tweetLink}
                onChange={(e) => setTweetLink(e.target.value)}
                placeholder="https://x.com/yourhandle/status/..."
                className="w-full px-4 py-2.5 rounded-lg bg-mtf-bg-subtle border border-mtf-border text-mtf-text placeholder:text-mtf-text-subtle focus:outline-none focus:border-mtf-border transition-all"
              />
            </div>
            <p className="text-xs text-mtf-text-muted mt-2">Share a tweet showing your conviction for this fund</p>
          </div>
        </div>

        {/* Right Column - Token Allocations */}
        <div className="space-y-6">
          <div className="mtf-card p-6">
            <div className="flex items-center justify-between mb-4">
              <label className="block text-sm text-mtf-text-muted">Token Allocations</label>
              <div className={`text-sm ${Math.abs(parseFloat(total) - 100) < 0.01 ? 'text-gain' : 'text-orange-400'}`}>
                Total: {total}%
              </div>
            </div>
            <p className="text-xs text-mtf-text-muted mb-6">Add tokens and their percentage allocations (must total 100%)</p>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {tokenAllocations.map((token) => (
                <div key={token.id}>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={token.address}
                      onChange={(e) => updateTokenAddress(token.id, e.target.value)}
                      placeholder="Token contract address..."
                      className="flex-1 px-4 py-2.5 rounded-lg bg-mtf-bg-subtle border border-mtf-border text-mtf-text placeholder:text-mtf-text-subtle focus:outline-none focus:border-mtf-border transition-all text-sm"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={token.percentage}
                        onChange={(e) => updateTokenPercentage(token.id, e.target.value)}
                        step="0.01"
                        min="0"
                        max="100"
                        className="w-20 px-3 py-2.5 rounded-lg bg-mtf-bg-subtle border border-mtf-border text-mtf-text focus:outline-none focus:border-mtf-border transition-all text-center text-sm"
                      />
                      <span className="text-mtf-text-muted text-sm">%</span>
                    </div>
                    <button
                      onClick={() => removeToken(token.id)}
                      className="px-3 py-2.5 rounded-lg border border-mtf-border text-mtf-text-muted hover:text-mtf-text hover:bg-mtf-bg-muted hover:border-mtf-border transition-all text-sm disabled:opacity-30"
                      disabled={tokenAllocations.length === 1}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {/* Token Info */}
                  {token.loading && (
                    <div className="flex items-center gap-2 text-mtf-text-muted text-xs mt-2 ml-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Fetching token info...</span>
                    </div>
                  )}
                  {token.name && !token.loading && (
                    <div className="flex items-center gap-2 mt-2 ml-1">
                      {token.image && <img src={token.image} alt={token.symbol} className="w-5 h-5 rounded-full" />}
                      <span className="text-sm text-mtf-text-muted">{token.name}</span>
                      <span className="text-xs text-mtf-text-muted">({token.symbol})</span>
                      {token.marketCap > 0 && (
                        <span className="text-xs text-gain ml-auto">{formatMarketCap(token.marketCap)}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={addToken}
              className="mt-4 w-full py-2.5 rounded-lg border border-mtf-border text-mtf-text-muted hover:text-mtf-text hover:bg-mtf-bg-muted hover:border-mtf-border transition-all flex items-center justify-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Token
            </button>
          </div>
        </div>
      </div>

      {/* Summary Card */}
      <div className="mt-6 max-w-md mx-auto">
        <div className="bg-mtf-bg rounded-2xl border border-mtf-border p-6">
          <h3 className="text-sm font-medium text-mtf-text mb-4">Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-mtf-text-muted">Total Tokens</span>
              <span className="text-sm text-mtf-text">{tokenAllocations.filter(t => t.address).length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-mtf-text-muted">Allocation Status</span>
              <span className={`text-sm ${Math.abs(parseFloat(total) - 100) < 0.01 ? 'text-gain' : 'text-orange-400'}`}>
                {total}% / 100%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-mtf-text-muted">Fund Status</span>
              <span className={`text-sm ${isValid ? 'text-gain' : 'text-mtf-text-muted'}`}>
                {isValid ? 'Ready to Deploy' : 'Incomplete'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress */}
      {deploying && currentStep && (
        <div className="mt-6 max-w-md mx-auto bg-mtf-bg-muted border border-mtf-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <Loader2 className="w-4 h-4 animate-spin text-mtf-accent" />
            <span className="text-mtf-accent text-sm">{currentStep}</span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3 mt-6 max-w-6xl">
        <button
          onClick={() => onNavigate('dashboard')}
          disabled={deploying}
          className="flex-1 py-3 rounded-lg border border-mtf-border text-mtf-text-muted hover:bg-mtf-bg-muted hover:border-mtf-border transition-all disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={handleDeploy}
          disabled={!isValid || deploying}
          className={`flex-1 py-3 rounded-lg transition-all flex items-center justify-center gap-2 ${
            isValid && !deploying
              ? 'mtf-btn-primary font-semibold'
              : 'bg-mtf-bg-muted text-mtf-text-muted border border-mtf-border cursor-not-allowed'
          }`}
        >
          {deploying ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Deploying...
            </>
          ) : (
            'Deploy Fund'
          )}
        </button>
      </div>
    </div>
  );
}
