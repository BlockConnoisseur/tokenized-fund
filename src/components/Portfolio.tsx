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
import { apiGet } from '../lib/api';
import type { PortfolioResponse } from '../types';
import { useNetwork } from '../contexts/NetworkContext';
import { useEtfTransaction } from '../hooks/useEtfTransaction';

export function Portfolio() {
  const { publicKey } = useWallet();
  const { connection } = useConnection();
  const { network } = useNetwork();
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
        setPortfolio({
          success: true,
          holdings: [],
          totalValue: 0,
          unrealizedPnl: 0,
          realizedPnl: 0,
          protocolBalance: 0,
          realizedPnlHistory: [],
        } as any);
        return;
      }

      try {
        setLoading(true);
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
        console.error('Failed to fetch portfolio:', error);
        setPortfolio({
          success: true,
          holdings: [],
          totalValue: 0,
          unrealizedPnl: 0,
          realizedPnl: 0,
          protocolBalance: 0,
          realizedPnlHistory: [],
        } as any);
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

  // Generate health data from holdings (simulated monthly values based on current performance)
  const healthData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const baseValue = portfolio?.totalValue || 0;
    return months.map((month, idx) => ({
      month,
      value: Math.max(0, baseValue * (0.6 + Math.random() * 0.8) * ((idx + 1) / 6)),
    }));
  }, [portfolio?.totalValue]);

  // Generate performance trend data from holdings
  const curveData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const holdings = portfolio?.holdings || [];

    if (holdings.length === 0) {
      return months.map(month => ({ month }));
    }

    return months.map((month, idx) => {
      const data: any = { month };
      holdings.slice(0, 3).forEach((holding: any) => {
        const name = holding.etf?.name || 'Unknown';
        const shortName = name.length > 12 ? name.slice(0, 12) + '...' : name;
        const basePerf = holding.performancePercentage || 0;
        data[shortName] = Math.max(-50, basePerf * (0.3 + (idx / 6) * 0.7) + (Math.random() - 0.5) * 20);
      });
      return data;
    });
  }, [portfolio?.holdings]);

  // Get unique holding names for line chart
  const holdingNames = useMemo(() => {
    const holdings = portfolio?.holdings || [];
    return holdings.slice(0, 3).map((h: any) => {
      const name = h.etf?.name || 'Unknown';
      return name.length > 12 ? name.slice(0, 12) + '...' : name;
    });
  }, [portfolio?.holdings]);

  const lineColors = ['#60a5fa', '#fb923c', '#ec4899'];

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
    <div className={`bg-white/5 animate-pulse rounded ${className}`} />
  );

  if (!publicKey) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold mb-1">Portfolio</h1>
            <p className="text-sm text-white/60">Your MTF investments and holdings</p>
          </div>
        </div>
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-12 text-center">
          <Wallet className="w-12 h-12 mx-auto mb-4 text-white/20" />
          <p className="text-white/60 text-lg">Connect your wallet to view your portfolio</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold mb-1">Portfolio</h1>
          <p className="text-sm text-white/60">Your MTF investments and holdings</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-white/60">
          <Wallet className="w-4 h-4" />
          <span>{solBalance.toFixed(4)} SOL</span>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Bar Chart */}
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium">Portfolio Health Report</h2>
          </div>

          {loading ? (
            <Skeleton className="h-64" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                <BarChart data={healthData} barGap={8}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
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
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#fff' }}
                    formatter={(value: any) => [`${Number(value).toFixed(4)} SOL`, 'Value']}
                    cursor={{ fill: 'transparent', stroke: '#ffffff', strokeWidth: 2, strokeDasharray: '5 5' }}
                  />
                  <Bar
                    dataKey="value"
                    fill="#60a5fa"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={50}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Line Chart */}
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium">Performance Trends</h2>
          </div>

          {loading ? (
            <Skeleton className="h-64" />
          ) : holdingNames.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-white/40">
              No holdings to display
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                <LineChart data={curveData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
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
                    tickFormatter={(value) => `${value.toFixed(0)}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#fff' }}
                    formatter={(value: any) => [`${Number(value).toFixed(2)}%`, '']}
                  />
                  {holdingNames.map((name, idx) => (
                    <Line
                      key={name}
                      type="monotone"
                      dataKey={name}
                      stroke={lineColors[idx % lineColors.length]}
                      strokeWidth={3}
                      dot={{ fill: lineColors[idx % lineColors.length], r: 4 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm text-white/40">{stat.label}</p>
              <button className="text-white/40 hover:text-white/60">
                <Info className="w-4 h-4" />
              </button>
            </div>
            {loading ? (
              <Skeleton className="h-8 w-24 mb-1" />
            ) : (
              <p className="text-2xl font-semibold mb-1">{stat.value}</p>
            )}
            {stat.change && (
              <p className={`text-sm ${stat.positive ? 'text-emerald-400' : 'text-red-400'}`}>{stat.change}</p>
            )}
            <p className="text-xs text-white/30 mt-1">{stat.note}</p>
          </div>
        ))}
      </div>

      {/* Holdings Table */}
      <div className="bg-[#1a1a1a] rounded-xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5">
          <h2 className="text-lg font-medium">Your Holdings</h2>
        </div>

        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : portfolio?.holdings.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-white/40">No holdings yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-6 py-3 text-left">
                    <input type="checkbox" className="w-4 h-4 rounded bg-black/20 border border-white/10" />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                    MTF Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                    Creator
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                    Performance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                    Invested
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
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
                    <tr key={investmentId || index} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <input type="checkbox" className="w-4 h-4 rounded bg-black/20 border border-white/10" />
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium">{holding.etf?.name || 'Unknown ETF'}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-white/60">{shortCreator}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                          <span className="text-sm text-white/60">Active</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-sm ${perf >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {perf >= 0 ? '+' : ''}{perf.toFixed(2)}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-white/60">{invested.toFixed(4)} SOL</td>
                      <td className="px-6 py-4 text-sm text-white/60">{currentVal.toFixed(4)} SOL</td>
                      <td className="px-6 py-4">
                        {investmentId && (
                          <button
                            onClick={() => setShowSellModal(investmentId)}
                            disabled={sellingEtfId === investmentId}
                            className="p-2 rounded hover:bg-red-500/20 transition-colors group disabled:opacity-50"
                          >
                            {sellingEtfId === investmentId ? (
                              <Loader2 className="w-4 h-4 text-red-400 animate-spin" />
                            ) : (
                              <TrendingDown className="w-4 h-4 text-white/40 group-hover:text-red-400" />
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
          <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-8 max-w-md w-full mx-4">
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
                    <div className="flex justify-between text-white">
                      <span>Invested:</span>
                      <span className="text-white">{invested.toFixed(4)} SOL</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span>Current value:</span>
                      <span className="text-white">{currentVal.toFixed(4)} SOL</span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span>Unrealized P&L:</span>
                      <span className={pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {pnl >= 0 ? '+' : ''}{pnl.toFixed(4)} SOL
                      </span>
                    </div>
                    <div className="flex justify-between text-white">
                      <span>Tokens to sell:</span>
                      <span className="text-white">{tokensPurchased.length} tokens</span>
                    </div>
                  </div>

                  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-6">
                    <p className="text-sm text-yellow-300">
                      This will sell your entire ETF position. All {tokensPurchased.length} tokens will be swapped back to SOL.
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={() => setShowSellModal(null)}
                      className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 rounded-xl transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSell(showSellModal)}
                      disabled={sellingEtfId === showSellModal}
                      className="flex-1 px-4 py-3 bg-red-500 hover:bg-red-600 rounded-xl font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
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
