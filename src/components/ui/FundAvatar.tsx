import { getTokenLogo, tickerAvatarColor } from '../../lib/tokenLogos'

export interface FundToken {
	address: string
	symbol?: string
	image?: string
}

interface FundAvatarProps {
	tokens: FundToken[]
	/** Fallback label (fund name) when a token has no logo. */
	name?: string
	size?: number
	className?: string
}

function TokenCell({ token, px }: { token: FundToken; px: number }) {
	const src = token.image || getTokenLogo(token.address) || null
	if (src) {
		return (
			<img
				src={src}
				alt={token.symbol || ''}
				className="h-full w-full object-cover"
				onError={(e) => {
					const el = e.currentTarget
					const parent = el.parentElement
					if (parent) {
						parent.style.backgroundColor = tickerAvatarColor(
							token.symbol || token.address,
						)
						parent.innerHTML = `<span style="font-size:${Math.max(7, px * 0.42)}px;font-weight:800;color:#141517">${(token.symbol || '?').charAt(0).toUpperCase()}</span>`
					}
				}}
			/>
		)
	}
	return (
		<div
			className="flex h-full w-full items-center justify-center font-black text-[#141517]"
			style={{
				fontSize: Math.max(7, px * 0.42),
				backgroundColor: tickerAvatarColor(token.symbol || token.address),
			}}
		>
			{(token.symbol || '?').charAt(0).toUpperCase()}
		</div>
	)
}

/**
 * A single rounded tile that bundles a fund's constituent token logos into
 * one image — 1 fills, 2 split vertically, 3–4 in a quadrant grid, 4+ shows
 * the first 3 plus a "+N" cell.
 */
export function FundAvatar({
	tokens,
	name,
	size = 40,
	className = '',
}: FundAvatarProps) {
	const valid = (tokens || []).filter(Boolean)

	if (valid.length === 0) {
		return (
			<div
				className={`flex flex-shrink-0 items-center justify-center rounded-xl font-black text-[#141517] ${className}`}
				style={{
					width: size,
					height: size,
					fontSize: size * 0.4,
					backgroundColor: tickerAvatarColor(name || '?'),
				}}
			>
				{(name || '?').charAt(0).toUpperCase()}
			</div>
		)
	}

	const cellPx = size / 2

	const cells =
		valid.length === 1
			? [{ t: valid[0], span: 'col-span-2 row-span-2' }]
			: valid.length === 2
				? valid.map((t) => ({ t, span: 'row-span-2' }))
				: valid.length === 3
					? [
							{ t: valid[0], span: 'row-span-2' },
							{ t: valid[1], span: '' },
							{ t: valid[2], span: '' },
						]
					: [
							{ t: valid[0], span: '' },
							{ t: valid[1], span: '' },
							{ t: valid[2], span: '' },
							{
								t: {
									address: '',
									symbol: `+${valid.length - 3}`,
								} as FundToken,
								span: '',
								overflow: valid.length - 3,
							},
						]

	return (
		<div
			className={`grid flex-shrink-0 grid-cols-2 grid-rows-2 gap-px overflow-hidden rounded-xl bg-mtf-border ${className}`}
			style={{ width: size, height: size }}
		>
			{cells.map((c, i) => (
				<div key={i} className={`overflow-hidden bg-mtf-bg ${c.span}`}>
					{'overflow' in c ? (
						<div
							className="flex h-full w-full items-center justify-center font-bold text-mtf-text-muted"
							style={{ fontSize: Math.max(8, cellPx * 0.4) }}
						>
							+{(c as { overflow: number }).overflow}
						</div>
					) : (
						<TokenCell token={c.t} px={cellPx} />
					)}
				</div>
			))}
		</div>
	)
}
