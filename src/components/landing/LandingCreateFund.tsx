import { motion } from 'motion/react'
import type { LandingProps } from './types'
import { FundPreviewWidget } from './FundPreviewWidget'

const EASE = [0.16, 1, 0.3, 1] as const

export function LandingCreateFund({ onEnterApp }: LandingProps) {
	return (
		<section
			id="create-fund"
			className="border-t border-mtf-border bg-mtf-bg-subtle px-4 py-16 sm:px-6 md:py-24"
		>
			<div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-2 lg:gap-14">
				<motion.div
					initial={{ opacity: 0, y: 16 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true, margin: '-40px' }}
					transition={{ duration: 0.5, ease: EASE }}
				>
					<p className="mtf-subtitle mb-2">Create a fund</p>
					<h2 className="font-heading text-3xl font-bold tracking-tight text-mtf-text sm:text-4xl">
						Preview your basket before you deploy
					</h2>
					<p className="mt-4 text-base leading-relaxed text-mtf-text-muted">
						Browse stocks, ETFs (S&P 500, Nasdaq-100), Pre-IPO names, and
						top stock-paired coins. Set an amount, review the mix, then
						launch on Solana when you are ready.
					</p>
					<ul className="mt-6 space-y-3 text-sm text-mtf-text-muted">
						<li>Up to 10 assets per fund</li>
						<li>Weights in basis points (must sum to 10,000)</li>
						<li>Non-custodial: you sign every transaction</li>
					</ul>
				</motion.div>

				<motion.div
					initial={{ opacity: 0, y: 20 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true, margin: '-40px' }}
					transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
				>
					<FundPreviewWidget onEnterApp={onEnterApp} />
				</motion.div>
			</div>
		</section>
	)
}
