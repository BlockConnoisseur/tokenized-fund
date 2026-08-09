export const APP_NAME = 'Dexora'
export const APP_LOGO_URL = '/dexora-logo.svg'

interface AppLogoProps {
	className?: string
	showWordmark?: boolean
	wordmarkClassName?: string
}

export function DexoraMark({ className = 'h-12 w-12' }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 80 80"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={`mtf-logo-mark shrink-0 ${className}`}
			aria-hidden
		>
			{/* Core */}
			<circle cx="40" cy="40" r="10" fill="var(--mtf-text)" />

			{/* Orbit */}
			<ellipse
				cx="40"
				cy="40"
				rx="26"
				ry="12"
				stroke="var(--mtf-border)"
				strokeWidth="1.5"
			/>

			{/* Nodes — gain + muted text for network feel */}
			<circle cx="14" cy="40" r="3" fill="var(--gain)" />
			<circle cx="66" cy="40" r="3" fill="var(--mtf-text-muted)" />
			<circle cx="40" cy="16" r="3" fill="var(--mtf-text)" />
			<circle cx="40" cy="64" r="3" fill="var(--mtf-text-subtle)" />
		</svg>
	)
}

export function AppLogo({
	className = 'h-12 w-12',
	showWordmark = false,
	wordmarkClassName = 'font-heading text-xl font-bold tracking-tight text-mtf-text',
}: AppLogoProps) {
	return (
		<span className="inline-flex items-center gap-3">
			<DexoraMark className={className} />
			{showWordmark ? <span className={wordmarkClassName}>{APP_NAME}</span> : null}
		</span>
	)
}
