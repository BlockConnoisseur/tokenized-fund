import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import type { LandingProps } from './types'
import { NAV_LINKS } from './types'
import { AppLogo } from '../ui/app-logo'
import { ThemeToggle } from '../ui/theme-toggle'
import { XLink } from '../ui/x-icon'

export function LandingNav({ onEnterApp }: LandingProps) {
	const [mobileOpen, setMobileOpen] = useState(false)

	const handleNavClick = (href: string) => {
		setMobileOpen(false)
		document.getElementById(href.replace('#', ''))?.scrollIntoView({
			behavior: 'smooth',
		})
	}

	return (
		<header className="sticky top-0 z-50 border-b border-mtf-border bg-mtf-bg">
			<div className="mx-auto flex min-h-[4rem] max-w-6xl items-center justify-between gap-6 px-4 py-3 sm:px-6">
				<button
					type="button"
					className="shrink-0"
					onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
					aria-label="Dexora home"
				>
					<AppLogo
						showWordmark
						className="h-10 w-10"
						wordmarkClassName="hidden sm:inline font-heading text-lg font-bold tracking-tight text-mtf-text"
					/>
				</button>

				<nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
					{NAV_LINKS.map((link) => (
						<button
							key={link.href}
							type="button"
							onClick={() => handleNavClick(link.href)}
							className="text-sm text-mtf-text-muted hover:text-mtf-text"
						>
							{link.label}
						</button>
					))}
				</nav>

				<div className="hidden items-center gap-3 md:flex">
					<ThemeToggle />
					<XLink />
					<button
						type="button"
						onClick={() => onEnterApp('dashboard')}
						className="mtf-btn-primary px-4 py-2 text-sm"
					>
						Open app
					</button>
				</div>

				<div className="flex items-center gap-2 md:hidden">
					<ThemeToggle className="inline-flex items-center justify-center rounded-lg border border-mtf-border p-2 text-mtf-text-muted hover:bg-mtf-bg-muted hover:text-mtf-text" />
					<button
						type="button"
						className="rounded-lg border border-mtf-border p-2 text-mtf-text"
						onClick={() => setMobileOpen((open) => !open)}
						aria-expanded={mobileOpen}
						aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
					>
						{mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
					</button>
				</div>
			</div>

			{mobileOpen && (
				<div className="border-t border-mtf-border px-4 py-3 md:hidden">
					<nav className="flex flex-col gap-1">
						{NAV_LINKS.map((link) => (
							<button
								key={link.href}
								type="button"
								onClick={() => handleNavClick(link.href)}
								className="rounded-lg px-3 py-2 text-left text-sm text-mtf-text-muted hover:bg-mtf-bg-muted"
							>
								{link.label}
							</button>
						))}
						<div className="mt-2 flex items-center gap-2">
							<XLink className="inline-flex items-center justify-center rounded-lg border border-mtf-border p-2.5 text-mtf-text-muted hover:bg-mtf-bg-muted hover:text-mtf-text" />
							<button
								type="button"
								onClick={() => {
									setMobileOpen(false)
									onEnterApp('dashboard')
								}}
								className="mtf-btn-primary flex-1 py-2.5 text-sm"
							>
								Open app
							</button>
						</div>
					</nav>
				</div>
			)}
		</header>
	)
}
