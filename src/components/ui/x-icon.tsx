/** Optional X profile URL — omit link when unset. */
export const APP_X_URL: string | null = null

interface XIconProps {
	className?: string
}

/** Official X (Twitter) mark */
export function XIcon({ className = 'h-4 w-4' }: XIconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			className={className}
			fill="currentColor"
			aria-hidden
		>
			<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
		</svg>
	)
}

interface XLinkProps {
	className?: string
	iconClassName?: string
}

export function XLink({
	className = 'inline-flex items-center justify-center rounded-lg border border-mtf-border p-2.5 text-mtf-text-muted transition-colors hover:bg-mtf-bg-muted hover:text-mtf-text',
	iconClassName,
}: XLinkProps) {
	if (!APP_X_URL) return null

	return (
		<a
			href={APP_X_URL}
			target="_blank"
			rel="noopener noreferrer"
			className={className}
			aria-label="Dexora on X"
			title="Dexora on X"
		>
			<XIcon className={iconClassName} />
		</a>
	)
}
