import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import type { LandingProps } from './types'
import { HeroScene3D } from './HeroScene3D'
import { TokenMint } from '../ui/token-mint'

const EASE = [0.16, 1, 0.3, 1] as const

export function LandingHero({ onEnterApp }: LandingProps) {
	return (
		<section className="mtf-hero relative overflow-hidden border-b border-mtf-border">
			<div className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[58%]">
				<HeroScene3D />
			</div>

			<div className="relative z-10 mx-auto flex min-h-[min(88vh,820px)] max-w-6xl items-center px-4 py-20 sm:px-6 md:py-28">
				<div className="max-w-xl">
					<motion.h1
						className="font-heading text-4xl font-bold tracking-tight text-mtf-text sm:text-5xl lg:text-[3.35rem] lg:leading-[1.05]"
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.55, delay: 0.06, ease: EASE }}
					>
						Tokenized stock funds,{' '}
						<span className="text-mtf-text-muted">on Solana</span>
					</motion.h1>

					<motion.p
						className="mt-5 max-w-lg text-base leading-relaxed text-mtf-text-muted sm:text-lg"
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.55, delay: 0.12, ease: EASE }}
					>
						Bundle up to 10 stock-quoted tokens and tokenized equities into a
						weighted fund. Others invest with SOL. Creators earn 0.5% on every
						trade.
					</motion.p>

					<motion.div
						className="mt-8 flex flex-wrap gap-3"
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.5, delay: 0.18, ease: EASE }}
					>
						<button
							type="button"
							onClick={() => onEnterApp('list-new-etf')}
							className="mtf-btn-primary inline-flex items-center gap-2"
						>
							Create a fund
							<ArrowUpRight className="h-4 w-4" />
						</button>
						<button
							type="button"
							onClick={() =>
								document
									.getElementById('how-it-works')
									?.scrollIntoView({ behavior: 'smooth' })
							}
							className="mtf-btn-secondary"
						>
							See how it works
						</button>
					</motion.div>

					<motion.div
						className="mt-6"
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.45, delay: 0.24, ease: EASE }}
					>
						<TokenMint />
					</motion.div>
				</div>
			</div>
		</section>
	)
}

export function LandingFees() {
	return (
		<section
			id="fees"
			className="border-t border-mtf-border bg-mtf-bg-subtle px-4 py-14 sm:px-6"
		>
			<div className="mx-auto max-w-6xl">
				<p className="mtf-subtitle mb-2">Fees</p>
				<h2 className="font-heading text-2xl font-bold text-mtf-text">
					Simple, transparent pricing
				</h2>
				<p className="mt-3 max-w-xl text-sm leading-relaxed text-mtf-text-muted">
					1% on all trades: 0.5% to the fund creator, 0.5% to the platform. No
					subscription or listing fee. Network fees are paid in SOL on Solana.
				</p>
				<dl className="mt-8 grid gap-4 sm:grid-cols-3">
					<div className="mtf-card p-4">
						<dt className="text-sm font-medium text-mtf-text">Creator fee</dt>
						<dd className="mt-1 font-heading text-2xl font-bold text-mtf-text">
							0.5%
						</dd>
					</div>
					<div className="mtf-card p-4">
						<dt className="text-sm font-medium text-mtf-text">Platform fee</dt>
						<dd className="mt-1 font-heading text-2xl font-bold text-mtf-text">
							0.5%
						</dd>
					</div>
					<div className="mtf-card p-4">
						<dt className="text-sm font-medium text-mtf-text">Listing fee</dt>
						<dd className="mt-1 font-heading text-2xl font-bold text-mtf-text">
							$0
						</dd>
					</div>
				</dl>
			</div>
		</section>
	)
}
