import type { LandingProps } from './types'
import { FOOTER_LINKS } from './types'
import { AppLogo, APP_NAME } from '../ui/app-logo'
import { TokenMint } from '../ui/token-mint'
import { APP_X_URL, XIcon, XLink } from '../ui/x-icon'

export function LandingFooter({ onEnterApp }: LandingProps) {
	const year = new Date().getFullYear()

	const scrollTo = (href: string) => {
		document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' })
	}

	const handleLink = (link: (typeof FOOTER_LINKS)[number]['links'][number]) => {
		if (link.external) {
			window.open(link.href, '_blank', 'noopener,noreferrer')
			return
		}
		if (link.action === 'app') {
			onEnterApp('dashboard')
			return
		}
		if (link.action === 'create-fund') {
			onEnterApp('list-new-etf')
			return
		}
		if (link.href.startsWith('#')) {
			scrollTo(link.href)
		}
	}

	return (
		<footer className="border-t border-mtf-border bg-mtf-bg">
			<div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
				<div className="grid gap-10 md:grid-cols-12 md:gap-8">
					<div className="md:col-span-4">
						<AppLogo
							showWordmark
							className="h-12 w-12"
							wordmarkClassName="font-heading text-xl font-bold tracking-tight text-mtf-text"
						/>
						<p className="mt-3 max-w-xs text-sm leading-relaxed text-mtf-text-muted">
							Create and invest in weighted funds of tokenized stocks and
							stock-quoted tokens on Solana. Non-custodial, SOL-settled,
							creator fees on every trade.
						</p>
						<div className="mt-6 flex items-center gap-3">
							<button
								type="button"
								onClick={() => onEnterApp('dashboard')}
								className="mtf-btn-primary px-4 py-2 text-sm"
							>
								Open app
							</button>
							<XLink />
						</div>
					</div>

					{FOOTER_LINKS.map((group) => (
						<div key={group.title} className="md:col-span-2">
							<p className="text-sm font-semibold text-mtf-text">{group.title}</p>
							<ul className="mt-4 space-y-2.5">
								{group.links.map((link) => (
									<li key={`${group.title}-${link.label}-${link.href}`}>
										{link.external ? (
											<a
												href={link.href}
												target="_blank"
												rel="noopener noreferrer"
												className="text-sm text-mtf-text-muted transition-colors hover:text-mtf-text"
											>
												{link.label}
											</a>
										) : (
											<button
												type="button"
												onClick={() => handleLink(link)}
												className="text-sm text-mtf-text-muted transition-colors hover:text-mtf-text"
											>
												{link.label}
											</button>
										)}
									</li>
								))}
							</ul>
						</div>
					))}
				</div>

				<div className="mt-12 flex flex-col gap-4 border-t border-mtf-border pt-8 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-col gap-3">
						<p className="text-sm text-mtf-text-subtle">
							&copy; {year} {APP_NAME}. All rights reserved.
						</p>
						<TokenMint compact />
					</div>
					<div className="flex items-center gap-4">
						{APP_X_URL ? (
							<a
								href={APP_X_URL}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1.5 text-sm text-mtf-text-subtle transition-colors hover:text-mtf-text"
							>
								<XIcon className="h-3.5 w-3.5" />
								X
							</a>
						) : null}
						<p className="text-sm text-mtf-text-subtle">
							Built on{' '}
							<a
								href="https://solana.com/"
								target="_blank"
								rel="noopener noreferrer"
								className="text-mtf-text-muted underline-offset-2 hover:text-mtf-text hover:underline"
							>
								Solana
							</a>
						</p>
					</div>
				</div>
			</div>
		</footer>
	)
}
