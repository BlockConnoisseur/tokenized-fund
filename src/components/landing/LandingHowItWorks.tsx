import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import {
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	Line,
	LineChart,
	Pie,
	PieChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts'
import {
	Layers,
	LineChart as LineChartIcon,
	Loader2,
	PieChart as PieChartIcon,
	Wallet,
} from 'lucide-react'
import { useChartTheme } from '../../hooks/useChartTheme'
import { apiGet } from '../../lib/api'
import type { LandingProps } from './types'

const EASE = [0.16, 1, 0.3, 1] as const
const NETWORK = 'mainnet-beta'

interface LandingStats {
	success: boolean
	featured: {
		id: string
		name: string
		returnPercentage: number
		allocation: Array<{ name: string; value: number }>
		totalInvested: number
		investmentCount: number
	} | null
	returns: Array<{
		fund: string
		fullName: string
		id: string
		returnPct: number
	}>
	volumeByFund: Array<{
		fund: string
		fullName: string
		id: string
		vol: number
	}>
	feesOverTime: Array<{ label: string; earned: number }>
	totals: {
		fundCount: number
		totalInvestedSol: number
		totalCreatorFeesSol: number
	}
}

const EMPTY_STATS: LandingStats = {
	success: true,
	featured: null,
	returns: [],
	volumeByFund: [],
	feesOverTime: [],
	totals: {
		fundCount: 0,
		totalInvestedSol: 0,
		totalCreatorFeesSol: 0,
	},
}

const STEPS = [
	{
		icon: Layers,
		title: 'Pick your basket',
		body: 'Choose up to 10 tokenized stocks or equity ETFs and set weights in basis points.',
	},
	{
		icon: Wallet,
		title: 'Deploy on chain',
		body: 'Publish your stock fund on Solana. Investors buy shares with SOL in one flow.',
	},
	{
		icon: LineChartIcon,
		title: 'Track performance',
		body: 'Market cap, volume, and returns update as the underlying equities move.',
	},
	{
		icon: PieChartIcon,
		title: 'Earn on every trade',
		body: 'Creators receive 0.5% on each buy and sell, paid by the program.',
	},
] as const

function BentoCard({
	className = '',
	children,
	delay = 0,
}: {
	className?: string
	children: ReactNode
	delay?: number
}) {
	return (
		<motion.div
			className={`mtf-card overflow-hidden p-5 md:p-6 ${className}`}
			initial={{ opacity: 0, y: 20 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, margin: '-40px' }}
			transition={{ duration: 0.55, delay, ease: EASE }}
		>
			{children}
		</motion.div>
	)
}

function EmptyChart({ message }: { message: string }) {
	return (
		<div className="flex h-full min-h-[10rem] items-center justify-center rounded-xl border border-dashed border-mtf-border bg-mtf-bg-subtle px-4 text-center text-sm text-mtf-text-muted">
			{message}
		</div>
	)
}

function formatReturn(value: number): string {
	const sign = value > 0 ? '+' : ''
	return `${sign}${value.toFixed(1)}%`
}

export function LandingHowItWorks({ onEnterApp }: LandingProps) {
	const chart = useChartTheme()
	const [stats, setStats] = useState<LandingStats>(EMPTY_STATS)
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		let cancelled = false
		;(async () => {
			try {
				setLoading(true)
				const data = await apiGet<LandingStats>(
					`/api/landing/stats?network=${NETWORK}`,
					EMPTY_STATS,
				)
				if (!cancelled) setStats(data)
			} catch {
				if (!cancelled) setStats(EMPTY_STATS)
			} finally {
				if (!cancelled) setLoading(false)
			}
		})()
		return () => {
			cancelled = true
		}
	}, [])

	const allocation = (stats.featured?.allocation ?? []).map((item, i) => ({
		...item,
		color: chart.pieColors[i % chart.pieColors.length] ?? chart.accent,
	}))

	const featuredReturn = stats.featured?.returnPercentage ?? 0
	const returnTone =
		featuredReturn > 0
			? 'text-gain'
			: featuredReturn < 0
				? 'text-loss'
				: 'text-mtf-text'

	return (
		<section id="how-it-works" className="px-4 py-16 sm:px-6 md:py-24">
			<div className="mx-auto max-w-6xl">
				<motion.div
					className="mb-12 max-w-2xl"
					initial={{ opacity: 0, y: 16 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5, ease: EASE }}
				>
					<p className="mtf-subtitle mb-2">How it works</p>
					<h2 className="font-heading text-3xl font-bold tracking-tight text-mtf-text sm:text-4xl">
						From idea to on-chain fund in minutes
					</h2>
					<p className="mt-4 text-base text-mtf-text-muted">
						Create weighted baskets of tokenized stocks, let others invest with
						SOL, and earn fees on every trade. All non-custodial on Solana.
					</p>
					{!loading && stats.totals.fundCount > 0 ? (
						<p className="mt-3 text-sm text-mtf-text-subtle">
							Live mainnet · {stats.totals.fundCount} funds ·{' '}
							{stats.totals.totalInvestedSol.toFixed(2)} SOL invested ·{' '}
							{stats.totals.totalCreatorFeesSol.toFixed(3)} SOL creator fees
						</p>
					) : null}
				</motion.div>

				<div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
					<BentoCard className="md:col-span-8" delay={0.05}>
						<p className="mtf-subtitle mb-1">Fund performance</p>
						{loading ? (
							<div className="flex h-60 items-center justify-center text-mtf-text-muted">
								<Loader2 className="h-5 w-5 animate-spin" />
							</div>
						) : stats.featured ? (
							<>
								<h3 className={`font-heading text-lg font-bold ${returnTone}`}>
									{formatReturn(featuredReturn)} since listing
								</h3>
								<p className="mt-1 text-sm text-mtf-text-muted">
									{stats.featured.name}
									{stats.featured.allocation.length > 0
										? ` · ${stats.featured.allocation
												.slice(0, 4)
												.map((t) => t.name)
												.join(', ')}`
										: ''}
								</p>
								<div className="mt-5 h-52 sm:h-60">
									{stats.returns.length > 0 ? (
										<ResponsiveContainer width="100%" height="100%">
											<BarChart
												data={stats.returns}
												margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
											>
												<CartesianGrid
													strokeDasharray="2 6"
													stroke={chart.grid}
													vertical={false}
												/>
												<XAxis
													dataKey="fund"
													tick={{ fill: chart.tick, fontSize: 11 }}
													axisLine={false}
													tickLine={false}
												/>
												<YAxis
													tick={{ fill: chart.tick, fontSize: 11 }}
													axisLine={false}
													tickLine={false}
													width={36}
													tickFormatter={(v) => `${v}%`}
												/>
												<Tooltip
													contentStyle={chart.tooltip}
													itemStyle={chart.tooltipItem}
													labelStyle={chart.tooltipItem}
													formatter={(v, _n, item) => [
														`${Number(v).toFixed(2)}%`,
														item.payload.fullName || 'Return',
													]}
													cursor={{ fill: chart.cursorFill }}
												/>
												<Bar
													dataKey="returnPct"
													fill={chart.accent}
													radius={[6, 6, 0, 0]}
													maxBarSize={40}
												/>
											</BarChart>
										</ResponsiveContainer>
									) : (
										<EmptyChart message="No fund returns yet on mainnet." />
									)}
								</div>
							</>
						) : (
							<>
								<h3 className="font-heading text-lg font-bold text-mtf-text">
									No listed funds yet
								</h3>
								<p className="mt-1 text-sm text-mtf-text-muted">
									Returns since listing appear here from live mainnet data.
								</p>
								<div className="mt-5 h-52 sm:h-60">
									<EmptyChart message="Deploy the first fund to populate this chart." />
								</div>
							</>
						)}
					</BentoCard>

					<BentoCard className="md:col-span-4" delay={0.1}>
						<p className="mtf-subtitle mb-1">Allocation</p>
						<h3 className="font-heading text-lg font-bold text-mtf-text">
							{stats.featured ? stats.featured.name : 'Weight breakdown'}
						</h3>
						{loading ? (
							<div className="flex h-52 items-center justify-center text-mtf-text-muted">
								<Loader2 className="h-5 w-5 animate-spin" />
							</div>
						) : allocation.length > 0 ? (
							<>
								<div className="mt-4 h-44">
									<ResponsiveContainer width="100%" height="100%">
										<PieChart>
											<Pie
												data={allocation}
												cx="50%"
												cy="50%"
												innerRadius={42}
												outerRadius={68}
												paddingAngle={2}
												dataKey="value"
											>
												{allocation.map((entry) => (
													<Cell key={entry.name} fill={entry.color} />
												))}
											</Pie>
											<Tooltip
												contentStyle={chart.tooltip}
												itemStyle={chart.tooltipItem}
												labelStyle={chart.tooltipItem}
												formatter={(v, _n, item) => [
													`${v}%`,
													item.payload.name,
												]}
											/>
										</PieChart>
									</ResponsiveContainer>
								</div>
								<ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-mtf-text-muted">
									{allocation.slice(0, 6).map((item) => (
										<li key={item.name} className="flex items-center gap-1.5">
											<span
												className="h-2 w-2 shrink-0 rounded-full"
												style={{ backgroundColor: item.color }}
											/>
											{item.name} {item.value}%
										</li>
									))}
								</ul>
							</>
						) : (
							<div className="mt-4">
								<EmptyChart message="Allocation weights show for the top live fund." />
							</div>
						)}
					</BentoCard>

					{STEPS.map((step, i) => {
						const Icon = step.icon
						return (
							<BentoCard
								key={step.title}
								className="md:col-span-3"
								delay={0.12 + i * 0.05}
							>
								<div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-mtf-bg-muted">
									<Icon className="h-4 w-4 text-mtf-text" strokeWidth={2} />
								</div>
								<p className="text-xs font-medium text-mtf-text-subtle">
									Step {i + 1}
								</p>
								<h3 className="mt-1 font-heading text-base font-bold text-mtf-text">
									{step.title}
								</h3>
								<p className="mt-2 text-sm leading-relaxed text-mtf-text-muted">
									{step.body}
								</p>
							</BentoCard>
						)
					})}

					<BentoCard className="md:col-span-6" delay={0.32}>
						<p className="mtf-subtitle mb-1">Volume by fund</p>
						<h3 className="font-heading text-lg font-bold text-mtf-text">
							SOL invested (mainnet)
						</h3>
						<div className="mt-4 h-40">
							{loading ? (
								<div className="flex h-full items-center justify-center text-mtf-text-muted">
									<Loader2 className="h-5 w-5 animate-spin" />
								</div>
							) : stats.volumeByFund.length > 0 ? (
								<ResponsiveContainer width="100%" height="100%">
									<BarChart
										data={stats.volumeByFund}
										margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
									>
										<CartesianGrid
											strokeDasharray="2 6"
											stroke={chart.grid}
											vertical={false}
										/>
										<XAxis
											dataKey="fund"
											tick={{ fill: chart.tick, fontSize: 11 }}
											axisLine={false}
											tickLine={false}
										/>
										<YAxis
											tick={{ fill: chart.tick, fontSize: 11 }}
											axisLine={false}
											tickLine={false}
											width={28}
										/>
										<Tooltip
											contentStyle={chart.tooltip}
											itemStyle={chart.tooltipItem}
											labelStyle={chart.tooltipItem}
											formatter={(v, _n, item) => [
												`${Number(v).toFixed(4)} SOL`,
												item.payload.fullName || 'Invested',
											]}
											cursor={{ fill: chart.cursorFill }}
										/>
										<Bar
											dataKey="vol"
											fill={chart.accent}
											radius={[6, 6, 0, 0]}
											maxBarSize={36}
										/>
									</BarChart>
								</ResponsiveContainer>
							) : (
								<EmptyChart message="No SOL investments recorded on mainnet yet." />
							)}
						</div>
					</BentoCard>

					<BentoCard className="md:col-span-6" delay={0.37}>
						<p className="mtf-subtitle mb-1">Creator earnings</p>
						<h3 className="font-heading text-lg font-bold text-mtf-text">
							{stats.totals.totalCreatorFeesSol > 0
								? `${stats.totals.totalCreatorFeesSol.toFixed(3)} SOL total fees`
								: 'Fees over time'}
						</h3>
						<div className="mt-4 h-40">
							{loading ? (
								<div className="flex h-full items-center justify-center text-mtf-text-muted">
									<Loader2 className="h-5 w-5 animate-spin" />
								</div>
							) : stats.feesOverTime.length > 0 ? (
								<ResponsiveContainer width="100%" height="100%">
									<LineChart
										data={stats.feesOverTime}
										margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
									>
										<CartesianGrid
											strokeDasharray="2 6"
											stroke={chart.grid}
											vertical={false}
										/>
										<XAxis
											dataKey="label"
											tick={{ fill: chart.tick, fontSize: 11 }}
											axisLine={false}
											tickLine={false}
										/>
										<YAxis
											tick={{ fill: chart.tick, fontSize: 11 }}
											axisLine={false}
											tickLine={false}
											width={28}
										/>
										<Tooltip
											contentStyle={chart.tooltip}
											itemStyle={chart.tooltipItem}
											labelStyle={chart.tooltipItem}
											formatter={(v) => [
												`${Number(v).toFixed(4)} SOL`,
												'Creator fees',
											]}
										/>
										<Line
											type="monotone"
											dataKey="earned"
											stroke={chart.accent}
											strokeWidth={2}
											dot={{ r: 3, fill: chart.accent, strokeWidth: 0 }}
											activeDot={{ r: 5, fill: chart.accent }}
										/>
									</LineChart>
								</ResponsiveContainer>
							) : (
								<EmptyChart message="Creator fee history appears as trades settle on mainnet." />
							)}
						</div>
					</BentoCard>
				</div>

				<motion.div
					className="mt-10 text-center"
					initial={{ opacity: 0 }}
					whileInView={{ opacity: 1 }}
					viewport={{ once: true }}
					transition={{ delay: 0.35, duration: 0.5 }}
				>
					<button
						type="button"
						onClick={() => onEnterApp('list-new-etf')}
						className="mtf-btn-primary px-6 py-2.5"
					>
						Start building a fund
					</button>
				</motion.div>
			</div>
		</section>
	)
}
