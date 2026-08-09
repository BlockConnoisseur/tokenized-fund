import {
	getHeroStockTokens,
	getPreviewEtfTokens,
	getPreviewPreipoTokens,
	getPreviewStockTokens,
} from '../../lib/stockTokens'
import { getDisplayTopCoins } from '../../lib/stonkfunTopCoins'

export interface LandingProps {
	onEnterApp: (tab?: string) => void
}

export type AssetTab = 'stocks' | 'coins' | 'etfs' | 'preipo'

export interface PreviewAsset {
	ticker: string
	name: string
	category: string
	logoUrl?: string
	color?: string
	mint?: string
}

/** Mega-cap tokenized stocks (xStocks). */
export const STOCK_ASSETS: PreviewAsset[] = getPreviewStockTokens(12).map(
	(t) => ({
		ticker: t.ticker,
		name: t.name,
		category: 'Stock',
		logoUrl: t.logoUrl,
		mint: t.mint,
	}),
)

/** Top stock-paired coins from StonkFun (market cap). */
export const TOP_COIN_ASSETS: PreviewAsset[] = getDisplayTopCoins(12).map(
	(c) => ({
		ticker: c.symbol.toUpperCase(),
		name: c.name,
		category: `vs ${c.quoteSymbol}`,
		logoUrl: c.logoUrl,
		mint: c.mint,
	}),
)

/** Index / commodity ETFs — S&P 500, Nasdaq-100, Gold, etc. */
export const ETF_ASSETS: PreviewAsset[] = getPreviewEtfTokens(12).map((t) => ({
	ticker: t.ticker,
	name: t.name,
	category: 'ETF',
	logoUrl: t.logoUrl,
	mint: t.mint,
}))

/** Pre-IPO and private company quotes. */
export const PREIPO_ASSETS: PreviewAsset[] = getPreviewPreipoTokens(12).map(
	(t) => ({
		ticker: t.ticker,
		name: t.name,
		category: t.category === 'private' ? 'Private' : 'Pre-IPO',
		logoUrl: t.logoUrl,
		mint: t.mint,
	}),
)

export const TAB_HINTS: Record<AssetTab, string> = {
	stocks: 'Tokenized mega-cap equities',
	coins: 'Top StonkFun launches vs stock quotes',
	etfs: 'Index & commodity ETFs (S&P 500, Nasdaq, Gold)',
	preipo: 'Pre-IPO and private company tokens',
}

/** @deprecated use getHeroStockTokens from stockTokens */
export const HERO_TOKENS = getHeroStockTokens()

export const NAV_LINKS = [
	{ label: 'How it works', href: '#how-it-works' },
	{ label: 'Create a fund', href: '#create-fund' },
	{ label: 'Fees', href: '#fees' },
] as const

export interface FooterLink {
	label: string
	href: string
	external?: boolean
	action?: 'app' | 'create-fund'
}

export interface FooterLinkGroup {
	title: string
	links: FooterLink[]
}

export const FOOTER_LINKS: FooterLinkGroup[] = [
	{
		title: 'Product',
		links: [
			{ label: 'How it works', href: '#how-it-works' },
			{ label: 'Create a fund', href: '#create-fund' },
			{ label: 'Fees', href: '#fees' },
			{ label: 'Open app', href: '/app', action: 'app' },
			{ label: 'Create a fund', href: '/app', action: 'create-fund' },
		],
	},
	{
		title: 'Resources',
		links: [
			{
				label: 'StonkFun launches',
				href: 'https://www.stonkfun.xyz/',
				external: true,
			},
			{
				label: 'xStocks on Solana',
				href: 'https://solana.com/news/case-study-xstocks',
				external: true,
			},
			{
				label: 'Solana docs',
				href: 'https://solana.com/docs',
				external: true,
			},
			{
				label: 'Block explorer',
				href: 'https://solscan.io/',
				external: true,
			},
		],
	},
	{
		title: 'Network',
		links: [
			{
				label: 'Solana Mainnet',
				href: 'https://api.mainnet-beta.solana.com',
				external: true,
			},
		],
	},
]
