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
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalFees, setTotalFees] = useState(0);
  const [unclaimedFees, setUnclaimedFees] = useState(0);
  const [sorting, setSorting] = React.useState<SortingState>([]);

  useEffect(() => {
    if (connected && publicKey) {
      fetchRewards();
    } else {
      setTransactions([]);
      setTotalFees(0);
      setUnclaimedFees(0);
      setLoading(false);
    }
  }, [connected, publicKey, network]);

  async function fetchRewards() {
    if (!publicKey) return;

    try {
      setLoading(true);
      const data = await apiGet<RewardsResponse>(
        `/api/rewards?creator=${publicKey.toBase58()}&network=${network}`,
        { success: true, transactions: [], totalFees: 0, unclaimedFees: 0 }
      );

      if (data.success) {
        setTransactions(data.transactions);
        setTotalFees(data.totalFees);
        setUnclaimedFees(data.unclaimedFees);
      }
    } catch (error) {
      console.error('Failed to fetch rewards:', error);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }

  // Transform API data to table format
  const tableData: RewardTransaction[] = useMemo(() => {
    return transactions.map((tx, index) => ({
      id: String(index + 1),
      mtfName: tx.etfName || 'Unknown MTF',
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
            MTF Name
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
            Track your earnings from MTF creation and trading fees
          </p>
        </div>
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-12 text-center">
          <Wallet className="w-12 h-12 mx-auto mb-4 text-white/20" />
          <p className="text-white/60 text-lg">Connect your wallet to view your rewards</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold mb-1">Rewards</h1>
        <p className="text-sm text-white/60">
          Track your earnings from MTF creation and trading fees
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <p className="text-sm text-white/40 mb-2">Total Earnings</p>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <p className="text-2xl font-semibold text-emerald-400">
              {totalFees.toFixed(4)} SOL
            </p>
          )}
        </div>
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <p className="text-sm text-white/40 mb-2">Unclaimed</p>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <p className="text-2xl font-semibold">
              {unclaimedFees.toFixed(4)} SOL
            </p>
          )}
        </div>
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <p className="text-sm text-white/40 mb-2">Total Investors</p>
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <p className="text-2xl font-semibold">{totalInvestors}</p>
          )}
        </div>
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <p className="text-sm text-white/40 mb-2">Transactions</p>
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <p className="text-2xl font-semibold">{transactions.length}</p>
          )}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-[#1a1a1a] rounded-xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5">
          <h2 className="text-lg font-medium">Fee Transactions</h2>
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
                      No fee transactions yet. Create an MTF and earn 0.5% on every purchase!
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
