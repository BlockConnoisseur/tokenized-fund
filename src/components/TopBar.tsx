import { Search, Wallet } from 'lucide-react'
import { useWallet } from '@solana/wallet-adapter-react'
import { useWalletModalUI } from '../contexts/WalletModalContext'

export function TopBar() {
	const { connected, publicKey } = useWallet()
	const { openConnect, openAccount } = useWalletModalUI()

	const handleWalletClick = () => {
		if (connected) {
			openAccount()
		} else {
			openConnect()
		}
	}

	const shortenAddress = (address: string) => {
		return `${address.slice(0, 4)}...${address.slice(-4)}`
	}

	return (
		<div className="flex h-14 items-center justify-between border-b border-mtf-border bg-mtf-bg px-6">
			<div className="max-w-md flex-1">
				<div className="relative">
					<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mtf-text-subtle" />
					<input
						type="text"
						placeholder="Search funds..."
						className="mtf-input w-full py-2 pl-10 text-sm"
					/>
				</div>
			</div>

			<button
				type="button"
				onClick={handleWalletClick}
				className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm transition-all ${
					connected
						? 'border border-mtf-border bg-mtf-bg-subtle text-mtf-text hover:bg-mtf-bg-muted'
						: 'mtf-btn-primary'
				}`}
			>
				<Wallet className="h-4 w-4" />
				{connected && publicKey
					? shortenAddress(publicKey.toBase58())
					: 'Connect Wallet'}
			</button>
		</div>
	)
}
