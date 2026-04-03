'use client';

import * as React from 'react';
import { useState, useEffect, useMemo } from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  SortingState,
  getSortedRowModel,
} from '@tanstack/react-table';
import { ArrowUpDown, Wallet, ExternalLink } from 'lucide-react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { useNetwork } from '../contexts/NetworkContext';
import { apiGet } from '../lib/api';

interface Transaction {
  wallet: string;
  signature: string;
  amount: number;
  date: string;
  etfName?: string;
  etfId?: string;
  paidOut?: boolean;
}

interface RewardsResponse {
  success: boolean;
  transactions: Transaction[];
  totalFees: number;
  unclaimedFees: number;
}

type RewardTransaction = {
  id: string;
  mtfName: string;
  txid: string;
  txidFull: string;
  amount: string;
  amountValue: number;
};

// Get explorer URL based on network
const getExplorerUrl = (signature: string, network: string) => {
  const cluster = network === 'mainnet-beta' ? '' : '?cluster=devnet';
  return `https://solscan.io/tx/${signature}${cluster}`;
};

export function Rewards() {
  const { network } = useNetwork();
  const { publicKey, connected } = useWallet();
  const { setVisible } = useWalletModal();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalFees, setTotalFees] = useState(0);
  const [unclaimedFees, setUnclaimedFees] = useState(0);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (connected && publicKey) {
      fetchRewards();
    } else {
      setTransactions([]);
      setTotalFees(0);
      setUnclaimedFees(0);
      setError(null);
      setLoading(false);
    }
  }, [connected, publicKey, network]);

  async function fetchRewards() {
    if (!publicKey) return;

    try {
      setLoading(true);
      setError(null);
      const data = await apiGet<RewardsResponse>(
        `/api/rewards?creator=${publicKey.toBase58()}&network=${network}`
      );

      if (data.success) {
        setTransactions(data.transactions);
        setTotalFees(data.totalFees);
        setUnclaimedFees(data.unclaimedFees);
      }
    } catch (error) {
      console.error('Failed to fetch rewards:', error);
      setError((error as any)?.message || 'Failed to load rewards');
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }

  // Transform API data to table format
  const tableData: RewardTransaction[] = useMemo(() => {
    return transactions.map((tx, index) => ({
      id: String(index + 1),
      mtfName: tx.etfName || 'Unknown Fund',
      txid: tx.signature ? `${tx.signature.slice(0, 10)}...` : '-',
      txidFull: tx.signature || '',
      amount: `+${tx.amount.toFixed(4)} SOL`,
      amountValue: tx.amount,
    }));
  }, [transactions]);

  const columns: ColumnDef<RewardTransaction>[] = [
    {
      accessorKey: 'mtfName',
      header: ({ column }) => {
        return (
          <button
            className="flex items-center gap-2 hover:text-white/80 transition-colors"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Fund Name
            <ArrowUpDown className="h-4 w-4" />
          </button>
        );
      },
      cell: ({ row }) => <div className="font-medium">{row.getValue('mtfName')}</div>,
    },
    {
      accessorKey: 'txid',
      header: 'Transaction ID',
      cell: ({ row }) => {
        const txid = row.getValue('txid') as string;
        const txidFull = row.original.txidFull;

        if (!txidFull) {
          return <span className="text-white/40">-</span>;
        }

        return (
          <a
            href={getExplorerUrl(txidFull, network)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-sm text-white/60 hover:text-emerald-400 transition-colors flex items-center gap-1"
          >
            {txid}
            <ExternalLink className="w-3 h-3" />
          </a>
        );
      },
    },
    {
      accessorKey: 'amountValue',
      header: ({ column }) => {
        return (
          <button
            className="flex items-center gap-2 hover:text-white/80 transition-colors"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Amount
            <ArrowUpDown className="h-4 w-4" />
          </button>
        );
      },
      cell: ({ row }) => (
        <div className="text-emerald-400 font-medium">{row.original.amount}</div>
      ),
    },
  ];

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  });

  // Calculate stats
  const totalInvestors = new Set(transactions.map(tx => tx.wallet)).size;

  // Skeleton component
  const Skeleton = ({ className }: { className?: string }) => (
    <div className={`bg-white/5 animate-pulse rounded ${className}`} />
  );

  if (!connected) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold mb-1">Rewards</h1>
          <p className="text-sm text-white/60">
            Track your earnings from fund creation and trading fees
          </p>
        </div>
        <div className="bg-[#0d0d14] rounded-2xl border border-white/[0.06] p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center mx-auto mb-5">
            <Wallet className="w-6 h-6 text-white/25" />
          </div>
          <p className="text-white/70 text-lg font-bold mb-1">Connect wallet</p>
          <p className="text-xs text-white/30 mb-6">Claim creation fees and track payouts</p>
          <button
            onClick={() => setVisible(true)}
            className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-black text-sm font-bold"
            style={{ transition: 'transform 100ms, background-color 150ms', boxShadow: '0 0 24px rgba(34,211,238,0.2)' }}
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
      <div className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 mb-1">Tokenized Fund</p>
        <h1 className="text-3xl font-black tracking-tight">Rewards</h1>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-[#0d0d14] rounded-2xl border border-white/5 p-6">
          <p className="text-sm text-white/40 mb-2">Total Earnings</p>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <p className="text-2xl font-semibold text-emerald-400">
              {totalFees.toFixed(4)} SOL
            </p>
          )}
        </div>
        <div className="bg-[#0d0d14] rounded-2xl border border-white/5 p-6">
          <p className="text-sm text-white/40 mb-2">Unclaimed</p>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <p className="text-2xl font-semibold">
              {unclaimedFees.toFixed(4)} SOL
            </p>
          )}
        </div>
        <div className="bg-[#0d0d14] rounded-2xl border border-white/5 p-6">
          <p className="text-sm text-white/40 mb-2">Total Investors</p>
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <p className="text-2xl font-semibold">{totalInvestors}</p>
          )}
        </div>
        <div className="bg-[#0d0d14] rounded-2xl border border-white/5 p-6">
          <p className="text-sm text-white/40 mb-2">Transactions</p>
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <p className="text-2xl font-semibold">{transactions.length}</p>
          )}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-[#0d0d14] rounded-2xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5">
          <h2 className="text-base font-bold">Fee Transactions</h2>
        </div>

        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id} className="border-b border-white/5">
                    {headerGroup.headers.map((header) => {
                      return (
                        <th
                          key={header.id}
                          className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider"
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-6 py-4 text-sm">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length} className="h-24 text-center text-white/40">
                      No fee transactions yet. Create a fund and earn 0.5% on every purchase!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
