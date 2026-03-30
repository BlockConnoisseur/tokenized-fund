import { LayoutDashboard, List, Trophy, Briefcase, Gift, Settings, Plus } from 'lucide-react';
import mtfLogo from 'figma:asset/cfb50a924c5605a4a929a138cc1758a35b4d2cbd.png';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'list-new-etf', label: 'List New MTF', icon: Plus },
    { id: 'listings', label: 'Listings', icon: List },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'rewards', label: 'Rewards', icon: Gift },
  ];

  return (
    <div className="w-60 min-h-screen bg-[#0a0a0a] border-r border-white/10 flex flex-col">
      {/* Logo */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
            <img src={mtfLogo} alt="MTF Logo" className="w-full h-full object-contain" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-white">MTF</p>
            <p className="text-xs text-white/40">Meme Traded Fund</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <input
              type="text"
              placeholder="Search..."
              className="w-full px-3 py-2 pl-3 rounded-lg bg-black/20 border border-white/5 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-white/10 transition-all"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-white/20">⌘K</span>
          </div>
        </div>

        {/* Navigation */}
        <div className="space-y-0.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-sm ${
                  activeTab === item.id
                    ? 'bg-white/10 text-white'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Section */}
      <div className="p-3 border-t border-white/10 space-y-0.5">
        <button
          onClick={() => onTabChange('settings')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-sm ${
            activeTab === 'settings'
              ? 'bg-white/10 text-white'
              : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>
      </div>
    </div>
  );
}