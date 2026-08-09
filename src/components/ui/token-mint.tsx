import { useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { formatAddress } from '../../lib/format'
import { explorerTokenUrl } from '../../lib/explorer'

/**
 * Optional platform token mint. When unset, the component renders nothing
 * so we never invent a mint address.
 */
export const PLATFORM_TOKEN_MINT: string | null = null

interface TokenMintProps {
	className?: string
	compact?: boolean
	mint?: string | null
	network?: 'mainnet-beta' | 'devnet'
}

export function TokenMint({
	className = '',
	compact = false,
	mint = PLATFORM_TOKEN_MINT,
	network = 'mainnet-beta',
}: TokenMintProps) {
	const [copied, setCopied] = useState(false)

	if (!mint) return null

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(mint)
			setCopied(true)
			window.setTimeout(() => setCopied(false), 1600)
		} catch {
			// ignore clipboard failures
		}
	}

	const label = compact ? formatAddress(mint, 6, 4) : mint

	return (
		<div
			className={`inline-flex max-w-full flex-wrap items-center gap-2 ${className}`}
		>
			<span className="text-xs font-medium uppercase tracking-wider text-mtf-text-subtle">
				Mint
			</span>
			<button
				type="button"
				onClick={handleCopy}
				className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-mtf-border bg-mtf-bg-subtle px-2.5 py-1.5 font-mono text-xs text-mtf-text transition-colors hover:border-mtf-text-subtle hover:bg-mtf-bg-muted"
				title="Copy mint address"
				aria-label="Copy token mint address"
			>
				<span className="truncate">{label}</span>
				{copied ? (
					<Check className="h-3.5 w-3.5 shrink-0 text-gain" />
				) : (
					<Copy className="h-3.5 w-3.5 shrink-0 text-mtf-text-muted" />
				)}
			</button>
			<a
				href={explorerTokenUrl(mint, network)}
				target="_blank"
				rel="noopener noreferrer"
				className="inline-flex items-center gap-1 text-xs text-mtf-text-muted transition-colors hover:text-mtf-text"
				title="View on Solscan"
			>
				Explorer
				<ExternalLink className="h-3 w-3" />
			</a>
		</div>
	)
}
