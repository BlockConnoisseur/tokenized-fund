import { useState, useEffect } from 'react';
import { ArrowLeft, ExternalLink, TrendingUp, TrendingDown, Wallet, User, Copy, Check, RefreshCw, Trash2, Loader2, Twitter, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { TweetEmbed } from './ui/TweetEmbed';
import { useWallet } from '@solana/wallet-adapter-react';
import { apiGet, apiDelete } from '../lib/api';
import { getTokenLogo } from '../lib/tokenLogos';
import type { ETF } from '../types';
import { useToastContext } from '../contexts/ToastContext';
import { useNetwork } from '../contexts/NetworkContext';
import { useEtfTransaction } from '../hooks/useEtfTransaction';
import { assetToTokenInfo, heliusGetAssetBatch, normalizeTokenSupply } from '../lib/helius';

interface TokenWithLiveData {
  address: string;
  symbol: string;
  name?: string;
  weight: number;
  market_cap: number;
  current_market_cap: number;
  price_change_24h: number;
  image?: string;
}

interface ETFDetailProps {
  etfId: string;
  onNavigate: (tab: string) => void;
}

function formatMarketCap(value: number): string {
  if (!value || isNaN(value) || !isFinite(value) || value <= 0) return '$0';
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

function shortenAddress(address: string, chars = 4): string {
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

function TokenImage({
  src,
  symbol,
  name,
  size = 'md'
}: {
  src?: string;
  symbol?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [imgError, setImgError] = useState(false);

  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg',
  };

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name || symbol || 'Token'}
        className={`${sizeClasses[size]} rounded-full bg-white/10 object-cover`}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center`}>
      <span className={`${textSizes[size]} font-semibold text-white`}>
        {symbol?.[0] || '?'}
      </span>
    </div>
  );
}

// Skeleton components
function SkeletonHeader() {
  return (
    <div className="animate-pulse bg-[#0d0d14] rounded-2xl border border-white/5 p-6">
      <div className="flex items-start justify-between mb-6">
        <div className="space-y-3">
          <div className="h-8 w-48 bg-white/10 rounded"></div>
          <div className="h-4 w-64 bg-white/10 rounded"></div>
        </div>
        <div className="h-6 w-16 bg-white/10 rounded-full"></div>
      </div>
      <div className="grid grid-cols-4 gap-4">
        <div className="h-20 bg-white/5 rounded-lg"></div>
        <div className="h-20 bg-white/5 rounded-lg"></div>
        <div className="h-20 bg-white/5 rounded-lg"></div>
        <div className="h-20 bg-white/5 rounded-lg"></div>
      </div>
    </div>
  );
}

function SkeletonTokenList() {
  return (
    <div className="animate-pulse bg-[#0d0d14] rounded-2xl border border-white/5 p-6">
      <div className="h-6 w-40 bg-white/10 rounded mb-4"></div>
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-white/5 rounded-lg"></div>
        ))}
      </div>
    </div>
  );
}

export function ETFDetail({ etfId, onNavigate }: ETFDetailProps) {
  const { publicKey, connected } = useWallet();
  const { addToast, updateToast } = useToastContext();
  const { network, heliusRpcUrl } = useNetwork();
  const {
    isLoading: txLoading,
    currentStep,
    progress,
    error: txError,
    preparePurchase,
    executePurchase,
    reset: resetTx,
  } = useEtfTransaction();

  const [etf, setEtf] = useState<ETF | null>(null);
  const [loading, setLoading] = useState(true);
  const [investAmount, setInvestAmount] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [tokensWithLiveData, setTokensWithLiveData] = useState<TokenWithLiveData[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchETF();
  }, [etfId]);

  useEffect(() => {
    if (etf?.tokens) {
      fetchLiveTokenData();

      const interval = setInterval(() => {
        fetchLiveTokenData();
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [etf]);

  async function fetchETF() {
    try {
      setLoading(true);
      const response = await apiGet<{ success: boolean; etf: ETF }>(
        `/api/etfs/${etfId}`,
        { success: false, etf: null as any }
      );
      if (response.success && response.etf) {
        setEtf(response.etf);
      }
    } catch (error) {
      console.error('Error fetching ETF:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchLiveTokenData() {
    if (!etf?.tokens) return;

    const liveTokens: TokenWithLiveData[] = [];

    const heliusMeta: Record<string, { image?: string; symbol?: string; supply?: number }> = {};
    if (heliusRpcUrl) {
      try {
        const ids = etf.tokens.map(t => t.address);
        const assets = await heliusGetAssetBatch(heliusRpcUrl, ids);
        for (const asset of assets) {
          const info = assetToTokenInfo(asset);
          heliusMeta[info.address] = {
            image: info.image,
            symbol: info.symbol,
            supply: normalizeTokenSupply(info) || undefined,
          };
        }
      } catch {}
    }

    for (const token of etf.tokens) {
      let currentMC = token.market_cap || 0;
      let priceChange24h = 0;
      let image = token.image || '';
      let symbol = token.symbol || 'UNKNOWN';

      const meta = heliusMeta[token.address];
      if (meta?.image) image = meta.image;
      if (meta?.symbol) symbol = meta.symbol;

      try {
        const response = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${token.address}`);
        if (response.ok) {
          const data = await response.json();
          const pair = data.pairs?.[0];
          if (pair) {
            const priceUsd = pair.priceUsd ? parseFloat(pair.priceUsd) : NaN;
            const supply = meta?.supply;
            const canComputeCap = isFinite(priceUsd) && supply && isFinite(supply);

            if (canComputeCap) {
              currentMC = priceUsd * supply;
            } else if (pair.marketCap) {
              currentMC = parseFloat(pair.marketCap);
            } else if (pair.fdv) {
              currentMC = parseFloat(pair.fdv);
            }
            if (pair.priceChange?.h24 !== undefined) {
              priceChange24h = parseFloat(pair.priceChange.h24);
            }
            if (pair.info?.imageUrl) {
              if (!image) image = pair.info.imageUrl;
            }
          }
        }
      } catch (e) {
        console.warn(`Failed to fetch data for ${token.symbol}:`, e);
      }

      if (!image) {
        image = getTokenLogo(token.address) || '';
      }

      liveTokens.push({
        address: token.address,
        symbol,
        name: token.name,
        weight: token.weight || 0,
        market_cap: token.market_cap || 0,
        current_market_cap: currentMC,
        price_change_24h: priceChange24h,
        image: image || '',
      });
    }

    setTokensWithLiveData(liveTokens);
    setLastUpdated(new Date());
  }

  const currentTotalMC = tokensWithLiveData.reduce((sum, token) => {
    return sum + (token.current_market_cap * (token.weight / 100));
  }, 0);

  const listedTotalMC = etf?.market_cap_at_list || tokensWithLiveData.reduce((sum, token) => {
    return sum + (token.market_cap * (token.weight / 100));
  }, 0);

  const returnSinceListing = listedTotalMC > 0 && currentTotalMC > 0
    ? ((currentTotalMC - listedTotalMC) / listedTotalMC) * 100
    : 0;

  const return24h = tokensWithLiveData.reduce((sum, token) => {
    return sum + (token.price_change_24h * (token.weight / 100));
  }, 0);

  async function handleInvest() {
    if (!etf || !investAmount || parseFloat(investAmount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (!connected || !publicKey) {
      setError('Please connect your wallet first');
      return;
    }

    setError('');
    setSuccess('');
    resetTx();

    const toastNetwork = network === 'mainnet-beta' ? 'mainnet' : 'devnet';
    const toastId = addToast({
      type: 'etf_buy',
      status: 'pending',
      message: `Preparing ${investAmount} SOL purchase of ${etf.name}...`,
      network: toastNetwork,
    });

    try {
      const unsignedTxs = await preparePurchase({
        etfId: etf.id,
        solAmount: parseFloat(investAmount),
        creatorWallet: etf.creator,
        tokens: etf.tokens.map(t => ({
          address: t.address,
          symbol: t.symbol || 'UNKNOWN',
          weight: t.weight || 0,
        })),
        network: network,
      });

      if (!unsignedTxs) {
        updateToast(toastId, {
          status: 'error',
          message: txError || 'Failed to prepare transactions',
        });
        setError(txError || 'Failed to prepare transactions');
        return;
      }

      updateToast(toastId, {
        status: 'pending',
        message: 'Please sign the transactions in your wallet...',
      });

      const result = await executePurchase(unsignedTxs);

      if (result.success) {
        // Record the investment in the database
        try {
          await fetch('/api/investments/record', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              etfId: etf.id,
              userId: publicKey.toBase58(),
              solAmount: parseFloat(investAmount),
              tokens: tokensWithLiveData.map(t => ({
                address: t.address,
                actualMint: t.address,
                symbol: t.symbol || 'UNKNOWN',
                name: t.name,
                weight: t.weight || 0,
                market_cap: t.market_cap || 0,
                price_change_24h: t.price_change_24h || 0,
              })),
              signatures: result.signatures,
              network: network,
            }),
          });
          console.log('[ETF Purchase] Investment recorded in database');
        } catch (recordError) {
          console.error('[ETF Purchase] Failed to record investment:', recordError);
          // Don't fail the whole flow - tokens are already in wallet
        }

        updateToast(toastId, {
          status: 'success',
          message: `Successfully purchased ${investAmount} SOL of ${etf.name}!`,
          txSignature: result.signatures[0],
          swapSignatures: result.signatures,
        });

        setSuccess(`Successfully invested ${investAmount} SOL! Tokens are now in your wallet.`);
        setInvestAmount('');
        setTimeout(() => {
          onNavigate('portfolio');
        }, 2000);
      } else {
        updateToast(toastId, {
          status: 'error',
          message: result.error || 'Transaction failed',
        });
        setError(result.error || 'Transaction failed');
      }
    } catch (error: any) {
      console.error('Error investing:', error);
      updateToast(toastId, {
        status: 'error',
        message: error.message || 'Failed to invest',
      });
      setError(error.message || 'Failed to invest');
    }
  }

  async function copyToClipboard(text: string, type: string) {
    await navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  }

  async function handleDelete() {
    if (!etf || !publicKey) return;

    const confirmed = window.confirm(`Are you sure you want to delete "${etf.name}"? This cannot be undone.`);
    if (!confirmed) return;

    setDeleting(true);
    setError('');

    try {
      const response = await apiDelete<{ success?: boolean; error?: string }>(`/api/etfs/${etf.id}`, {
        userId: publicKey.toBase58(),
        network: network,
      });

      if (response && response.success) {
        onNavigate('listings');
      } else {
        const errorResponse = response as { error?: string };
        setError(errorResponse?.error || 'Failed to delete fund');
      }
    } catch (error: any) {
      console.error('Error deleting ETF:', error);
      setError(error.message || 'Failed to delete fund');
    } finally {
      setDeleting(false);
    }
  }

  const isCreator = connected && publicKey && etf?.creator === publicKey.toBase58();

  if (loading) {
    return (
      <div className="p-6">
        <button className="flex items-center gap-2 text-white/60 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Listings
        </button>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <SkeletonHeader />
            <SkeletonTokenList />
          </div>
          <div className="animate-pulse bg-[#0d0d14] rounded-2xl border border-white/5 p-6 h-64"></div>
        </div>
      </div>
    );
  }

  if (!etf) {
    return (
      <div className="p-6">
        <div className="bg-[#0d0d14] rounded-2xl border border-white/5 p-12 text-center">
          <h1 className="text-2xl mb-4">Fund Not Found</h1>
          <button
            onClick={() => onNavigate('listings')}
            className="px-6 py-3 rounded-lg bg-cyan-500 text-black font-semibold hover:bg-cyan-400 transition-all"
          >
            Back to Listings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <motion.button
        onClick={() => onNavigate('listings')}
        className="flex items-center gap-2 text-white/60 hover:text-white mb-6 transition-colors"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Listings
      </motion.button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* ETF Header */}
          <motion.div
            className="bg-[#0d0d14] rounded-2xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-semibold mb-2">{etf.name}</h1>
                <div className="flex items-center gap-4 text-sm text-white/60 flex-wrap">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    <span>Created by</span>
                    <button
                      onClick={() => copyToClipboard(etf.creator, 'creator')}
                      className="flex items-center gap-1 text-white bg-white/5 px-2 py-0.5 rounded hover:bg-white/10 transition-colors"
                    >
                      {shortenAddress(etf.creator, 6)}
                      {copied === 'creator' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>Contract:</span>
                    <button
                      onClick={() => copyToClipboard(etf.contract_address, 'contract')}
                      className="flex items-center gap-1 text-white bg-white/5 px-2 py-0.5 rounded hover:bg-white/10 transition-colors"
                    >
                      {shortenAddress(etf.contract_address, 8)}
                      {copied === 'contract' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                    <a
                      href={`https://solscan.io/account/${etf.contract_address}${network === 'devnet' ? '?cluster=devnet' : ''}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/40 hover:text-white/60 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-medium flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 animate-spin" style={{ animationDuration: '3s' }} />
                  LIVE
                </span>
                {lastUpdated && (
                  <span className="text-xs text-white/40">
                    {lastUpdated.toLocaleTimeString()}
                  </span>
                )}
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Listed MC</p>
                <p className="text-lg font-semibold">{formatMarketCap(listedTotalMC)}</p>
              </div>
              <div className="bg-black/20 rounded-lg border border-emerald-500/30 p-4">
                <p className="text-xs text-white/40 mb-1">Current MC</p>
                <p className="text-lg font-semibold">{formatMarketCap(currentTotalMC)}</p>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">24h Performance</p>
                <p className={`text-lg font-semibold flex items-center gap-1 ${return24h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {return24h >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {return24h >= 0 ? '+' : ''}{return24h.toFixed(2)}%
                </p>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Since Listing</p>
                <p className={`text-lg font-semibold flex items-center gap-1 ${returnSinceListing >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {returnSinceListing >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {returnSinceListing >= 0 ? '+' : ''}{returnSinceListing.toFixed(2)}%
                </p>
              </div>
            </div>

            {/* Creator actions */}
            {isCreator && (
              <div className="mt-4 pt-4 border-t border-white/5">
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-red-400 border border-red-500/30 hover:bg-red-500/10 transition-all disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  {deleting ? 'Deleting...' : 'Delete Fund'}
                </button>
              </div>
            )}
          </motion.div>

          {/* Token Composition */}
          <motion.div
            className="bg-[#0d0d14] rounded-2xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <h2 className="text-lg font-medium mb-4">Token Composition</h2>
            <div className="space-y-3">
              {tokensWithLiveData.length > 0 ? tokensWithLiveData.map((token, idx) => {
                const tokenReturnSinceListing = token.market_cap > 0
                  ? ((token.current_market_cap - token.market_cap) / token.market_cap) * 100
                  : 0;

                return (
                  <motion.div
                    key={idx}
                    className="bg-black/20 rounded-lg border border-white/5 p-4 hover:border-white/10 transition-all"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <TokenImage
                          src={token.image}
                          symbol={token.symbol}
                          name={token.name}
                          size="lg"
                        />
                        <div>
                          <p className="font-medium text-sm">{token.name || token.symbol}</p>
                          <p className="text-xs text-white/40">{token.symbol}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold">{token.weight.toFixed(1)}%</p>
                        <p className="text-xs text-white/40">{formatMarketCap(token.current_market_cap)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-xs">
                      <div>
                        <span className="text-white/40">24h: </span>
                        <span className={token.price_change_24h >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                          {token.price_change_24h >= 0 ? '+' : ''}{token.price_change_24h.toFixed(1)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-white/40">Listing: </span>
                        <span className={tokenReturnSinceListing >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                          {tokenReturnSinceListing >= 0 ? '+' : ''}{tokenReturnSinceListing.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              }) : etf.tokens.map((_, idx) => (
                <div key={idx} className="animate-pulse bg-black/20 rounded-lg border border-white/5 p-4 h-24"></div>
              ))}
            </div>

            {/* Tweet Embed */}
            {etf.tweet_url && (
              <div className="mt-6 pt-6 border-t border-white/5">
                <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
                  <Twitter className="w-4 h-4" />
                  Creator's Tweet
                </h3>
                <TweetEmbed tweetUrl={etf.tweet_url} />
              </div>
            )}
          </motion.div>

          {/* About */}
          <motion.div
            className="bg-[#0d0d14] rounded-2xl border border-white/5 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <h2 className="text-lg font-medium mb-4">About This Fund</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Tokens</p>
                <p className="text-sm font-medium">{etf.tokens.length}</p>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Listed On</p>
                <p className="text-sm font-medium">{new Date(etf.created_at).toLocaleDateString()}</p>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Network</p>
                <p className="text-sm font-medium">Solana {network === 'devnet' ? 'Devnet' : 'Mainnet'}</p>
              </div>
              <div className="bg-black/20 rounded-lg border border-white/5 p-4">
                <p className="text-xs text-white/40 mb-1">Fee Structure</p>
                <p className="text-sm font-medium">1% (0.5% + 0.5%)</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Invest Sidebar */}
        <div className="lg:col-span-1">
          <motion.div
            className="bg-[#0d0d14] rounded-2xl border border-white/5 p-6 sticky top-6"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
              <Wallet className="w-5 h-5" />
              Invest
            </h2>

            {!connected ? (
              <div className="text-center py-8">
                <p className="text-white/60 mb-4 text-sm">Connect your wallet to invest</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-white/60 mb-2">Amount (SOL)</label>
                  <input
                    type="number"
                    value={investAmount}
                    onChange={(e) => setInvestAmount(e.target.value)}
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="w-full px-4 py-2.5 rounded-lg bg-black/20 border border-white/5 text-white focus:outline-none focus:border-white/10 transition-all"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {['0.1', '0.5', '1'].map((amount) => (
                    <button
                      key={amount}
                      onClick={() => setInvestAmount(amount)}
                      className="py-2 rounded-lg bg-black/20 border border-white/5 text-xs hover:bg-white/5 hover:border-white/10 transition-all"
                    >
                      {amount} SOL
                    </button>
                  ))}
                </div>

                {network === 'devnet' && (
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3 flex gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-orange-200">
                      <strong>Devnet Mode:</strong> Tokens will be substituted with devnet USDC for testing.
                    </p>
                  </div>
                )}

                {(error || txError) && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-200 text-sm">
                    {error || txError}
                  </div>
                )}

                {success && (
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-sm">
                    {success}
                  </div>
                )}

                {txLoading && currentStep && (
                  <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-200 text-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{currentStep}</span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-1.5">
                      <div
                        className="bg-cyan-500 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  onClick={handleInvest}
                  disabled={txLoading || !investAmount || parseFloat(investAmount) <= 0}
                  className={`w-full py-3 rounded-lg font-medium transition-all ${
                    txLoading || !investAmount || parseFloat(investAmount) <= 0
                      ? 'bg-white/10 text-white/40 cursor-not-allowed'
                      : 'bg-cyan-500 text-black hover:bg-cyan-400 font-semibold'
                  }`}
                >
                  {txLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing...
                    </span>
                  ) : 'Invest Now'}
                </button>

                <p className="text-xs text-white/40 text-center">
                  1% fee (0.5% creator + 0.5% platform) • Tokens go directly to your wallet
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
