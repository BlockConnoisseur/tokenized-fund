import { NextRequest, NextResponse } from 'next/server'
import { getDatabasePool } from '@/lib/database/connection'
import { marketCapFromPair, pickBestSolanaPair } from '@/lib/utils/dexscreenerPair'

async function fetchTokenMarketCaps(
	addresses: string[],
): Promise<Record<string, number | null>> {
	const prices: Record<string, number | null> = {}
	const batchSize = 5

	for (let i = 0; i < addresses.length; i += batchSize) {
		const batch = addresses.slice(i, i + batchSize)
		await Promise.all(
			batch.map(async (address) => {
				try {
					const response = await fetch(
						`https://api.dexscreener.com/latest/dex/tokens/${address}`,
						{ headers: { Accept: 'application/json' } },
					)
					if (!response.ok) {
						prices[address] = null
						return
					}
					const data = await response.json()
					const pair = pickBestSolanaPair(data.pairs, address)
					const mc = marketCapFromPair(pair)
					prices[address] = mc > 0 ? mc : null
				} catch {
					prices[address] = null
				}
			}),
		)
		if (i + batchSize < addresses.length) {
			await new Promise((resolve) => setTimeout(resolve, 100))
		}
	}

	return prices
}

function parseTokens(raw: unknown): Array<{
	address?: string
	symbol?: string
	weight?: number
	market_cap?: number
}> {
	if (!raw) return []
	if (typeof raw === 'string') {
		try {
			return JSON.parse(raw)
		} catch {
			return []
		}
	}
	return Array.isArray(raw) ? raw : []
}

export async function GET(request: NextRequest) {
	try {
		const network =
			request.nextUrl.searchParams.get('network') || 'mainnet-beta'
		const pool = getDatabasePool()

		if (!pool) {
			return NextResponse.json({
				success: true,
				featured: null,
				returns: [],
				volumeByFund: [],
				feesOverTime: [],
				totals: {
					fundCount: 0,
					totalInvestedSol: 0,
					totalCreatorFeesSol: 0,
				},
			})
		}

		const listings = await pool.query(
			`
			SELECT
				e.id,
				e.name,
				e.creator,
				e.tokens,
				e.market_cap_at_list,
				e.created_at,
				COUNT(i.id)::int AS investment_count,
				COALESCE(SUM(i.sol_amount), 0)::float AS total_invested
			FROM etf_listings e
			LEFT JOIN investments i ON e.id = i.etf_id AND i.network = $1
			WHERE e.network = $1
			GROUP BY e.id
			ORDER BY e.created_at DESC
			LIMIT 50
			`,
			[network],
		)

		const tokenAddresses: string[] = []
		for (const row of listings.rows) {
			for (const token of parseTokens(row.tokens)) {
				if (token.address && !tokenAddresses.includes(token.address)) {
					tokenAddresses.push(token.address)
				}
			}
		}

		const liveCaps = await fetchTokenMarketCaps(tokenAddresses.slice(0, 50))

		const funds = listings.rows.map((row) => {
			const tokens = parseTokens(row.tokens)
			const listedMc =
				parseFloat(row.market_cap_at_list) ||
				tokens.reduce(
					(sum, token) =>
						sum + ((token.market_cap || 0) * (token.weight || 0)) / 100,
					0,
				)

			let currentMc = 0
			for (const token of tokens) {
				const weight = token.weight || 0
				const live = token.address ? liveCaps[token.address] : null
				if (live != null) {
					currentMc += (live * weight) / 100
				} else {
					currentMc += ((token.market_cap || 0) * weight) / 100
				}
			}

			const returnPercentage =
				listedMc > 0 && currentMc > 0
					? ((currentMc - listedMc) / listedMc) * 100
					: 0

			const allocation = tokens
				.map((token) => ({
					name: (token.symbol || 'TOKEN').toUpperCase(),
					value: Number(token.weight || 0),
				}))
				.filter((item) => item.value > 0)
				.sort((a, b) => b.value - a.value)

			return {
				id: row.id as string,
				name: row.name as string,
				creator: row.creator as string,
				returnPercentage,
				listedMc,
				currentMc,
				totalInvested: Number(row.total_invested || 0),
				investmentCount: Number(row.investment_count || 0),
				allocation,
				createdAt: row.created_at,
			}
		})

		const byReturn = [...funds].sort(
			(a, b) => b.returnPercentage - a.returnPercentage,
		)
		const featured = byReturn[0] ?? null

		const returns = byReturn.slice(0, 6).map((fund) => ({
			fund: fund.name.length > 10 ? `${fund.name.slice(0, 9)}…` : fund.name,
			fullName: fund.name,
			id: fund.id,
			returnPct: Number(fund.returnPercentage.toFixed(2)),
		}))

		const volumeByFund = [...funds]
			.sort((a, b) => b.totalInvested - a.totalInvested)
			.slice(0, 6)
			.filter((fund) => fund.totalInvested > 0)
			.map((fund) => ({
				fund: fund.name.length > 10 ? `${fund.name.slice(0, 9)}…` : fund.name,
				fullName: fund.name,
				id: fund.id,
				vol: Number(fund.totalInvested.toFixed(4)),
			}))

		let feesOverTime: Array<{ label: string; earned: number }> = []
		let totalCreatorFeesSol = 0

		try {
			const feesResult = await pool.query(
				`
				SELECT
					date_trunc('week', f.created_at) AS week,
					COALESCE(SUM(f.lister_fee), 0)::float AS earned
				FROM fees f
				JOIN etf_listings e ON e.id = f.etf_id
				WHERE e.network = $1
				GROUP BY 1
				ORDER BY 1 ASC
				LIMIT 12
				`,
				[network],
			)

			feesOverTime = feesResult.rows.map((row, index) => {
				const week = row.week ? new Date(row.week) : null
				const label = week
					? week.toLocaleDateString('en-US', {
							month: 'short',
							day: 'numeric',
						})
					: `W${index + 1}`
				return {
					label,
					earned: Number(Number(row.earned || 0).toFixed(4)),
				}
			})

			const feeTotal = await pool.query(
				`
				SELECT COALESCE(SUM(f.lister_fee), 0)::float AS total
				FROM fees f
				JOIN etf_listings e ON e.id = f.etf_id
				WHERE e.network = $1
				`,
				[network],
			)
			totalCreatorFeesSol = Number(feeTotal.rows[0]?.total || 0)
		} catch (feeError) {
			console.warn('[Landing stats] fees query skipped:', feeError)
		}

		const totalInvestedSol = funds.reduce(
			(sum, fund) => sum + fund.totalInvested,
			0,
		)

		return NextResponse.json(
			{
				success: true,
				featured: featured
					? {
							id: featured.id,
							name: featured.name,
							returnPercentage: Number(
								featured.returnPercentage.toFixed(2),
							),
							allocation: featured.allocation,
							totalInvested: featured.totalInvested,
							investmentCount: featured.investmentCount,
						}
					: null,
				returns,
				volumeByFund,
				feesOverTime,
				totals: {
					fundCount: funds.length,
					totalInvestedSol: Number(totalInvestedSol.toFixed(4)),
					totalCreatorFeesSol: Number(totalCreatorFeesSol.toFixed(4)),
				},
			},
			{
				headers: {
					'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
				},
			},
		)
	} catch (error) {
		console.error('[Landing stats] Error:', error)
		return NextResponse.json({
			success: true,
			featured: null,
			returns: [],
			volumeByFund: [],
			feesOverTime: [],
			totals: {
				fundCount: 0,
				totalInvestedSol: 0,
				totalCreatorFeesSol: 0,
			},
		})
	}
}
