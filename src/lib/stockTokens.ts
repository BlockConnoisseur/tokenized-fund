/**
 * Stock-quoted tokens sourced from StonkFun.
 * @see https://www.stonkfun.xyz/api/quote-tokens
 * Hero mixes tokenized stocks with top stock-paired launches.
 */

import {
	absoluteStonkfunLogoUrl,
	getStonkfunQuoteTokens,
	underlyingFromSymbol,
	type StonkfunCategory,
} from './stonkfunQuotes'
import { getDisplayTopCoins } from './stonkfunTopCoins'

export type StockCategory = 'stock' | 'etf' | 'prestock' | 'private'

export interface StockToken {
	ticker: string
	/** Underlying equity ticker guess for display (e.g. NVDA from NVDAX). */
	underlying: string
	name: string
	mint: string
	decimals: number
	category: StockCategory
	sourceCategory: StonkfunCategory | string
	logoUrl: string
}

/** Index / commodity ETFs (not single-name equities). */
const ETF_SYMBOLS = new Set(['SPYX', 'QQQX', 'TQQQX', 'VTIX', 'GLDX'])

/** Prefer these tickers first in the Stocks preview tab. */
const STOCK_PREVIEW_ORDER = [
	'APPLX',
	'NVDAX',
	'TSLAX',
	'MSFTX',
	'GOOGLX',
	'AMZNX',
	'METAX',
	'SPCXX',
	'COINX',
	'MSTRX',
	'PLTRX',
	'HOODX',
] as const

/** Prefer these tickers first in the ETFs preview tab. */
const ETF_PREVIEW_ORDER = ['SPYX', 'QQQX', 'GLDX', 'TQQQX', 'VTIX'] as const

/** Prefer these tickers first in the Pre-IPO preview tab. */
const PREIPO_PREVIEW_ORDER = [
	'OPENAI',
	'ANTHROPIC',
	'NEURALINK',
	'ANDURIL',
	'POLYMARKET',
	'KALSHI',
] as const

const DISPLAY_NAMES: Record<string, string> = {
	SPYX: 'S&P 500',
	QQQX: 'Nasdaq-100',
	TQQQX: 'Tech QQQ',
	VTIX: 'Volatility',
	GLDX: 'Gold',
	SPCXX: 'SpaceX',
	APPLX: 'Apple',
	NVDAX: 'NVIDIA',
	TSLAX: 'Tesla',
	MSFTX: 'Microsoft',
	GOOGLX: 'Alphabet',
	AMZNX: 'Amazon',
	METAX: 'Meta',
	COINX: 'Coinbase',
	MSTRX: 'MicroStrategy',
	PLTRX: 'Palantir',
	HOODX: 'Robinhood',
	MCDX: 'McDonald\'s',
	CRCLX: 'Circle',
	GMEX: 'GameStop',
	KOX: 'Coca-Cola',
	INTCX: 'Intel',
	BRKX: 'Berkshire',
	OPENAI: 'OpenAI',
	ANTHROPIC: 'Anthropic',
	NEURALINK: 'Neuralink',
	ANDURIL: 'Anduril',
	POLYMARKET: 'Polymarket',
	KALSHI: 'Kalshi',
}

function mapCategory(
	source: string,
	symbol: string,
): StockCategory {
	const ticker = symbol.toUpperCase()
	if (ETF_SYMBOLS.has(ticker)) return 'etf'
	if (source === 'prestock') return 'prestock'
	if (source === 'tessera') return 'private'
	return 'stock'
}

function toStockToken(raw: {
	quoteMint: string
	symbol: string
	name: string
	decimals: number
	logoUrl: string
	category: string
}): StockToken {
	const ticker = raw.symbol.toUpperCase()
	return {
		ticker,
		underlying: underlyingFromSymbol(ticker),
		name: DISPLAY_NAMES[ticker] ?? titleCase(raw.name),
		mint: raw.quoteMint,
		decimals: raw.decimals,
		category: mapCategory(raw.category, ticker),
		sourceCategory: raw.category,
		logoUrl: absoluteStonkfunLogoUrl(raw.logoUrl),
	}
}

function titleCase(value: string): string {
	if (!value) return value
	if (value === value.toUpperCase() && value.length <= 6) return value
	return value
		.toLowerCase()
		.replace(/\b\w/g, (c) => c.toUpperCase())
}

const ALL = getStonkfunQuoteTokens().map(toStockToken)

export const ALL_STOCK_QUOTED_TOKENS: StockToken[] = ALL

export const STOCK_TOKENS: StockToken[] = ALL.filter(
	(t) => t.category === 'stock' && t.sourceCategory === 'xstock',
)

export const ETF_TOKENS: StockToken[] = ALL.filter((t) => t.category === 'etf')

export const PRESTOCK_TOKENS: StockToken[] = dedupeByTicker(
	ALL.filter((t) => t.category === 'prestock' || t.category === 'private'),
)

function dedupeByTicker(tokens: StockToken[]): StockToken[] {
	const byTicker = new Map<string, StockToken>()
	for (const token of tokens) {
		const existing = byTicker.get(token.ticker)
		// Prefer prestock mint over tessera when both exist
		if (!existing || token.category === 'prestock') {
			byTicker.set(token.ticker, token)
		}
	}
	return [...byTicker.values()]
}

function orderByTickerList(
	tokens: StockToken[],
	order: readonly string[],
): StockToken[] {
	const byTicker = new Map(tokens.map((t) => [t.ticker, t]))
	const ranked: StockToken[] = []
	for (const ticker of order) {
		const token = byTicker.get(ticker)
		if (token) {
			ranked.push(token)
			byTicker.delete(ticker)
		}
	}
	ranked.push(...byTicker.values())
	return ranked
}

/** Curated Stocks tab: mega-cap xStocks only. */
export function getPreviewStockTokens(limit = 12): StockToken[] {
	return orderByTickerList(STOCK_TOKENS, STOCK_PREVIEW_ORDER).slice(0, limit)
}

/** Curated ETFs tab: S&P 500, Nasdaq-100, Gold, etc. */
export function getPreviewEtfTokens(limit = 12): StockToken[] {
	return orderByTickerList(ETF_TOKENS, ETF_PREVIEW_ORDER).slice(0, limit)
}

/** Curated Pre-IPO / private companies tab. */
export function getPreviewPreipoTokens(limit = 12): StockToken[] {
	return orderByTickerList(PRESTOCK_TOKENS, PREIPO_PREVIEW_ORDER).slice(
		0,
		limit,
	)
}

/** Mega-cap tokenized stocks for hero + preview. */
export const HERO_STOCK_TICKERS = [
	'APPLX',
	'NVDAX',
	'TSLAX',
	'MSFTX',
	'GOOGLX',
	'SPYX',
] as const

const byMint = new Map(ALL.map((t) => [t.mint, t]))
const byTicker = new Map(ALL.map((t) => [t.ticker, t]))

export function getStockByMint(mint: string): StockToken | undefined {
	return byMint.get(mint)
}

export function getStockByTicker(ticker: string): StockToken | undefined {
	return byTicker.get(ticker.toUpperCase())
}

function topCoinAsStockToken(coin: {
	mint: string
	symbol: string
	name: string
	logoUrl: string
	quoteSymbol: string
	quoteCategory: string
}): StockToken {
	return {
		ticker: coin.symbol.toUpperCase(),
		underlying: coin.quoteSymbol.toUpperCase(),
		name: coin.name,
		mint: coin.mint,
		decimals: 6,
		category: mapCategory(coin.quoteCategory, coin.quoteSymbol),
		sourceCategory: coin.quoteCategory,
		logoUrl: coin.logoUrl,
	}
}

/**
 * Hero orbit: tokenized stocks + top StonkFun launches (unique tickers).
 */
export function getHeroStockTokens(): StockToken[] {
	const stocks = HERO_STOCK_TICKERS.map((ticker) => byTicker.get(ticker)).filter(
		(t): t is StockToken => Boolean(t),
	)
	const seen = new Set(stocks.map((t) => t.ticker))
	const coins: StockToken[] = []
	for (const coin of getDisplayTopCoins(12)) {
		const token = topCoinAsStockToken(coin)
		if (seen.has(token.ticker)) continue
		seen.add(token.ticker)
		coins.push(token)
		if (coins.length >= 6) break
	}
	// Interleave so stocks and launches both read in the orbit.
	const mixed: StockToken[] = []
	const max = Math.max(stocks.length, coins.length)
	for (let i = 0; i < max; i++) {
		if (i < stocks.length) mixed.push(stocks[i])
		if (i < coins.length) mixed.push(coins[i])
	}
	return mixed
}
