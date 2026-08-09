import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Info, MoreHorizontal, Loader2, TrendingDown, Wallet } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { useWalletModalUI } from '../contexts/WalletModalContext'
import { apiGet } from '../lib/api';
import type { PortfolioResponse } from '../types';
import { useNetwork } from '../contexts/NetworkContext'
import { useEtfTransaction } from '../hooks/useEtfTransaction'
import { useChartTheme } from '../hooks/useChartTheme'

export function Portfolio() {
  const { publicKey } = useWallet()
  const { connection } = useConnection()
  const { network } = useNetwork()
  const { openConnect } = useWalletModalUI()
  const chart = useChartTheme()
  const {
    isLoading: txLoading,
    currentStep,
    progress,
    error: txError,
    prepareSell,
    executeSell,
    reset: resetTx,
  } = useEtfTransaction();

  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [sellingEtfId, setSellingEtfId] = useState<string | null>(null);
  const [showSellModal, setShowSellModal] = useState<string | null>(null);
  const [solBalance, setSolBalance] = useState<number>(0);

  useEffect(() => {
    const fetchPortfolio = async () => {
      if (!publicKey) {
        setLoading(false);
        setPortfolio(null);
        return;
      }

      try {
        setLoading(true);
        const data = await apiGet<PortfolioResponse>(
          `/api/portfolio?userId=${publicKey.toBase58()}&network=${network}`
        );
        setPortfolio(data);
      } catch (error) {
        console.error('Failed to fetch portfolio:', error);
        setPortfolio(null);
      } finally {
        setLoading(false);
      }
    };

    fetchPortfolio();

    // Fetch on-chain SOL balance
    const fetchSolBalance = async () => {
      if (!publicKey || !connection) return;
      try {
        const balance = await connection.getBalance(publicKey);
        setSolBalance(balance / 1e9);
      } catch (e) {
        console.error('Error fetching SOL balance:', e);
      }
    };
    fetchSolBalance();
  }, [publicKey, network, connection]);

  const fetchPortfolioData = async () => {
    if (!publicKey) return;

    try {
      const data = await apiGet<PortfolioResponse>(
        `/api/portfolio?userId=${publicKey.toBase58()}&network=${network}`,
        {
          success: true,
          holdings: [],
          totalValue: 0,
          unrealizedPnl: 0,
          realizedPnl: 0,
          availableBalance: 0,
          realizedPnlHistory: [],
        }
      );
      setPortfolio(data);
    } catch (error) {
      console.error('Failed to refresh portfolio:', error);
    }
  };

  const handleSell = async (investmentId: string) => {
    if (!publicKey) return;

    // Find the holding to get token info
    const holding = portfolio?.holdings.find((h: any) => h.investmentId === investmentId);
    if (!holding) {
      alert('Investment not found');
      return;
    }

    const holdingAny = holding as any;
    const tokensPurchased = holdingAny.tokensPurchased || [];
    const creatorWallet = holding.etf?.creator || '';

    if (tokensPurchased.length === 0) {
      alert('No tokens found to sell');
      return;
    }

    setSellingEtfId(investmentId);
    resetTx();

    try {
      // Step 1: Prepare sell transactions (non-custodial)
      const sellTxs = await prepareSell({
        creatorWallet,
        tokens: tokensPurchased.map((t: any) => ({
          mint: t.actualMint || t.mint,
          amount: t.amount,
          symbol: t.symbol,
        })),
        network: network,
      });

      if (!sellTxs) {
        alert(txError || 'Failed to prepare sell transactions');
        return;
      }

      // Step 2: User signs and sends transactions
      const result = await executeSell(sellTxs);

      if (result.success) {
        const solReceived = sellTxs.totalExpectedSol;
        alert(`Successfully sold ETF position!\n\nExpected SOL: ~${solReceived.toFixed(4)} SOL\nTokens sold: ${tokensPurchased.length}\n\nSOL has been sent to your wallet.`);
        setShowSellModal(null);
        // Refresh portfolio and SOL balance
        await fetchPortfolioData();
        const newBalance = await connection.getBalance(publicKey);
        setSolBalance(newBalance / 1e9);
      } else {
        alert(`Sell failed: ${result.error || 'Transaction failed'}`);
      }
    } catch (error: any) {
      console.error('Sell error:', error);
      alert(`Error selling: ${error.message || 'Unknown error'}`);
    } finally {
      setSellingEtfId(null);
    }
  };

  const pnlSeries = useMemo(() => {
    const raw = portfolio?.realizedPnlHistory || [];
    return raw.slice(-24).map((p) => ({
      date: p.date,
      pnl: p.pnl,
    }));
  }, [portfolio?.realizedPnlHistory]);

  const chartData = useMemo(() => {
    if (!pnlSeries.length) return [];
    return pnlSeries.map((p) => ({
      label: new Date(p.date).toLocaleDateString(undefined, { month: 'short', day: '2-digit' }),
      pnl: p.pnl,
    }));
  }, [pnlSeries]);

  // Stats for the grid
  const totalInvested = (portfolio as any)?.totalInvested || 0;
  const totalProfit = portfolio?.unrealizedPnl || 0;
  const holdingsCount = portfolio?.holdings?.length || 0;

  const stats = [
    {
      label: 'Total Portfolio Value',
      value: loading ? '...' : `${(portfolio?.totalValue || 0).toFixed(4)} SOL`,
      change: `${totalProfit >= 0 ? '+' : ''}${totalProfit.toFixed(4)} SOL`,
      positive: totalProfit >= 0,
      note: 'unrealized P&L'
    },
    {
      label: 'Total Invested',
      value: loading ? '...' : `${totalInvested.toFixed(4)} SOL`,
      change: '',
      positive: true,
      note: 'across all positions'
    },
    {
      label: 'Realized P&L',
      value: loading ? '...' : `${(portfolio?.realizedPnl || 0).toFixed(4)} SOL`,
      change: `${(portfolio?.realizedPnl || 0) >= 0 ? '+' : ''}${((portfolio?.realizedPnl || 0) * 100 / Math.max(totalInvested, 0.0001)).toFixed(1)}%`,
      positive: (portfolio?.realizedPnl || 0) >= 0,
      note: 'from closed positions'
    },
    {
      label: 'Holdings',
      value: loading ? '...' : `${holdingsCount}`,
      change: '',
      positive: true,
      note: 'active positions'
    },
  ];

  // Skeleton loader component
  const Skeleton = ({ className }: { className?: string }) => (
    <div className={`bg-mtf-bg-muted animate-pulse rounded ${className}`} />
  );

  if (!publicKey) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold mb-1">Portfolio</h1>
            <p className="text-sm text-mtf-text-muted">Your Dexora investments and holdings</p>
          </div>
        </div>
        <div className="mtf-card p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-mtf-bg-muted border border-mtf-border flex items-center justify-center mx-auto mb-5">
            <Wallet className="w-6 h-6 text-mtf-text-subtle" />
          </div>
          <p className="text-mtf-text text-lg font-bold mb-1">Connect wallet</p>
          <p className="text-xs text-mtf-text-subtle mb-6">View holdings, performance, and fund positions</p>
          <button
            onClick={openConnect}
            className="mtf-btn-primary px-5 py-2.5 text-sm"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="mtf-subtitle mb-1">Solana</p>
          <h1 className="text-3xl font-black tracking-tight text-mtf-text">Portfolio</h1>
        </div>
        <div className="flex items-center gap-2 text-sm text-mtf-text-muted">
          <Wallet className="w-4 h-4" />
          <span>{solBalance.toFixed(4)} SOL</span>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Bar Chart */}
        <div className="mtf-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-mtf-text">Portfolio Health Report</h2>
          </div>

          {loading ? (
            <Skeleton className="h-64" />
          ) : chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-mtf-text-muted">No history yet</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                <BarChart data={chartData} barGap={8}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke={chart.axis}
                    tick={{ fill: chart.tick, fontSize: 12 }}
                    axisLine={{ stroke: chart.axis }}
                  />
                  <YAxis
                    stroke={chart.axis}
                    tick={{ fill: chart.tick, fontSize: 12 }}
                    axisLine={{ stroke: chart.axis }}
                  />
                  <Tooltip
                    contentStyle={chart.tooltip}
                    itemStyle={chart.tooltipItem}
                    formatter={(value: any) => [`${Number(value).toFixed(4)} SOL`, 'Value']}
                    cursor={{ fill: 'transparent', stroke: chart.cursorStroke, strokeWidth: 2, strokeDasharray: '5 5' }}
                  />
                  <Bar
                    dataKey="pnl"
                    fill="#22d3ee"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={50}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Line Chart */}
        <div className="mtf-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-mtf-text">Performance Trends</h2>
          </div>

          {loading ? (
            <Skeleton className="h-64" />
          ) : chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-mtf-text-muted">No history yet</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke={chart.axis}
                    tick={{ fill: chart.tick, fontSize: 12 }}
                    axisLine={{ stroke: chart.axis }}
                  />
                  <YAxis
                    stroke={chart.axis}
                    tick={{ fill: chart.tick, fontSize: 12 }}
                    axisLine={{ stroke: chart.axis }}
                    tickFormatter={(value) => `${Number(value).toFixed(2)}`}
                  />
                  <Tooltip
                    contentStyle={chart.tooltip}
                    itemStyle={chart.tooltipItem}
                    formatter={(value: any) => [`${Number(value).toFixed(4)} SOL`, 'P&L']}
                  />
                  <Line
                    type="monotone"
                    dataKey="pnl"
                    stroke={chart.accent}
                    strokeWidth={3}
                    dot={{ fill: chart.accent, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {stats.map((stat, index) => (
          <div key={index} className="mtf-card p-6">
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm text-mtf-text-muted">{stat.label}</p>
              <button className="text-mtf-text-muted hover:text-mtf-text">
                <Info className="w-4 h-4" />
              </button>
            </div>
            {loading ? (
              <Skeleton className="h-8 w-24 mb-1" />
            ) : (
              <p className="text-2xl font-semibold mb-1 text-mtf-text">{stat.value}</p>
            )}
            {stat.change && (
              <p className={`text-sm ${stat.positive ? 'text-gain' : 'text-loss'}`}>{stat.change}</p>
            )}
            <p className="text-xs text-mtf-text-subtle mt-1">{stat.note}</p>
          </div>
        ))}
      </div>

      {/* Holdings Table */}
      <div className="mtf-card overflow-hidden">
        <div className="px-6 py-4 border-b border-mtf-border">
          <h2 className="text-base font-bold">Your Holdings</h2>
        </div>

        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : portfolio?.holdings.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-mtf-text-muted">No holdings yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-mtf-border">
                  <th className="px-6 py-3 text-left">
                    <input type="checkbox" className="w-4 h-4 rounded bg-mtf-bg-subtle border border-mtf-border" />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-mtf-text-muted uppercase tracking-wider">
                    Fund Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-mtf-text-muted uppercase tracking-wider">
                    Creator
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-mtf-text-muted uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-mtf-text-muted uppercase tracking-wider">
                    Performance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-mtf-text-muted uppercase tracking-wider">
                    Invested
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-mtf-text-muted uppercase tracking-wider">
                    Current Value
                  </th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {portfolio?.holdings.map((holding, index) => {
                  const holdingAny = holding as any;
                  const investmentId = holdingAny.investmentId;
                  const invested = holdingAny.solInvested || 0;
                  const currentVal = holdingAny.currentValue || 0;
                  const perf = holdingAny.performancePercentage || 0;
                  const creator = holding.etf?.creator || '';
                  const shortCreator = creator ? `${creator.slice(0, 4)}...${creator.slice(-4)}` : 'Unknown';

                  return (
                    <tr key={investmentId || index} className="border-b border-mtf-border hover:bg-mtf-bg-muted transition-colors">
                      <td className="px-6 py-4">
                        <input type="checkbox" className="w-4 h-4 rounded bg-mtf-bg-subtle border border-mtf-border" />
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium">{holding.etf?.name || 'Unknown Fund'}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-mtf-text-muted">{shortCreator}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-gain"></div>
                          <span className="text-sm text-mtf-text-muted">Active</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-sm ${perf >= 0 ? 'text-gain' : 'text-loss'}`}>
                          {perf >= 0 ? '+' : ''}{perf.toFixed(2)}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-mtf-text-muted">{invested.toFixed(4)} SOL</td>
                      <td className="px-6 py-4 text-sm text-mtf-text-muted">{currentVal.toFixed(4)} SOL</td>
                      <td className="px-6 py-4">
                        {investmentId && (
                          <button
                            onClick={() => setShowSellModal(investmentId)}
                            disabled={sellingEtfId === investmentId}
                            className="p-2 rounded hover:bg-loss/20 transition-colors group disabled:opacity-50"
                          >
                            {sellingEtfId === investmentId ? (
                              <Loader2 className="w-4 h-4 text-loss animate-spin" />
                            ) : (
                              <TrendingDown className="w-4 h-4 text-mtf-text-muted group-hover:text-loss" />
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sell Modal */}
      {showSellModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-mtf-bg border border-mtf-border rounded-2xl p-8 max-w-md w-full mx-4">
            {(() => {
              const holding = portfolio?.holdings.find((h: any) => h.investmentId === showSellModal);
              const holdingAny = holding as any;
              const currentVal = holdingAny?.currentValue || 0;
              const invested = holdingAny?.solInvested || 0;
              const pnl = holdingAny?.unrealizedPnl || 0;
              const etfName = holding?.etf?.name || 'ETF';
              const tokensPurchased = holdingAny?.tokensPurchased || [];

              return (
                <>
                  <h3 className="text-2xl font-bold mb-6">Sell Entire {etfName} Position</h3>

                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between text-mtf-text">
                      <span>Invested:</span>
                      <span className="text-mtf-text">{invested.toFixed(4)} SOL</span>
                    </div>
                    <div className="flex justify-between text-mtf-text">
                      <span>Current value:</span>
                      <span className="text-mtf-text">{currentVal.toFixed(4)} SOL</span>
                    </div>
                    <div className="flex justify-between text-mtf-text">
                      <span>Unrealized P&L:</span>
                      <span className={pnl >= 0 ? 'text-gain' : 'text-loss'}>
                        {pnl >= 0 ? '+' : ''}{pnl.toFixed(4)} SOL
                      </span>
                    </div>
                    <div className="flex justify-between text-mtf-text">
                      <span>Tokens to sell:</span>
                      <span className="text-mtf-text">{tokensPurchased.length} tokens</span>
                    </div>
                  </div>

                  <div className="bg-yellow-500/10 border border-mtf-accent/30 rounded-lg p-3 mb-6">
                    <p className="text-sm text-mtf-accent">
                      This will sell your entire fund position. All {tokensPurchased.length} tokens will be swapped back to SOL.
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={() => setShowSellModal(null)}
                      className="flex-1 px-4 py-3 bg-mtf-bg-muted hover:bg-white/20 rounded-xl transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSell(showSellModal)}
                      disabled={sellingEtfId === showSellModal}
                      className="flex-1 px-4 py-3 bg-loss hover:bg-loss/90 text-white rounded-xl font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {sellingEtfId === showSellModal ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Selling...
                        </>
                      ) : (
                        <>
                          <TrendingDown className="w-4 h-4" />
                          Sell Position
                        </>
                      )}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
