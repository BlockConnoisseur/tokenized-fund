import { useState, useEffect } from 'react'
import { Twitter, Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import { apiGet } from '../lib/api'
import type { LeaderboardResponse, LeaderboardEntry } from '../types'
import { useNetwork } from '../contexts/NetworkContext'

interface LeaderboardProps {
	onNavigate: (tab: string, data?: any) => void
}

export function Leaderboard({ onNavigate }: LeaderboardProps) {
	const { network } = useNetwork()
	const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		const fetchLeaderboard = async () => {
			try {
				setLoading(true)
				setError(null)
				const data = await apiGet<LeaderboardResponse>(
					`/api/leaderboard?network=${network}`
				)
				if (data.success && Array.isArray(data.leaderboard)) {
					setLeaderboard(data.leaderboard)
				} else {
					setLeaderboard([])
				}
			} catch (err) {
				console.error('Failed to fetch leaderboard:', err)
				setError((err as any)?.message || 'Failed to load leaderboard')
				setLeaderboard([])
			} finally {
				setLoading(false)
			}
		}

		fetchLeaderboard()
	}, [network])

	const topThree = leaderboard.slice(0, 3)

	const handleETFClick = (etfId: string) => {
		onNavigate('etf-detail', { etfId })
	}

	const renderUser = (entry: LeaderboardEntry, textSize: string = 'text-lg') => {
		const hasTwitter = !!entry.twitter_handle
		const displayName = hasTwitter
			? `@${entry.twitter_handle}`
			: entry.user_id?.slice(0, 8) || 'Unknown'

		return (
			<div className="flex items-center gap-2 justify-center">
				<span className={`${textSize} text-mtf-text`}>{displayName}</span>
				{hasTwitter && (
					<a
						href={`https://x.com/${entry.twitter_handle}`}
						target="_blank"
						rel="noopener noreferrer"
						onClick={(e) => e.stopPropagation()}
						className="text-mtf-text-muted hover:text-mtf-text transition-colors"
					>
						<Twitter className="w-4 h-4" />
					</a>
				)}
			</div>
		)
	}

	const renderUserRow = (entry: LeaderboardEntry) => {
		const hasTwitter = !!entry.twitter_handle
		const displayName = hasTwitter
			? `@${entry.twitter_handle}`
			: entry.user_id?.slice(0, 12) || 'Unknown'

		return (
			<div className="flex items-center gap-2">
				<span className="text-mtf-text">{displayName}</span>
				{hasTwitter && (
					<a
						href={`https://x.com/${entry.twitter_handle}`}
						target="_blank"
						rel="noopener noreferrer"
						onClick={(e) => e.stopPropagation()}
						className="text-mtf-text-muted hover:text-mtf-text transition-colors"
					>
						<Twitter className="w-4 h-4" />
					</a>
				)}
			</div>
		)
	}

	return (
		<div className="p-6">
			<motion.div
				className="flex items-center justify-between mb-6"
				initial={{ opacity: 0, y: -20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
			>
				<div>
					<h1 className="text-2xl font-semibold mb-1 flex items-center gap-2 text-mtf-text">
						<Trophy className="w-6 h-6 text-mtf-accent" />
						Leaderboard
					</h1>
					<p className="text-sm text-mtf-text-muted">Top Dexora funds ranked by return since listing</p>
				</div>
			</motion.div>

			{error && (
				<div className="mb-6 rounded-2xl border border-loss/20 bg-loss/10 p-4">
					<p className="text-loss text-sm">{error}</p>
				</div>
			)}

			<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
				<div className="mtf-card p-6 text-center">
					<p className="mtf-subtitle mb-2">#2 Silver</p>
					{loading ? (
						<p className="text-mtf-text-muted">Loading...</p>
					) : topThree[1] ? (
						<>
							{renderUser(topThree[1], 'text-lg')}
							<p className="text-xs text-mtf-text-muted mt-1">{topThree[1].etf_name || 'Unknown Fund'}</p>
							<p className={`text-xl mt-2 ${(topThree[1].return_percentage || 0) >= 0 ? 'text-gain' : 'text-loss'}`}>
								{(topThree[1].return_percentage || 0) >= 0 ? '+' : ''}{(topThree[1].return_percentage || 0).toFixed(2)}%
							</p>
						</>
					) : (
						<p className="text-mtf-text-muted">No data</p>
					)}
				</div>

				<div className="mtf-card p-6 text-center relative overflow-hidden border-mtf-accent/30 ring-1 ring-mtf-accent/10">
					<p className="mtf-subtitle text-mtf-accent mb-2">#1 Gold</p>
					{loading ? (
						<p className="text-mtf-text-muted">Loading...</p>
					) : topThree[0] ? (
						<>
							{renderUser(topThree[0], 'text-xl')}
							<p className="text-xs text-mtf-text-muted mt-1">{topThree[0].etf_name || 'Unknown Fund'}</p>
							<p className={`text-2xl mt-2 ${(topThree[0].return_percentage || 0) >= 0 ? 'text-gain' : 'text-loss'}`}>
								{(topThree[0].return_percentage || 0) >= 0 ? '+' : ''}{(topThree[0].return_percentage || 0).toFixed(2)}%
							</p>
						</>
					) : (
						<p className="text-mtf-text-muted">No data</p>
					)}
				</div>

				<div className="mtf-card p-6 text-center">
					<p className="mtf-subtitle mb-2">#3 Bronze</p>
					{loading ? (
						<p className="text-mtf-text-muted">Loading...</p>
					) : topThree[2] ? (
						<>
							{renderUser(topThree[2], 'text-lg')}
							<p className="text-xs text-mtf-text-muted mt-1">{topThree[2].etf_name || 'Unknown Fund'}</p>
							<p className={`text-xl mt-2 ${(topThree[2].return_percentage || 0) >= 0 ? 'text-gain' : 'text-loss'}`}>
								{(topThree[2].return_percentage || 0) >= 0 ? '+' : ''}{(topThree[2].return_percentage || 0).toFixed(2)}%
							</p>
						</>
					) : (
						<p className="text-mtf-text-muted">No data</p>
					)}
				</div>
			</div>

			<div className="mtf-card overflow-hidden">
				<div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-mtf-border bg-mtf-bg-subtle">
					<div className="col-span-1 mtf-table-head">Rank</div>
					<div className="col-span-4 mtf-table-head">Creator</div>
					<div className="col-span-4 mtf-table-head">Fund name</div>
					<div className="col-span-3 mtf-table-head text-right">Return</div>
				</div>

				{loading ? (
					<div className="py-24 text-center">
						<p className="text-mtf-text-muted text-lg">Loading...</p>
					</div>
				) : leaderboard.length === 0 ? (
					<div className="py-24 text-center">
						<p className="text-mtf-text-muted">No leaderboard data available yet</p>
						<p className="text-mtf-text-subtle text-sm mt-2">Create and list a fund to appear here</p>
					</div>
				) : (
					<div>
						{leaderboard.map((entry, index) => {
							const rank = entry.rank || index + 1
							const borderColorClass =
								rank === 1
									? 'border-l-4 border-l-mtf-accent'
									: rank === 2
										? 'border-l-4 border-l-mtf-text-muted'
										: rank === 3
											? 'border-l-4 border-l-mtf-text-subtle'
											: ''
							return (
								<div
									key={`${entry.user_id || index}-${entry.etf_id || index}`}
									onClick={() => entry.etf_id && handleETFClick(entry.etf_id)}
									className={`grid grid-cols-12 gap-4 px-6 py-4 border-b border-mtf-border hover:bg-mtf-bg-muted transition-all cursor-pointer ${borderColorClass}`}
								>
									<div className="col-span-1 flex items-center">
										<div className="w-8 h-8 rounded-full bg-mtf-bg-muted flex items-center justify-center text-sm text-mtf-text">
											{entry.rank || index + 1}
										</div>
									</div>
									<div className="col-span-4 flex items-center">
										{renderUserRow(entry)}
									</div>
									<div className="col-span-4 flex items-center">
										<p className="text-mtf-text-muted hover:text-mtf-text transition-colors text-sm">{entry.etf_name || 'Unknown Fund'}</p>
									</div>
									<div className="col-span-3 flex items-center justify-end">
										<p className={`text-lg font-mono ${(entry.return_percentage || 0) >= 0 ? 'text-gain' : 'text-loss'}`}>
											{(entry.return_percentage || 0) >= 0 ? '+' : ''}{(entry.return_percentage || 0).toFixed(2)}%
										</p>
									</div>
								</div>
							)
						})}
					</div>
				)}
			</div>
		</div>
	)
}
