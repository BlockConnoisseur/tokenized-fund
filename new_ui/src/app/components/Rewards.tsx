'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  SortingState,
  getSortedRowModel,
} from '@tanstack/react-table';
import { ArrowUpDown } from 'lucide-react';

type RewardTransaction = {
  id: string;
  mtfName: string;
  txid: string;
  amount: string;
};

const data: RewardTransaction[] = [
  {
    id: '1',
    mtfName: 'test',
    txid: '5KJqBVdxQN...',
    amount: '+0.125 SOL',
  },
  {
    id: '2',
    mtfName: 'test',
    txid: '3hxPk9Wm2t...',
    amount: '+0.089 SOL',
  },
  {
    id: '3',
    mtfName: 'test',
    txid: '7FzL4Qr8Nx...',
    amount: '+0.076 SOL',
  },
  {
    id: '4',
    mtfName: 'test',
    txid: '2TmV6Kc3Hj...',
    amount: '+0.054 SOL',
  },
  {
    id: '5',
    mtfName: 'test',
    txid: '9LpW1Xy5Rm...',
    amount: '+0.043 SOL',
  },
];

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
      return (
        <div className="font-mono text-sm text-white/60 hover:text-white transition-colors cursor-pointer">
          {txid}
        </div>
      );
    },
  },
  {
    accessorKey: 'amount',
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
      <div className="text-emerald-400 font-medium">{row.getValue('amount')}</div>
    ),
  },
];

export function Rewards() {
  const [sorting, setSorting] = React.useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  });

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold mb-1">Rewards</h1>
        <p className="text-sm text-white/60">
          Track your earnings from MTF creation and trading fees
        </p>
      </div>

      {/* Data Table */}
      <div className="bg-[#1a1a1a] rounded-xl border border-white/5 overflow-hidden">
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
                    No results.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}