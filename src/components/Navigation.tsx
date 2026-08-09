import { useWallet } from '@solana/wallet-adapter-react'
import { useWalletModalUI } from '../contexts/WalletModalContext'
import { TokenCloud } from './ui/TokenCloud'

const XIcon = () => (
	<svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
		<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
	</svg>
)

interface NavigationProps {
	activeTab: string
	onTabChange: (tab: string, data?: unknown) => void
}

export function Navigation({ activeTab, onTabChange }: NavigationProps) {
	const { connected, publicKey } = useWallet()
	const { openConnect, openAccount } = useWalletModalUI()

	const truncateAddress = (address: string) => {
		return `${address.slice(0, 4)}...${address.slice(-4)}`
	}

	return (
		<nav className="border-b border-mtf-border bg-mtf-bg backdrop-blur-md">
			<div className="mx-auto max-w-7xl px-6 lg:px-8">
				<div className="flex h-16 items-center justify-between">
					<div className="flex items-center gap-12">
						<button
							type="button"
							onClick={() => onTabChange('dashboard')}
							className="flex items-center gap-2 text-xl tracking-tight text-mtf-text transition-opacity hover:opacity-80"
						>
							<TokenCloud size={40} />
							Dexora
						</button>

						<div className="hidden items-center gap-1 md:flex">
							{[
								'Dashboard',
								'List New ETF',
								'Listings',
								'Leaderboard',
								'Portfolio',
								'Rewards',
							].map((tab) => {
								const tabValue = tab.toLowerCase().replace(/ /g, '-')
								return (
									<button
										key={tab}
										type="button"
										onClick={() => onTabChange(tabValue)}
										className={`whitespace-nowrap rounded-lg px-4 py-2 transition-all ${
											activeTab === tabValue
												? 'bg-mtf-bg-muted text-mtf-text'
												: 'text-mtf-text-muted hover:bg-mtf-bg-subtle hover:text-mtf-text'
										}`}
									>
										{tab}
									</button>
								)
							})}
						</div>
					</div>

					<div className="flex items-center gap-4">
						<button
							type="button"
							onClick={() => (connected ? openAccount() : openConnect())}
							className="flex items-center gap-2 rounded-lg border border-mtf-border bg-mtf-bg-subtle px-4 py-2 text-sm font-medium text-mtf-text transition-all hover:bg-mtf-bg-muted"
						>
							{connected && publicKey ? (
								<>
									<span className="h-2 w-2 rounded-full bg-gain" />
									{truncateAddress(publicKey.toBase58())}
								</>
							) : (
								'Connect Wallet'
							)}
						</button>
						<a
							href="https://x.com/MTFSOL"
							target="_blank"
							rel="noopener noreferrer"
							className="rounded-lg border border-mtf-border p-2 text-mtf-text-muted transition-all hover:bg-mtf-bg-muted hover:text-mtf-text"
							title="Follow us on X"
						>
							<XIcon />
						</a>
						<button
							type="button"
							onClick={() => onTabChange('settings')}
							className={`rounded-lg border border-mtf-border px-4 py-2 transition-all ${
								activeTab === 'settings'
									? 'bg-mtf-bg-muted text-mtf-text'
									: 'text-mtf-text hover:bg-mtf-bg-subtle'
							}`}
						>
							Settings
						</button>
					</div>
				</div>
			</div>
		</nav>
	)
}
