import { Search, Bell, Wallet } from 'lucide-react';
import { Switch } from './ui/switch';
import { useState } from 'react';

export function TopBar() {
  const [isMainnet, setIsMainnet] = useState(false);

  return (
    <div className="h-14 bg-[#0a0a0a] border-b border-white/5 flex items-center justify-between px-6">
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            type="text"
            placeholder="Search MTFs..."
            className="w-full px-3 py-2 pl-10 rounded-lg bg-[#18181b] border border-white/5 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-white/10 transition-all"
          />
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        {/* Network Switch */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#18181b] border border-white/5">
          <span className={`text-xs ${!isMainnet ? 'text-white' : 'text-white/40'}`}>Devnet</span>
          <Switch 
            checked={isMainnet} 
            onCheckedChange={setIsMainnet}
          />
          <span className={`text-xs ${isMainnet ? 'text-white' : 'text-white/40'}`}>Mainnet</span>
        </div>

        <button className="w-8 h-8 rounded-lg bg-[#18181b] border border-white/5 flex items-center justify-center hover:bg-white/5 transition-all relative">
          <Bell className="w-4 h-4 text-white/60" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-pink-500"></span>
        </button>
        
        <button className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500 transition-all flex items-center gap-2">
          <Wallet className="w-4 h-4" />
          Connect Wallet
        </button>
      </div>
    </div>
  );
}