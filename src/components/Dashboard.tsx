import { useState, useEffect } from 'react'
import { Plus, TrendingUp, TrendingDown, Activity } from 'lucide-react'
import { motion } from 'motion/react'
import {
	Area,
	AreaChart,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
} from 'recharts'
import { apiGet } from '../lib/api'
import { assetToTokenInfo, heliusGetAssetBatch } from '../lib/helius'
import { tickerAvatarColor, getTokenLogo } from '../lib/tokenLogos'
import { FundAvatar } from './ui/FundAvatar'
import type { ETF, ETFsResponse } from '../types'
import { useNetwork } from '../contexts/NetworkContext'
import { useChartTheme } from '../hooks/useChartTheme'

interface DashboardProps {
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

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

function SkeletonCard({ className = '' }: { className?: string }) {
	return (
		<div className={`animate-pulse mtf-card p-6 ${className}`}>
			<div className="flex items-center gap-2.5 mb-5">
				<div className="w-8 h-8 bg-mtf-bg-muted rounded-xl"></div>
				<div className="h-2.5 bg-mtf-bg-muted rounded w-24"></div>
			</div>
			<div className="h-12 bg-mtf-bg-muted rounded w-1/2 mb-4"></div>
			<div className="h-7 bg-mtf-bg-subtle rounded-full w-32"></div>
		</div>
	)
}

function SkeletonChart() {
	return (
		<div className="animate-pulse mtf-card p-6">
			<div className="h-3 bg-mtf-bg-muted rounded w-1/4 mb-8"></div>
			<div className="h-56 bg-mtf-bg-subtle rounded-xl"></div>
		</div>
	)
}

function TokenStack({ tokens }: { tokens: Array<{ symbol?: string; address: string; image?: string }> }) {
	const shown = tokens.slice(0, 4)
	return (
		<div className="flex -space-x-1.5">
			{shown.map((t, i) =>
				(t.image || getTokenLogo(t.address)) ? (
					<img
						key={i}
						src={t.image || getTokenLogo(t.address)!}
						alt={t.symbol}
						title={t.symbol}
						className="w-6 h-6 rounded-full border-2 border-mtf-bg object-cover"
						style={{ zIndex: shown.length - i }}
					/>
				) : (
					<div
						key={i}
						title={t.symbol}
						className="w-6 h-6 rounded-full border-2 border-mtf-bg flex items-center justify-center text-[9px] font-bold text-[#141517]"
						style={{ zIndex: shown.length - i, backgroundColor: tickerAvatarColor(t.symbol || t.address) }}
					>
						{t.symbol?.charAt(0) ?? '?'}
					</div>
				)
			)}
			{tokens.length > 4 && (
				<div className="w-6 h-6 rounded-full bg-mtf-bg-muted border-2 border-mtf-bg flex items-center justify-center text-[9px] text-mtf-text-subtle">
					+{tokens.length - 4}
				</div>
			)}
		</div>
	)
}

export function Dashboard({ onNavigate }: DashboardProps) {
	const { network, heliusRpcUrl } = useNetwork()
	const chart = useChartTheme()
	const [etfs, setEtfs] = useState<ETF[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [priceChanges24h, setPriceChanges24h] = useState<Record<string, number>>({})
	const [volumeHistory, setVolumeHistory] = useState<{ month: string; value: number }[]>([])
	const [tokenImages, setTokenImages] = useState<Record<string, string>>({})
	const [tokenSymbols, setTokenSymbols] = useState<Record<string, string>>({})

	useEffect(() => { fetchData() }, [network])
	useEffect(() => { if (etfs.length > 0) fetchCurrentPrices() }, [etfs])

	async function fetchData() {
		try {
			setLoading(true)
			setError(null)
			const response = await apiGet<ETFsResponse>(
				`/api/etfs?limit=50&network=${network}`
			)
			if (response.success && response.etfs) {
				setEtfs(response.etfs)
				generateVolumeHistory(response.etfs)
			} else {
				setEtfs([])
			}
		} catch (err: any) {
			console.error('Failed to fetch dashboard data:', err)
			setError(err.message || 'Failed to load data')
			setEtfs([])
		} finally {
			setLoading(false)
		}
	}

	function generateVolumeHistory(etfList: ETF[]) {
		const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
		const monthlyVolume: Record<string, number> = {}
		etfList.forEach(etf => {
			const key = months[new Date(etf.created_at).getMonth()]
			monthlyVolume[key] = (monthlyVolume[key] || 0) + (etf.market_cap_at_list || 0)
		})
		const cur = new Date().getMonth()
		const last6: { month: string; value: number }[] = []
		for (let i = 5; i >= 0; i--) {
			const name = months[(cur - i + 12) % 12]
			last6.push({ month: name, value: monthlyVolume[name] || 0 })
		}
		setVolumeHistory(last6)
	}

	async function fetchCurrentPrices() {
		const changes: Record<string, number> = {}
		const addresses = [...new Set(etfs.flatMap(e => e.tokens).map(t => t.address))].slice(0, 20)

		if (heliusRpcUrl && addresses.length > 0) {
			try {
				const assets = await heliusGetAssetBatch(heliusRpcUrl, addresses)
				const imgs: Record<string, string> = {}
				const syms: Record<string, string> = {}
				for (const asset of assets) {
					const info = assetToTokenInfo(asset)
					if (info.image) imgs[info.address] = info.image
					if (info.symbol) syms[info.address] = info.symbol
				}
				setTokenImages(prev => ({ ...prev, ...imgs }))
				if (Object.keys(syms).length > 0) setTokenSymbols(prev => ({ ...prev, ...syms }))
			} catch {}
		}

		for (const address of addresses) {
			try {
				const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`)
				if (res.ok) {
					const data = await res.json()
					const h24 = data.pairs?.[0]?.priceChange?.h24
					if (h24 !== undefined) changes[address] = parseFloat(h24)
				}
			} catch {}
		}
		setPriceChanges24h(changes)
	}

	const stats = {
		totalListedMarketCap: etfs.reduce((s, e) => s + (e.market_cap_at_list || 0), 0),
		totalETFs: etfs.length,
		avgPerformance: Object.values(priceChanges24h).length > 0
			? Object.values(priceChanges24h).reduce((a, b) => a + b, 0) / Object.values(priceChanges24h).length
			: 0,
	}

	function get24hReturn(etf: ETF): number {
		if (!etf?.tokens?.length) return 0
		const r = etf.tokens.reduce((s, t) => s + ((priceChanges24h[t.address] || 0) * (t.weight || 0) / 100), 0)
		return isNaN(r) ? 0 : r
	}

	const isAvgPos = stats.avgPerformance >= 0

	const statCards = [
		{
			label: 'Listed Market Cap',
			value: formatMarketCap(stats.totalListedMarketCap),
			labelColor: 'text-mtf-text-muted',
		},
		{
			label: 'Active Funds',
			value: String(stats.totalETFs),
			labelColor: 'text-mtf-text-muted',
		},
		{
			label: 'Creators',
			value: String(new Set(etfs.map(e => e.creator)).size),
			labelColor: 'text-mtf-text-muted',
		},
		{
			label: 'Avg Performance',
			value: `${isAvgPos ? '+' : ''}${stats.avgPerformance.toFixed(1)}%`,
			change: isAvgPos ? 'Bullish' : 'Bearish',
			changePos: isAvgPos,
			labelColor: isAvgPos ? 'text-gain/70' : 'text-loss/70',
		},
	]

	if (error) {
		return (
			<div className="p-6">
				<div className="bg-loss/10 border border-loss/20 rounded-xl p-6 text-center">
					<p className="text-loss mb-4">{error}</p>
					<button onClick={fetchData} className="px-4 py-2 bg-loss/20 hover:bg-loss/30 rounded-full text-loss transition-all">
						Retry
					</button>
				</div>
			</div>
		)
	}

	return (
		<div className="p-6 max-w-7xl mx-auto">
			<motion.div
				className="flex items-center justify-between mb-10"
				initial={{ opacity: 0, y: -14 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
			>
				<div>
					<p className="text-sm text-mtf-text-muted mb-1">
						Solana Mainnet
					</p>
					<h1 className="font-heading text-2xl font-bold tracking-tight text-mtf-text">Dashboard</h1>
					<p className="mt-1 text-sm text-mtf-text-muted">
						Weighted funds of tokenized stocks. Bought with SOL.
					</p>
				</div>
				<button
					onClick={() => onNavigate('list-new-etf')}
					className="mtf-btn-primary flex items-center gap-2 px-5 py-2.5 text-sm"
				>
					<Plus className="w-4 h-4" />
					Create Fund
				</button>
			</motion.div>

			{loading ? (
				<div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
					{[0, 1, 2, 3].map(i => <SkeletonCard key={i} />)}
				</div>
			) : (
				<div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
					{statCards.map((card, i) => (
						<motion.div
							key={card.label}
							className="relative mtf-card p-6 overflow-hidden"
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.5, delay: i * 0.07, ease: EASE_OUT_EXPO }}
						>
							<div className="mb-5">
								<p className={`mtf-subtitle leading-tight ${card.labelColor}`}>{card.label}</p>
							</div>
							<p className="text-5xl font-black tracking-tight leading-none mb-5 text-mtf-text">{card.value}</p>
							<div>
								{card.change ? (
									<span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
										card.changePos ? 'bg-gain/10 text-gain' : 'bg-loss/10 text-loss'
									}`}>
										{card.changePos ? '↑' : '↓'} {card.change}
									</span>
								) : (
									<span className="text-xs text-mtf-text-subtle">-</span>
								)}
							</div>
						</motion.div>
					))}
				</div>
			)}

			<div className="mb-10">
				{loading ? <SkeletonChart /> : (
					<motion.div
						className="mtf-card p-6"
						initial={{ opacity: 0, y: 18 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.5, delay: 0.3, ease: EASE_OUT_EXPO }}
					>
						<div className="flex items-start justify-between mb-8">
							<div>
								<p className="mtf-subtitle mb-2">Listed market cap</p>
								<div className="flex items-baseline gap-3">
									<span className="text-4xl font-black tracking-tight text-mtf-text">{formatMarketCap(stats.totalListedMarketCap)}</span>
								</div>
							</div>
							<div className="flex gap-8">
								{[
									{ label: 'Funds', val: String(stats.totalETFs), cls: 'text-mtf-accent' },
									{ label: 'Creators', val: String(new Set(etfs.map(e => e.creator)).size), cls: 'text-mtf-text' },
									{ label: 'Network', val: 'Mainnet', cls: 'text-mtf-text-muted' },
								].map(item => (
									<div key={item.label} className="text-right">
										<p className="mtf-subtitle mb-1">{item.label}</p>
										<p className={`text-sm font-bold ${item.cls}`}>{item.val}</p>
									</div>
								))}
							</div>
						</div>

						<div className="h-56">
							<ResponsiveContainer width="100%" height="100%">
								<AreaChart data={volumeHistory} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
									<defs>
										<linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
											<stop offset="0%" stopColor={chart.accent} stopOpacity={chart.gradientOpacity} />
											<stop offset="100%" stopColor={chart.accent} stopOpacity={0} />
										</linearGradient>
									</defs>
									<CartesianGrid strokeDasharray="2 6" stroke={chart.grid} vertical={false} />
									<XAxis dataKey="month" tick={{ fill: chart.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
									<YAxis tick={{ fill: chart.tick, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => formatMarketCap(v).replace('$', '')} width={38} />
									<Tooltip
										contentStyle={chart.tooltip}
										itemStyle={chart.tooltipItem}
										labelStyle={chart.tooltipItem}
										formatter={(v: any) => [formatMarketCap(v || 0), 'Volume']}
										cursor={{ stroke: chart.cursorStroke, strokeWidth: 1 }}
									/>
									<Area type="monotone" dataKey="value" stroke={chart.accent} strokeWidth={2.5} fill="url(#volGrad)" dot={false} activeDot={{ r: 5, fill: chart.accent, strokeWidth: 0 }} />
								</AreaChart>
							</ResponsiveContainer>
						</div>
					</motion.div>
				)}
			</div>

			<motion.div
				initial={{ opacity: 0, y: 18 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, delay: 0.4, ease: EASE_OUT_EXPO }}
			>
				<div className="flex items-end justify-between mb-5">
					<div>
						<p className="mtf-subtitle mb-1">Dexora funds</p>
						<h2 className="text-xl font-black tracking-tight text-mtf-text">Top Performers</h2>
					</div>
					<button onClick={() => onNavigate('listings')} className="flex items-center gap-1 text-xs font-semibold text-mtf-text transition-opacity hover:opacity-70">
						View all <span className="opacity-60">→</span>
					</button>
				</div>

				{loading ? (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
						{[0, 1, 2].map(i => <SkeletonCard key={i} />)}
					</div>
				) : etfs.length === 0 ? (
					<div className="text-center py-20 mtf-card">
						<div className="w-14 h-14 rounded-2xl bg-mtf-bg-subtle border border-mtf-border flex items-center justify-center mx-auto mb-4">
							<Activity className="w-6 h-6 text-mtf-text-subtle" />
						</div>
						<p className="text-mtf-text-muted font-bold mb-1">No funds listed yet</p>
						<p className="text-xs text-mtf-text-subtle mb-6">Be the first to create a fund on Solana mainnet</p>
						<button
							onClick={() => onNavigate('list-new-etf')}
							className="mtf-btn-primary px-5 py-2.5 text-sm"
						>
							Create First Fund
						</button>
					</div>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
						{etfs.slice(0, 6).map((etf, i) => {
							const ret = get24hReturn(etf)
							const pos = ret >= 0
							return (
								<motion.div
									key={etf.id}
									onClick={() => onNavigate('etf-detail', { etfId: etf.id })}
									className="group relative cursor-pointer rounded-2xl border border-mtf-border bg-mtf-bg p-5 shadow-sm transition-all hover:border-mtf-accent hover:shadow-md"
									initial={{ opacity: 0, y: 14 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.4, delay: 0.44 + i * 0.05, ease: EASE_OUT_EXPO }}
									style={{ transition: 'border-color 200ms, background-color 200ms' }}
								>
									<div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-mtf-bg-subtle flex items-center justify-center">
										<span className="text-[10px] font-bold text-mtf-text-subtle">#{i + 1}</span>
									</div>

									<div className="flex items-start gap-3 mb-5 pr-8">
										<FundAvatar
											size={40}
											name={etf.name}
											tokens={etf.tokens.map((t: any) => ({
												address: t.address,
												symbol: t.symbol || tokenSymbols[t.address],
												image: tokenImages[t.address] || t.image || t.pfp_url,
											}))}
										/>
										<div className="flex-1 min-w-0">
											<h3 className="font-bold text-sm leading-tight truncate text-mtf-text">{etf.name}</h3>
											<p className="text-[11px] text-mtf-text-subtle mt-0.5">{formatMarketCap(etf.market_cap_at_list)} listed</p>
										</div>
									</div>

									<div className="flex items-center justify-between">
										<TokenStack
											tokens={etf.tokens.map((t: any) => ({
												address: t.address,
												symbol: t.symbol || tokenSymbols[t.address],
												image: tokenImages[t.address] || t.image || t.pfp_url,
											}))}
										/>
										<span className={`flex items-center gap-1 text-xs font-bold tabular-nums px-2 py-1 rounded-full ${
											pos ? 'bg-gain/10 text-gain' : 'bg-loss/10 text-loss'
										}`}>
											{pos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
											{pos ? '+' : ''}{ret.toFixed(2)}%
										</span>
									</div>
								</motion.div>
							)
						})}
					</div>
				)}
			</motion.div>
		</div>
	)
}
