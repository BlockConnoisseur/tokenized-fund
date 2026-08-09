import { useMemo, useState } from 'react'
import { Input } from '../ui/input'
import type { AssetTab, LandingProps, PreviewAsset } from './types'
import {
	ETF_ASSETS,
	PREIPO_ASSETS,
	STOCK_ASSETS,
	TAB_HINTS,
	TOP_COIN_ASSETS,
} from './types'
import { SOL_LOGO_URL } from '../../lib/tokenLogos'

const TABS: { id: AssetTab; label: string }[] = [
	{ id: 'stocks', label: 'Stocks' },
	{ id: 'etfs', label: 'ETFs' },
	{ id: 'preipo', label: 'Pre-IPO' },
	{ id: 'coins', label: 'Coins' },
]

function SolLogo({ className }: { className?: string }) {
	return (
		<img
			src={SOL_LOGO_URL}
			alt=""
			className={className}
			loading="lazy"
		/>
	)
}

function AssetAvatar({ asset }: { asset: PreviewAsset }) {
	if (asset.logoUrl) {
		return (
			<img
				src={asset.logoUrl}
				alt=""
				className="h-9 w-9 rounded-full object-cover bg-mtf-bg-muted"
				loading="lazy"
			/>
		)
	}

	return (
		<div
			className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
			style={{ backgroundColor: asset.color ?? '#0f172a' }}
			aria-hidden
		>
			{asset.ticker.replace(/X$/i, '').slice(0, 2)}
		</div>
	)
}

function assetsForTab(tab: AssetTab): PreviewAsset[] {
	switch (tab) {
		case 'stocks':
			return STOCK_ASSETS
		case 'coins':
			return TOP_COIN_ASSETS
		case 'etfs':
			return ETF_ASSETS
		case 'preipo':
			return PREIPO_ASSETS
		default: {
			const _exhaustive: never = tab
			return _exhaustive
		}
	}
}

interface FundPreviewWidgetProps extends LandingProps {}

export function FundPreviewWidget({ onEnterApp }: FundPreviewWidgetProps) {
	const [activeTab, setActiveTab] = useState<AssetTab>('stocks')
	const [amount, setAmount] = useState('1')
	const [selectedTicker, setSelectedTicker] = useState(
		STOCK_ASSETS[0]?.ticker ?? 'APPLX',
	)

	const assets = useMemo((): PreviewAsset[] => assetsForTab(activeTab), [activeTab])

	const selectedAsset =
		assets.find((a) => a.ticker === selectedTicker) ?? assets[0]

	const handleTabChange = (tab: AssetTab) => {
		setActiveTab(tab)
		const nextAssets = assetsForTab(tab)
		setSelectedTicker(nextAssets[0]?.ticker ?? '')
	}

	return (
		<div className="mtf-card p-5 md:p-6">
			<div
				className="mb-4 flex gap-1 rounded-lg border border-mtf-border bg-mtf-bg-subtle p-1"
				role="tablist"
				aria-label="Asset type"
			>
				{TABS.map((tab) => (
					<button
						key={tab.id}
						type="button"
						role="tab"
						aria-selected={activeTab === tab.id}
						onClick={() => handleTabChange(tab.id)}
						className={`flex-1 rounded-md px-1.5 py-2 text-xs font-medium sm:px-3 sm:text-sm ${
							activeTab === tab.id
								? 'bg-mtf-bg text-mtf-text'
								: 'text-mtf-text-muted hover:text-mtf-text'
						}`}
					>
						{tab.label}
					</button>
				))}
			</div>

			<label className="mb-4 block">
				<span className="mb-1.5 block text-sm text-mtf-text-muted">Amount</span>
				<div className="relative">
					<SolLogo className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full object-cover" />
					<Input
						type="text"
						inputMode="decimal"
						value={amount}
						onChange={(e) => {
							const val = e.target.value.replace(/[^\d.]/g, '')
							setAmount(val)
						}}
						className="mtf-input h-11 pl-10 font-mono text-lg"
						aria-label="Investment amount in SOL"
					/>
				</div>
			</label>

			<div className="mb-4">
				<p className="mb-2 text-sm text-mtf-text-muted">
					{TAB_HINTS[activeTab]}
				</p>
				<div className="grid max-h-[220px] grid-cols-2 gap-2 overflow-y-auto">
					{assets.map((asset) => {
						const isSelected = asset.ticker === selectedTicker
						return (
							<button
								key={`${asset.mint ?? asset.ticker}-${asset.ticker}`}
								type="button"
								onClick={() => setSelectedTicker(asset.ticker)}
								className={`flex items-center gap-2 rounded-lg border p-2.5 text-left ${
									isSelected
										? 'border-mtf-accent bg-mtf-bg-muted'
										: 'border-mtf-border bg-mtf-bg hover:bg-mtf-bg-subtle'
								}`}
							>
								<AssetAvatar asset={asset} />
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm font-semibold text-mtf-text">
										{asset.name}
									</p>
									<p className="font-mono text-xs text-mtf-text-muted">
										{asset.ticker}
										{asset.category !== 'Stock' &&
										asset.category !== 'ETF' ? (
											<span className="text-mtf-text-subtle">
												{' '}
												· {asset.category}
											</span>
										) : null}
									</p>
								</div>
							</button>
						)
					})}
				</div>
			</div>

			<div className="mb-4 flex items-center justify-between rounded-lg bg-mtf-bg-subtle px-3 py-2 text-sm">
				<div>
					<p className="text-xs text-mtf-text-subtle">Amount</p>
					<p className="flex items-center gap-1.5 font-mono text-sm font-semibold text-mtf-text">
						<span>{amount || '0'}</span>
						<SolLogo className="h-4 w-4 rounded-full object-cover" />
						<span className="sr-only">SOL</span>
					</p>
				</div>
				<div className="text-right">
					<p className="text-xs text-mtf-text-subtle">Asset</p>
					<p className="font-mono text-sm font-semibold text-mtf-text">
						{selectedAsset?.ticker ?? '-'}
					</p>
				</div>
			</div>

			<button
				type="button"
				onClick={() => onEnterApp('list-new-etf')}
				className="mtf-btn-primary w-full"
			>
				Create a fund
			</button>
		</div>
	)
}
