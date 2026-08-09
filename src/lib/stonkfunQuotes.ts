/**
 * Stock-quoted tokens from StonkFun (https://www.stonkfun.xyz).
 * Source: GET https://www.stonkfun.xyz/api/quote-tokens
 * Categories kept: xstock, backpack, tessera, prestock.
 */

import snapshot from './stonkfun-quotes.json'

export type StonkfunCategory =
	| 'xstock'
	| 'backpack'
	| 'tessera'
	| 'prestock'

export interface StonkfunQuoteToken {
	quoteMint: string
	symbol: string
	name: string
	decimals: number
	logoUrl: string
	category: StonkfunCategory | string
}

const STONKFUN_ORIGIN = 'https://www.stonkfun.xyz'

const STOCK_CATEGORIES = new Set<string>([
	'xstock',
	'backpack',
	'tessera',
	'prestock',
])

export function absoluteStonkfunLogoUrl(logoUrl: string): string {
	if (!logoUrl) return ''
	if (logoUrl.startsWith('http://') || logoUrl.startsWith('https://')) {
		return logoUrl
	}
	return `${STONKFUN_ORIGIN}${logoUrl.startsWith('/') ? '' : '/'}${logoUrl}`
}

/** Underlying equity ticker guess for logos / labels (APPLX → APPL, NVDAX → NVDA). */
export function underlyingFromSymbol(symbol: string): string {
	const s = (symbol || '').toUpperCase()
	if (s.endsWith('X') && s.length > 2) return s.slice(0, -1)
	return s
}

export function getStonkfunQuoteTokens(): StonkfunQuoteToken[] {
	const list = (snapshot as { quoteTokens?: StonkfunQuoteToken[] }).quoteTokens
	if (!Array.isArray(list)) return []
	return list.filter((t) => STOCK_CATEGORIES.has(t.category))
}

export async function fetchStonkfunQuoteTokens(): Promise<StonkfunQuoteToken[]> {
	const res = await fetch(`${STONKFUN_ORIGIN}/api/quote-tokens`)
	if (!res.ok) {
		throw new Error(`StonkFun quote-tokens failed: ${res.status}`)
	}
	const data = (await res.json()) as { quoteTokens?: StonkfunQuoteToken[] }
	const list = Array.isArray(data.quoteTokens) ? data.quoteTokens : []
	return list.filter((t) => STOCK_CATEGORIES.has(t.category))
}
