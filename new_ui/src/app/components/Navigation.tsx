import { useState } from 'react';
import { WalletModal } from './WalletModal';

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function Navigation({ activeTab, onTabChange }: NavigationProps) {
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);

  return (
    <>
      <nav className="border-b border-white/10 bg-black/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-12">
              <h1 className="text-xl tracking-tight">MTF</h1>
              
              {/* Navigation Links */}
              <div className="hidden md:flex items-center gap-1">
                {['Dashboard', 'List New ETF', 'Listings', 'Leaderboard', 'Portfolio', 'Rewards'].map((tab) => {
                  const tabValue = tab.toLowerCase().replace(/ /g, '-');
                  return (
                    <button
                      key={tab}
                      onClick={() => onTabChange(tabValue)}
                      className={`px-4 py-2 rounded-lg transition-all ${
                        activeTab === tabValue
                          ? 'text-white bg-white/10'
                          : 'text-white/60 hover:text-white/80 hover:bg-white/5'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsWalletModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-transparent border border-white/20 hover:border-white/30 transition-all"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                <span className="text-sm">3K68...AZTC</span>
              </button>
              <button
                onClick={() => onTabChange('settings')}
                className={`px-4 py-2 rounded-lg transition-all ${
                  activeTab === 'settings'
                    ? 'text-white bg-white/10'
                    : 'text-white/60 hover:text-white/80 hover:bg-white/5'
                }`}
              >
                Settings
              </button>
            </div>
          </div>
        </div>
      </nav>

      <WalletModal isOpen={isWalletModalOpen} onClose={() => setIsWalletModalOpen(false)} />
    </>
  );
}