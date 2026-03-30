import { X } from 'lucide-react';
import { useState } from 'react';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WalletModal({ isOpen, onClose }: WalletModalProps) {
  const [depositAmount, setDepositAmount] = useState('0.00');
  const [withdrawAmount, setWithdrawAmount] = useState('0.00');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end pt-20 pr-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-black border border-white/20 rounded-2xl w-full max-w-md shadow-2xl">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl">Wallet Balance</h2>
              <p className="text-3xl mt-2">19.9914 SOL</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/5 rounded-lg transition-all"
            >
              <X className="w-5 h-5 text-white/60" />
            </button>
          </div>

          {/* Protocol Balance */}
          <div className="pt-4 border-t border-white/10">
            <h3 className="text-lg">Protocol Balance</h3>
            <p className="text-2xl mt-1">0.0000 SOL</p>
          </div>

          {/* Deposit Section */}
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div>
              <label className="text-sm text-white/60">Deposit Amount (SOL)</label>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
                  placeholder="0.00"
                />
                <span className="text-white/60">SOL</span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-white/40">Wallet Balance</span>
                <span className="text-xs text-white/60">19.9914</span>
              </div>
            </div>
            <button className="w-full py-3 rounded-lg bg-white/5 border border-white/20 text-white/40 hover:bg-white/10 hover:text-white/60 transition-all">
              Deposit to Protocol
            </button>
          </div>

          {/* Withdraw Section */}
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div>
              <label className="text-sm text-white/60">Withdraw Amount (SOL)</label>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
                  placeholder="0.00"
                />
                <span className="text-white/60">SOL</span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-white/40">Current Balance</span>
                <span className="text-xs text-white/60">0.0000</span>
              </div>
            </div>
            <button className="w-full py-3 rounded-lg bg-white/5 border border-white/20 text-white/40 hover:bg-white/10 hover:text-white/60 transition-all">
              Withdraw to Wallet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
