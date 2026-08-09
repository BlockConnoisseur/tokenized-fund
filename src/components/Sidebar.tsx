import {
	LayoutDashboard,
	List,
	BarChart3,
	Briefcase,
	Gift,
	Settings,
	Plus,
	Wallet,
	Menu,
	X,
} from 'lucide-react'
import { useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { formatAddress } from '../lib/format'
import { useWalletModalUI } from '../contexts/WalletModalContext'
import { AppLogo } from './ui/app-logo'
import { ThemeToggle } from './ui/theme-toggle'
import { XLink } from './ui/x-icon'

interface SidebarProps {
	activeTab: string
	onTabChange: (tab: string) => void
}

const NAV_ITEMS = [
	{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
	{ id: 'listings', label: 'Funds', icon: List },
	{ id: 'leaderboard', label: 'Leaderboard', icon: BarChart3 },
	{ id: 'portfolio', label: 'Portfolio', icon: Briefcase },
	{ id: 'rewards', label: 'Rewards', icon: Gift },
] as const

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
	const { connected, publicKey } = useWallet()
	const { openConnect, openAccount } = useWalletModalUI()
	const [mobileOpen, setMobileOpen] = useState(false)

	const handleWalletClick = () => {
		if (connected) {
			openAccount()
		} else {
			openConnect()
		}
	}

	const navigate = (tab: string) => {
		onTabChange(tab)
		setMobileOpen(false)
	}

	const navLinkClass = (id: string) =>
		activeTab === id ? 'mtf-nav-link mtf-nav-link-active' : 'mtf-nav-link'

	return (
		<>
			<header className="sticky top-0 z-50 border-b border-mtf-border bg-mtf-bg">
				<div className="mx-auto flex min-h-[5rem] w-full max-w-[90rem] items-center gap-8 px-5 py-3.5 sm:px-8 lg:px-10">
					<button
						type="button"
						onClick={() => navigate('dashboard')}
						className="shrink-0"
						aria-label="Dexora home"
					>
						<AppLogo
							showWordmark
							className="h-9 w-9"
							wordmarkClassName="font-heading text-lg font-bold tracking-tight text-mtf-text"
						/>
					</button>

					<nav
						className="hidden min-w-0 flex-1 items-center justify-evenly lg:flex"
						aria-label="Main"
					>
						{NAV_ITEMS.map((item) => {
							const Icon = item.icon
							return (
								<button
									key={item.id}
									type="button"
									onClick={() => navigate(item.id)}
									className={navLinkClass(item.id)}
								>
									<Icon className="h-4 w-4 shrink-0" />
									{item.label}
								</button>
							)
						})}
					</nav>

					<div className="ml-auto flex shrink-0 items-center gap-5 lg:ml-0">
						<button
							type="button"
							onClick={() => navigate('list-new-etf')}
							className="mtf-btn-primary hidden px-5 py-2.5 text-sm sm:inline-flex"
						>
							<Plus className="h-4 w-4" />
							Create fund
						</button>

						<button
							type="button"
							onClick={handleWalletClick}
							className="inline-flex items-center gap-2 rounded-lg border border-mtf-border px-4 py-2.5 text-sm font-medium text-mtf-text hover:bg-mtf-bg-muted"
						>
							{connected && publicKey ? (
								<>
									<span className="h-2 w-2 rounded-full bg-gain" />
									<span className="hidden sm:inline">
										{formatAddress(publicKey.toBase58(), 4, 4)}
									</span>
									<span className="sm:hidden">Wallet</span>
								</>
							) : (
								<>
									<Wallet className="h-4 w-4" />
									Connect
								</>
							)}
						</button>

						<ThemeToggle className="hidden rounded-lg border border-mtf-border p-2.5 text-mtf-text-muted transition-colors hover:bg-mtf-bg-muted hover:text-mtf-text sm:inline-flex" />

						<XLink className="hidden rounded-lg border border-mtf-border p-2.5 text-mtf-text-muted transition-colors hover:bg-mtf-bg-muted hover:text-mtf-text sm:inline-flex" />

						<button
							type="button"
							onClick={() => navigate('settings')}
							className={`hidden rounded-lg p-2.5 sm:inline-flex ${navLinkClass('settings')}`}
							aria-label="Settings"
						>
							<Settings className="h-4 w-4" />
						</button>

						<button
							type="button"
							className="inline-flex rounded-lg border border-mtf-border p-2.5 text-mtf-text lg:hidden"
							onClick={() => setMobileOpen((open) => !open)}
							aria-expanded={mobileOpen}
							aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
						>
							{mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
						</button>
					</div>
				</div>

				{mobileOpen && (
					<div className="border-t border-mtf-border bg-mtf-bg px-5 py-4 sm:px-8 lg:hidden">
						<nav className="flex flex-col gap-2" aria-label="Mobile">
							{NAV_ITEMS.map((item) => {
								const Icon = item.icon
								return (
									<button
										key={item.id}
										type="button"
										onClick={() => navigate(item.id)}
										className={navLinkClass(item.id)}
									>
										<Icon className="h-4 w-4 shrink-0" />
										{item.label}
									</button>
								)
							})}
							<button
								type="button"
								onClick={() => navigate('list-new-etf')}
								className={navLinkClass('list-new-etf')}
							>
								<Plus className="h-4 w-4 shrink-0" />
								Create fund
							</button>
							<button
								type="button"
								onClick={() => navigate('settings')}
								className={navLinkClass('settings')}
							>
								<Settings className="h-4 w-4 shrink-0" />
								Settings
							</button>
						</nav>
						<div className="mt-4 flex items-center justify-end gap-4 border-t border-mtf-border pt-4">
							<ThemeToggle />
						</div>
					</div>
				)}
			</header>
		</>
	)
}
