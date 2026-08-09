import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import {
	Area,
	AreaChart,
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
import { Layers, LineChart as LineChartIcon, PieChart as PieChartIcon, Wallet } from 'lucide-react'
import { useChartTheme } from '../../hooks/useChartTheme'
import type { LandingProps } from './types'

const EASE = [0.16, 1, 0.3, 1] as const

const PERFORMANCE_DATA = [
	{ day: 'Mon', value: 100 },
	{ day: 'Tue', value: 103 },
	{ day: 'Wed', value: 101 },
	{ day: 'Thu', value: 108 },
	{ day: 'Fri', value: 112 },
	{ day: 'Sat', value: 115 },
	{ day: 'Sun', value: 118 },
]

const ALLOCATION_DATA = [
	{ name: 'APPLX', value: 28 },
	{ name: 'NVDAX', value: 22 },
	{ name: 'SPYX', value: 18 },
	{ name: 'TSLAX', value: 15 },
	{ name: 'Other', value: 17 },
]

const VOLUME_DATA = [
	{ fund: 'Tech', vol: 42 },
	{ fund: 'Mag7', vol: 68 },
	{ fund: 'Index', vol: 35 },
	{ fund: 'Growth', vol: 51 },
	{ fund: 'Balanced', vol: 47 },
]

const FEES_DATA = [
	{ wk: 'W1', earned: 0.12 },
	{ wk: 'W2', earned: 0.18 },
	{ wk: 'W3', earned: 0.15 },
	{ wk: 'W4', earned: 0.24 },
	{ wk: 'W5', earned: 0.31 },
	{ wk: 'W6', earned: 0.28 },
]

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

export function LandingHowItWorks({ onEnterApp }: LandingProps) {
	const chart = useChartTheme()
	const allocation = ALLOCATION_DATA.map((item, i) => ({
		...item,
		color: chart.pieColors[i] ?? chart.accent,
	}))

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
				</motion.div>

				<div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
					<BentoCard className="md:col-span-8" delay={0.05}>
						<p className="mtf-subtitle mb-1">Fund performance</p>
						<h3 className="font-heading text-lg font-bold text-mtf-text">
							+18.2% this week
						</h3>
						<p className="mt-1 text-sm text-mtf-text-muted">
							Example basket: APPLX, NVDAX, SPYX, TSLAX
						</p>
						<div className="mt-5 h-52 sm:h-60">
							<ResponsiveContainer width="100%" height="100%">
								<AreaChart
									data={PERFORMANCE_DATA}
									margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
								>
									<defs>
										<linearGradient id="landingPerf" x1="0" y1="0" x2="0" y2="1">
											<stop
												offset="0%"
												stopColor={chart.accent}
												stopOpacity={chart.gradientOpacity}
											/>
											<stop
												offset="100%"
												stopColor={chart.accent}
												stopOpacity={0}
											/>
										</linearGradient>
									</defs>
									<CartesianGrid
										strokeDasharray="2 6"
										stroke={chart.grid}
										vertical={false}
									/>
									<XAxis
										dataKey="day"
										tick={{ fill: chart.tick, fontSize: 11 }}
										axisLine={false}
										tickLine={false}
									/>
									<YAxis
										domain={['dataMin - 2', 'dataMax + 2']}
										tick={{ fill: chart.tick, fontSize: 11 }}
										axisLine={false}
										tickLine={false}
										width={32}
									/>
									<Tooltip
										contentStyle={chart.tooltip}
										itemStyle={chart.tooltipItem}
										labelStyle={chart.tooltipItem}
										formatter={(v) => [`${v}`, 'Index']}
										cursor={{ stroke: chart.cursorStroke, strokeWidth: 1 }}
									/>
									<Area
										type="monotone"
										dataKey="value"
										stroke={chart.accent}
										strokeWidth={2}
										fill="url(#landingPerf)"
										dot={false}
										activeDot={{ r: 4, fill: chart.accent, strokeWidth: 0 }}
									/>
								</AreaChart>
							</ResponsiveContainer>
						</div>
					</BentoCard>

					<BentoCard className="md:col-span-4" delay={0.1}>
						<p className="mtf-subtitle mb-1">Allocation</p>
						<h3 className="font-heading text-lg font-bold text-mtf-text">
							Weight breakdown
						</h3>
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
							{allocation.map((item) => (
								<li key={item.name} className="flex items-center gap-1.5">
									<span
										className="h-2 w-2 shrink-0 rounded-full"
										style={{ backgroundColor: item.color }}
									/>
									{item.name} {item.value}%
								</li>
							))}
						</ul>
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
							SOL traded (7d)
						</h3>
						<div className="mt-4 h-40">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart
									data={VOLUME_DATA}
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
										formatter={(v) => [`${v} SOL`, 'Volume']}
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
						</div>
					</BentoCard>

					<BentoCard className="md:col-span-6" delay={0.37}>
						<p className="mtf-subtitle mb-1">Creator earnings</p>
						<h3 className="font-heading text-lg font-bold text-mtf-text">
							Fees over time
						</h3>
						<div className="mt-4 h-40">
							<ResponsiveContainer width="100%" height="100%">
								<LineChart
									data={FEES_DATA}
									margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
								>
									<CartesianGrid
										strokeDasharray="2 6"
										stroke={chart.grid}
										vertical={false}
									/>
									<XAxis
										dataKey="wk"
										tick={{ fill: chart.tick, fontSize: 11 }}
										axisLine={false}
										tickLine={false}
									/>
									<YAxis
										tick={{ fill: chart.tick, fontSize: 11 }}
										axisLine={false}
										tickLine={false}
										width={28}
										tickFormatter={(v) => `${v}`}
									/>
									<Tooltip
										contentStyle={chart.tooltip}
										itemStyle={chart.tooltipItem}
										labelStyle={chart.tooltipItem}
										formatter={(v) => [`${v} SOL`, 'Earned']}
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
