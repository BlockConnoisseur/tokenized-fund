import { Search, Wallet } from 'lucide-react';
import { Switch } from './ui/switch';
import { useNetwork } from '../contexts/NetworkContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { useState } from 'react';
import { WalletModal } from './WalletModal';

export function TopBar() {
  const { network, setNetwork } = useNetwork();
  const { connected, publicKey } = useWallet();
  const { setVisible } = useWalletModal();
  const [showWalletModal, setShowWalletModal] = useState(false);

  const isMainnet = network === 'mainnet-beta';

  const handleNetworkChange = (checked: boolean) => {
    setNetwork(checked ? 'mainnet-beta' : 'devnet');
  };

  const handleWalletClick = () => {
    if (connected) {
      setShowWalletModal(true);
    } else {
      setVisible(true);
    }
  };

  const shortenAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  return (
    <>
      <div className="h-14 bg-[#0a0a0a] border-b border-white/5 flex items-center justify-between px-6">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input
              type="text"
              placeholder="Search funds..."
              className="w-full px-3 py-2 pl-10 rounded-lg bg-[#18181b] border border-white/5 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-cyan-500/30 transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Network Switch */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#18181b] border border-white/5">
            <span className={`text-xs ${!isMainnet ? 'text-white' : 'text-white/40'}`}>Devnet</span>
            <Switch
              checked={isMainnet}
              onCheckedChange={handleNetworkChange}
            />
            <span className={`text-xs ${isMainnet ? 'text-white' : 'text-white/40'}`}>Mainnet</span>
          </div>

          <button
            onClick={handleWalletClick}
            className={`px-4 py-2 rounded-lg text-white text-sm transition-all flex items-center gap-2 ${
              connected
                ? 'bg-[#18181b] border border-white/10 hover:bg-white/5'
                : 'bg-cyan-500 hover:bg-cyan-400 text-black font-medium'
            }`}
          >
            <Wallet className="w-4 h-4" />
            {connected && publicKey
              ? shortenAddress(publicKey.toBase58())
              : 'Connect Wallet'
            }
          </button>
        </div>
      </div>

      {/* Wallet Modal */}
      {showWalletModal && connected && (
        <WalletModal
          isOpen={showWalletModal}
          onClose={() => setShowWalletModal(false)}
        />
      )}
    </>
  );
}
