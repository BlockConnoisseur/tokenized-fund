import { Search, Plus, ArrowUpDown, Star, TrendingUp, TrendingDown } from 'lucide-react'
import { useState, useEffect } from 'react'
import { motion } from 'motion/react'
import { apiGet } from '../lib/api'
import { getTokenLogo, tickerAvatarColor } from '../lib/tokenLogos'
import { assetToTokenInfo, heliusGetAssetBatch, normalizeTokenSupply } from '../lib/helius'
import { FundAvatar } from './ui/FundAvatar'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'
import { formatAddress } from '../lib/format'
import type { ETFsResponse, ETF } from '../types'
import { useNetwork } from '../contexts/NetworkContext'

const SORT_OPTIONS = [
	{ value: 'default', label: 'Default' },
	{ value: 'perf-high', label: 'Performance ↓' },
	{ value: 'perf-low', label: 'Performance ↑' },
	{ value: 'volume-high', label: 'Volume ↓' },
	{ value: 'volume-low', label: 'Volume ↑' },
	{ value: 'listing-high', label: 'Since Listing ↓' },
	{ value: 'listing-low', label: 'Since Listing ↑' },
] as const

function TokenImage({
	address,
	symbol,
	image,
}: {
	address: string
	symbol?: string
	image?: string
}) {
	const [currentSrc, setCurrentSrc] = useState<string | null>(null)
	const [tried, setTried] = useState(0)

	const imageSources = [
		image,
		getTokenLogo(address),
		`https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/${address}/logo.png`,
		`https://tokens.jup.ag/token/${address}/logo`,
	].filter(Boolean) as string[]

	useEffect(() => {
		if (imageSources[tried]) {
			setCurrentSrc(imageSources[tried])
		}
	}, [tried, address])

	const handleError = () => {
		if (tried < imageSources.length - 1) {
			setTried(t => t + 1)
		} else {
			setCurrentSrc(null)
		}
	}

	if (currentSrc) {
		return (
			<img
				src={currentSrc}
				alt={symbol || 'Token'}
				className="w-5 h-5 rounded-full object-cover"
				onError={handleError}
			/>
		)
	}

	return (
		<div
			className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-[#141517]"
			style={{ backgroundColor: tickerAvatarColor(symbol || address) }}
		>
			{symbol?.charAt(0) || '?'}
		</div>
	)
}

function formatWeight(weight: number): string {
	const pct = weight > 100 ? weight / 100 : weight
	return `${pct.toFixed(1)}%`
}

function CompositionPreview({
	tokens,
	tokenImages,
}: {
	tokens: ETF['tokens']
	tokenImages: Record<string, string>
}) {
	const shown = tokens.slice(0, 4)

	return (
		<div className="space-y-1">
			{shown.map((token, idx) => {
				const symbol = token.symbol || formatAddress(token.address)

				return (
					<button
						key={`${token.address}-${idx}`}
						type="button"
						onClick={(e) => {
							e.stopPropagation()
							navigator.clipboard.writeText(token.address)
						}}
						className="flex w-full items-center gap-2 rounded-md px-1 py-0.5 text-left hover:bg-mtf-bg-muted transition-colors"
						title={`${symbol} · ${formatAddress(token.address)} · click to copy`}
					>
						<TokenImage
							address={token.address}
							symbol={token.symbol}
							image={tokenImages[token.address] || token.image || token.pfp_url}
						/>
						<span className="min-w-0 flex-1 truncate text-xs font-medium text-mtf-text">
							{symbol}
						</span>
						<span className="shrink-0 text-xs tabular-nums text-mtf-text-muted">
							{formatWeight(token.weight || 0)}
						</span>
					</button>
				)
			})}
			{tokens.length > 4 && (
				<p className="px-1 text-[10px] text-mtf-text-subtle">
					+{tokens.length - 4} more
				</p>
			)}
		</div>
	)
}

function SkeletonCard() {
	return (
		<div className="animate-pulse mtf-card p-5">
			<div className="flex items-start justify-between mb-4">
				<div className="h-5 bg-mtf-bg-muted rounded w-1/2"></div>
				<div className="h-6 bg-mtf-bg-muted rounded w-16"></div>
			</div>
			<div className="grid grid-cols-2 gap-3 mb-4">
				<div className="h-16 bg-mtf-bg-subtle rounded-lg"></div>
				<div className="h-16 bg-mtf-bg-subtle rounded-lg"></div>
			</div>
			<div className="space-y-2 mb-4">
				<div className="h-6 bg-mtf-bg-muted rounded w-full"></div>
				<div className="h-6 bg-mtf-bg-muted rounded w-full"></div>
				<div className="h-6 bg-mtf-bg-muted rounded w-3/4"></div>
			</div>
			<div className="flex justify-between pt-3 border-t border-mtf-border">
				<div className="h-4 bg-mtf-bg-muted rounded w-20"></div>
				<div className="h-4 bg-mtf-bg-muted rounded w-24"></div>
			</div>
		</div>
	)
}

interface ListingsProps {
	onNavigate: (tab: string, data?: any) => void
}

function formatMarketCap(value: number): string {
	if (!value || isNaN(value) || !isFinite(value)) return '$0'
	if (value >= 1_000_000_000) {
		return `$${(value / 1_000_000_000).toFixed(2)}B`
	} else if (value >= 1_000_000) {
		return `$${(value / 1_000_000).toFixed(2)}M`
	} else if (value >= 1_000) {
		return `$${(value / 1_000).toFixed(1)}K`
	} else {
		return `$${value.toFixed(0)}`
	}
}

export function Listings({ onNavigate }: ListingsProps) {
	const { network, heliusRpcUrl } = useNetwork()
	const [activeFilter, setActiveFilter] = useState('all')
	const [searchQuery, setSearchQuery] = useState('')
	const [sortBy, setSortBy] = useState('default')
	const [favorites, setFavorites] = useState<string[]>([])
	const [etfs, setEtfs] = useState<ETF[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [currentPrices, setCurrentPrices] = useState<Record<string, number>>({})
	const [priceChanges24h, setPriceChanges24h] = useState<Record<string, number>>({})
	const [tokenImages, setTokenImages] = useState<Record<string, string>>({})
	const [tokenSupplies, setTokenSupplies] = useState<Record<string, number>>({})
	const [tokenSymbols, setTokenSymbols] = useState<Record<string, string>>({})

	useEffect(() => {
		fetchETFs()
	}, [activeFilter, network])

	useEffect(() => {
		if (etfs.length > 0) {
			fetchCurrentPricesAndImages()
			const interval = setInterval(() => {
				fetchCurrentPricesAndImages()
			}, 30000)
			return () => clearInterval(interval)
		}
	}, [etfs])

	useEffect(() => {
		const saved = localStorage.getItem('tf-favorites')
		if (saved) {
			setFavorites(JSON.parse(saved))
		}
	}, [])

	async function fetchETFs() {
		try {
			setLoading(true)
			setError(null)
			const data = await apiGet<ETFsResponse>(
				`/api/etfs?filter=${activeFilter}&network=${network}`
			)
			if (data.success) {
				setEtfs(data.etfs)
			} else {
				setEtfs([])
			}
		} catch (err: any) {
			console.error('Failed to fetch ETFs:', err)
			setError(err.message || 'Failed to load ETFs')
			setEtfs([])
		} finally {
			setLoading(false)
		}
	}

	async function fetchCurrentPricesAndImages() {
		const prices: Record<string, number> = {}
		const changes: Record<string, number> = {}
		const images: Record<string, string> = {}
		const supplies: Record<string, number> = {}
		const symbols: Record<string, string> = {}

		const allTokens = etfs.flatMap(etf => etf.tokens)
		const uniqueAddresses = [...new Set(allTokens.map(t => t.address))]
		const addressesToFetch = uniqueAddresses.slice(0, 30)

		if (heliusRpcUrl && addressesToFetch.length > 0) {
			try {
				const assets = await heliusGetAssetBatch(heliusRpcUrl, addressesToFetch)
				for (const asset of assets) {
					const info = assetToTokenInfo(asset)
					if (info.image) images[info.address] = info.image
					if (info.symbol) symbols[info.address] = info.symbol
					const uiSupply = normalizeTokenSupply(info)
					if (uiSupply) supplies[info.address] = uiSupply
				}
			} catch {
				// Ignore Helius failures and continue with DexScreener
			}
		}

		for (const address of addressesToFetch) {
			try {
				const response = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`)
				if (response.ok) {
					const data = await response.json()
					const pair = data.pairs?.[0]
					if (pair) {
						const supply = supplies[address] ?? tokenSupplies[address]
						const priceUsd = pair.priceUsd ? parseFloat(pair.priceUsd) : NaN
						const canComputeCap = isFinite(priceUsd) && supply && isFinite(supply)

						if (canComputeCap) {
							prices[address] = priceUsd * supply
						} else if (pair.marketCap) {
							prices[address] = parseFloat(pair.marketCap)
						} else if (pair.fdv) {
							prices[address] = parseFloat(pair.fdv)
						}
						if (pair.priceChange?.h24 !== undefined) {
							changes[address] = parseFloat(pair.priceChange.h24)
						}
						if (!images[address] && pair.info?.imageUrl) {
							images[address] = pair.info.imageUrl
						}
					}
				}
			} catch {
				// Ignore individual failures
			}
		}

		setCurrentPrices(prices)
		setPriceChanges24h(changes)
		setTokenImages(images)
		if (Object.keys(supplies).length > 0) {
			setTokenSupplies(prev => ({ ...prev, ...supplies }))
		}
		if (Object.keys(symbols).length > 0) {
			setTokenSymbols(prev => ({ ...prev, ...symbols }))
		}
	}

	function getCurrentMC(etf: ETF): number {
		if (!etf?.tokens?.length) return 0
		const result = etf.tokens.reduce((sum, token) => {
			const mc = currentPrices[token.address] || token.market_cap || 0
			const weight = token.weight || 0
			return sum + (mc * weight / 100)
		}, 0)
		return isNaN(result) ? 0 : result
	}

	function hasCurrentMC(etf: ETF): boolean {
		if (!etf?.tokens?.length) return false
		return etf.tokens.some(t => {
			const mc = currentPrices[t.address] || t.market_cap || 0
			return mc > 0
		})
	}

	function get24hReturn(etf: ETF): number {
		if (!etf?.tokens?.length) return 0
		const result = etf.tokens.reduce((sum, token) => {
			const change = priceChanges24h[token.address] || 0
			const weight = token.weight || 0
			return sum + (change * weight / 100)
		}, 0)
		return isNaN(result) ? 0 : result
	}

	function has24hReturn(etf: ETF): boolean {
		if (!etf?.tokens?.length) return false
		return etf.tokens.some(t => typeof priceChanges24h[t.address] === 'number')
	}

	function getReturnSinceListing(etf: ETF): number {
		const currentMC = getCurrentMC(etf)
		const listingMC = etf.market_cap_at_list || 0
		if (listingMC <= 0 || currentMC <= 0) return 0
		const returnPct = ((currentMC - listingMC) / listingMC) * 100
		return isNaN(returnPct) ? 0 : returnPct
	}

	function toggleFavorite(etfId: string) {
		setFavorites(prev => {
			const newFavorites = prev.includes(etfId)
				? prev.filter(id => id !== etfId)
				: [...prev, etfId]
			localStorage.setItem('tf-favorites', JSON.stringify(newFavorites))
			return newFavorites
		})
	}

	const filteredETFs = etfs.filter((etf) => {
		if (!searchQuery) return true
		return (
			etf.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
			etf.tokens.some(token =>
				token.symbol?.toLowerCase().includes(searchQuery.toLowerCase()) ||
				token.name?.toLowerCase().includes(searchQuery.toLowerCase())
			)
		)
	})

	const sortedETFs = [...filteredETFs].sort((a, b) => {
		switch (sortBy) {
			case 'perf-high':
				return get24hReturn(b) - get24hReturn(a)
			case 'perf-low':
				return get24hReturn(a) - get24hReturn(b)
			case 'volume-high':
				return getCurrentMC(b) - getCurrentMC(a)
			case 'volume-low':
				return getCurrentMC(a) - getCurrentMC(b)
			case 'listing-high':
				return getReturnSinceListing(b) - getReturnSinceListing(a)
			case 'listing-low':
				return getReturnSinceListing(a) - getReturnSinceListing(b)
			default:
				return 0
		}
	})

	function handleETFClick(etf: ETF) {
		onNavigate('etf-detail', { etfId: etf.id })
	}

	if (error) {
		return (
			<div className="p-6">
				<div className="bg-loss/10 border border-loss/20 rounded-xl p-6 text-center">
					<p className="text-loss mb-4">{error}</p>
					<button
						onClick={() => fetchETFs()}
						className="px-4 py-2 bg-loss/20 hover:bg-loss/30 rounded-full text-loss transition-all"
					>
						Retry
					</button>
				</div>
			</div>
		)
	}

	const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

	return (
		<div className="p-6 max-w-7xl mx-auto">
			<motion.div
				className="flex items-center justify-between mb-8"
				initial={{ opacity: 0, y: -14 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
			>
				<div>
					<p className="mtf-subtitle mb-1">Solana</p>
					<h1 className="text-3xl font-black tracking-tight text-mtf-text">Funds</h1>
				</div>
				<button
					onClick={() => onNavigate('list-new-etf')}
					className="mtf-btn-primary flex items-center gap-2 px-5 py-2.5 text-sm"
				>
					<Plus className="w-4 h-4" />
					Create Fund
				</button>
			</motion.div>

			<motion.div
				className="mb-5"
				initial={{ opacity: 0, y: -10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.4, delay: 0.07, ease: EASE_OUT_EXPO }}
			>
				<div className="relative max-w-sm">
					<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mtf-text-subtle" />
					<input
						type="text"
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						placeholder="Search funds or tokens..."
						className="mtf-input w-full rounded-full pl-9 pr-4 py-2.5 text-sm"
					/>
				</div>
			</motion.div>

			<motion.div
				className="flex items-center justify-between mb-6"
				initial={{ opacity: 0, y: -10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.4, delay: 0.12, ease: EASE_OUT_EXPO }}
			>
				<div className="flex items-center gap-1.5">
					{['all', 'kol', 'trending'].map(f => (
						<button
							key={f}
							onClick={() => setActiveFilter(f)}
							className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors capitalize ${
								activeFilter === f
									? 'bg-mtf-bg-muted text-mtf-text'
									: 'text-mtf-text-muted hover:text-mtf-text'
							}`}
						>
							{f}
						</button>
					))}
				</div>
				<div className="flex items-center gap-2">
					<ArrowUpDown className="h-3.5 w-3.5 text-mtf-text-subtle" />
					<Select value={sortBy} onValueChange={setSortBy}>
						<SelectTrigger size="sm" className="w-[168px] rounded-full">
							<SelectValue placeholder="Sort by" />
						</SelectTrigger>
						<SelectContent align="end">
							{SORT_OPTIONS.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</motion.div>

			{loading ? (
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
					{[0, 1, 2, 3, 4, 5].map(i => <SkeletonCard key={i} />)}
				</div>
			) : sortedETFs.length === 0 ? (
				<div className="text-center py-20">
					<div className="w-12 h-12 rounded-xl bg-mtf-bg-subtle border border-mtf-border flex items-center justify-center mx-auto mb-4">
						<Search className="w-5 h-5 text-mtf-text-subtle" />
					</div>
					<p className="text-mtf-text-muted font-medium mb-1">No funds found</p>
					<p className="text-xs text-mtf-text-subtle mb-5">Try a different filter or create the first fund on Solana mainnet</p>
					<button
						onClick={() => onNavigate('list-new-etf')}
						className="mtf-btn-primary px-4 py-2 text-sm inline-flex items-center gap-2"
					>
						<Plus className="w-4 h-4" />
						Create Fund
					</button>
				</div>
			) : (
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
					{sortedETFs.map((etf, index) => {
						const currentMC = getCurrentMC(etf)
						const return24h = get24hReturn(etf)
						const returnSinceListing = getReturnSinceListing(etf)
						const hasMC = hasCurrentMC(etf)
						const has24h = has24hReturn(etf)
						const hasSince = hasMC && (etf.market_cap_at_list || 0) > 0
						const isPos = return24h >= 0
						const isSincePos = returnSinceListing >= 0

						return (
							<motion.div
								key={etf.id}
								className="group relative mtf-card p-5 hover:border-mtf-accent cursor-pointer"
								onClick={() => handleETFClick(etf)}
								initial={{ opacity: 0, y: 16 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3), ease: EASE_OUT_EXPO }}
								style={{ transition: 'border-color 150ms, background-color 150ms' }}
							>
								<div className="absolute top-0 inset-x-8 h-px bg-gradient-to-r from-transparent via-mtf-accent/0 group-hover:via-mtf-accent/20 to-transparent" style={{ transition: 'opacity 200ms' }} />

								<button
									className="absolute top-4 right-4 p-1 rounded-md hover:bg-mtf-bg-muted transition-colors z-10"
									onClick={(e) => { e.stopPropagation(); toggleFavorite(etf.id) }}
								>
									<Star className={`w-3.5 h-3.5 transition-colors ${favorites.includes(etf.id) ? 'text-mtf-accent fill-mtf-accent' : 'text-mtf-text-subtle hover:text-mtf-text-muted'}`} />
								</button>

								<div className="flex items-start gap-2.5 mb-4 pr-6">
									<FundAvatar
										size={38}
										name={etf.name}
										tokens={etf.tokens.map((t) => ({
											address: t.address,
											symbol: t.symbol || tokenSymbols[t.address],
											image: tokenImages[t.address] || t.image || t.pfp_url,
										}))}
									/>
									<div className="flex-1 min-w-0">
										<h3 className="font-bold text-sm leading-tight truncate text-mtf-text">{etf.name}</h3>
									</div>
									<span className={`flex-shrink-0 flex items-center gap-0.5 text-xs font-bold tabular-nums ${isPos ? 'text-gain' : 'text-loss'}`}>
										{has24h ? (
											<>
												{isPos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
												{isPos ? '+' : ''}{return24h.toFixed(1)}%
											</>
										) : (
											<span className="text-mtf-text-subtle">-</span>
										)}
									</span>
								</div>

								<div className="grid grid-cols-2 gap-4 mb-4">
									<div>
										<p className="mtf-subtitle mb-1">Market Cap</p>
										<p className="text-sm font-bold text-mtf-text">{hasMC ? formatMarketCap(currentMC) : '-'}</p>
									</div>
									<div>
										<p className="mtf-subtitle mb-1">Since listing</p>
										{hasSince ? (
											<p className={`text-sm font-semibold ${isSincePos ? 'text-gain' : 'text-loss'}`}>
												{isSincePos ? '+' : ''}{returnSinceListing.toFixed(1)}%
											</p>
										) : (
											<p className="text-sm font-semibold text-mtf-text-subtle">-</p>
										)}
									</div>
								</div>

								<div className="mb-4">
									<p className="mtf-subtitle mb-2">Composition</p>
									<CompositionPreview tokens={etf.tokens} tokenImages={tokenImages} />
								</div>

								<div className="flex items-center justify-between pt-3 border-t border-mtf-border">
									<span className="text-[11px] text-mtf-text-subtle font-mono">{formatAddress(etf.creator)}</span>
									<span className="text-[11px] text-mtf-text-subtle">{new Date(etf.created_at).toLocaleDateString()}</span>
								</div>
							</motion.div>
						)
					})}
				</div>
			)}
		</div>
	)
}
