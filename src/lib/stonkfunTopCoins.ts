/**
 * Top stock-paired coins from StonkFun's platform pools.
 * Source: GET https://www.stonkfun.xyz/api/platform-pools
 */

import snapshot from './stonkfun-top-coins.json'
import type { StonkfunCategory } from './stonkfunQuotes'

export interface StonkfunTopCoin {
	mint: string
	symbol: string
	name: string
	logoUrl: string
	quoteSymbol: string
	quoteMint: string
	quoteCategory: StonkfunCategory | string
	marketCapUsd: number
	volume24hUsd: number
	priceChange24h?: number
}

const STONKFUN_ORIGIN = 'https://www.stonkfun.xyz'

const STOCK_QUOTE_CATEGORIES = new Set<string>([
	'xstock',
	'backpack',
	'tessera',
	'prestock',
])

export function getStonkfunTopCoins(): StonkfunTopCoin[] {
	const coins = (snapshot as { coins?: StonkfunTopCoin[] }).coins
	if (!Array.isArray(coins)) return []
	return coins
}

/** Hero / preview: top N by snapshot order (already market-cap sorted). */
export function getDisplayTopCoins(limit = 8): StonkfunTopCoin[] {
	return getStonkfunTopCoins().slice(0, limit)
}

export async function fetchStonkfunTopCoins(
	limit = 12,
): Promise<StonkfunTopCoin[]> {
	const res = await fetch(`${STONKFUN_ORIGIN}/api/platform-pools`)
	if (!res.ok) {
		throw new Error(`StonkFun platform-pools failed: ${res.status}`)
	}
	const data = (await res.json()) as {
		pools?: Array<{
			mint: string
			symbol: string
			name: string
			imageUrl?: string
			quoteSymbol: string
			quoteMint: string
			quoteCategory: string
			marketCapUsd?: number
			volume24hUsd?: number
			priceChange24h?: number
		}>
	}
	const pools = Array.isArray(data.pools) ? data.pools : []
	return pools
		.filter((p) => STOCK_QUOTE_CATEGORIES.has(p.quoteCategory))
		.sort(
			(a, b) => Number(b.marketCapUsd || 0) - Number(a.marketCapUsd || 0),
		)
		.slice(0, limit)
		.map((p) => ({
			mint: p.mint,
			symbol: p.symbol,
			name: p.name,
			logoUrl: p.imageUrl || '',
			quoteSymbol: p.quoteSymbol,
			quoteMint: p.quoteMint,
			quoteCategory: p.quoteCategory,
			marketCapUsd: Number(p.marketCapUsd || 0),
			volume24hUsd: Number(p.volume24hUsd || 0),
			priceChange24h: p.priceChange24h,
		}))
}
