import { LayoutDashboard, List, BarChart3, Briefcase, Gift, Settings, Plus, Search, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { Switch } from './ui/switch';
import { useNetwork } from '../contexts/NetworkContext';
import { WalletModal } from './WalletModal';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const { connected, publicKey } = useWallet();
  const { setVisible } = useWalletModal();
  const { network, setNetwork } = useNetwork();
  const [showWalletModal, setShowWalletModal] = useState(false);
  const isMainnet = network === 'mainnet-beta';

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'listings', label: 'Listings', icon: List },
    { id: 'leaderboard', label: 'Leaderboard', icon: BarChart3 },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'rewards', label: 'Rewards', icon: Gift },
  ];

  const handleWalletClick = () => {
    if (connected) {
      setShowWalletModal(true);
    } else {
      setVisible(true);
    }
  };

  const shortenAddress = (address: string) => `${address.slice(0, 4)}...${address.slice(-4)}`;

  return (
    <>
      <header className="relative h-14 bg-[#06060b]/95 border-b border-white/[0.06] flex items-center px-5 gap-4 sticky top-0 z-50 backdrop-blur-xl">
        {/* Logo */}
        <button
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-2.5 flex-shrink-0 mr-1"
        >
          <div className="w-8 h-8 rounded-xl bg-black/30 border border-white/[0.08] flex items-center justify-center flex-shrink-0 overflow-hidden">
            <img src="/tf.png" alt="Tokenized Fund" className="w-full h-full object-cover" />
          </div>
          <div className="hidden sm:flex flex-col leading-none gap-0.5">
            <span className="text-xs font-black tracking-tight text-white">Tokenized</span>
            <span className="text-[10px] font-bold text-cyan-400 tracking-[0.2em] uppercase">Fund</span>
          </div>
        </button>

        <div className="h-5 w-px bg-white/5 hidden sm:block" />

        {/* Nav Links */}
        <nav className="flex items-center gap-0.5 flex-1 overflow-x-auto no-scrollbar">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap flex-shrink-0 ${
                  activeTab === item.id
                    ? 'bg-white/8 text-white'
                    : 'text-white/45 hover:text-white/80 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right side controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Search */}
          <div className="relative hidden md:block">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/25" />
            <input
              type="text"
              placeholder="Search funds..."
              className="w-40 pl-8 pr-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-white text-xs placeholder:text-white/25 focus:outline-none focus:border-cyan-500/30 focus:bg-white/8 transition-all"
            />
          </div>

          {/* Network Switch */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] flex-shrink-0">
            <span className={`text-xs transition-colors ${!isMainnet ? 'text-white' : 'text-white/30'}`}>Dev</span>
            <Switch
              checked={isMainnet}
              onCheckedChange={(checked) => setNetwork(checked ? 'mainnet-beta' : 'devnet')}
            />
            <span className={`text-xs transition-colors ${isMainnet ? 'text-white' : 'text-white/30'}`}>Main</span>
          </div>

          {/* Create Fund */}
          <button
            onClick={() => onTabChange('list-new-etf')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-black text-xs font-bold flex-shrink-0"
            style={{ transition: 'transform 100ms cubic-bezier(0.16,1,0.3,1), background-color 150ms' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:block">Create Fund</span>
          </button>

          {/* Wallet */}
          <button
            onClick={handleWalletClick}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-shrink-0 ${
              connected
                ? 'bg-white/[0.06] border border-white/[0.08] hover:bg-white/10 text-white'
                : 'bg-white/[0.04] border border-white/[0.06] hover:bg-white/8 text-white/50 hover:text-white'
            }`}
          >
            {connected && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />}
            {!connected && <Wallet className="w-3.5 h-3.5 flex-shrink-0" />}
            <span>{connected && publicKey ? shortenAddress(publicKey.toBase58()) : 'Connect'}</span>
          </button>

          {/* Settings */}
          <button
            onClick={() => onTabChange('settings')}
            className={`p-1.5 rounded-lg transition-all flex-shrink-0 ${
              activeTab === 'settings'
                ? 'bg-white/10 text-white'
                : 'text-white/35 hover:text-white hover:bg-white/5'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {showWalletModal && connected && (
        <WalletModal isOpen={showWalletModal} onClose={() => setShowWalletModal(false)} />
      )}
    </>
  );
}
