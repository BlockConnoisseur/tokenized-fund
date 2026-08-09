import { X, Loader2, ExternalLink, Copy, Check } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useWallet, useConnection } from '@solana/wallet-adapter-react'
import { LAMPORTS_PER_SOL } from '@solana/web3.js'
import { useNetwork } from '../contexts/NetworkContext'
import { explorerAccountUrl } from '../lib/explorer'
import { formatAddress } from '../lib/format'

interface WalletModalProps {
	isOpen: boolean
	onClose: () => void
}

export function WalletModal({ isOpen, onClose }: WalletModalProps) {
	const { publicKey, disconnect, wallet } = useWallet()
	const { connection } = useConnection()
	const { network } = useNetwork()

	const [walletBalance, setWalletBalance] = useState(0)
	const [loading, setLoading] = useState(false)
	const [copied, setCopied] = useState(false)

	useEffect(() => {
		if (isOpen && publicKey) {
			fetchBalance()
		}
	}, [isOpen, publicKey, connection])

	const fetchBalance = async () => {
		if (!publicKey) return

		try {
			setLoading(true)
			const balance = await connection.getBalance(publicKey)
			setWalletBalance(balance / LAMPORTS_PER_SOL)
		} catch (err) {
			console.error('Failed to fetch balance:', err)
		} finally {
			setLoading(false)
		}
	}

	const copyAddress = () => {
		if (publicKey) {
			navigator.clipboard.writeText(publicKey.toBase58())
			setCopied(true)
			setTimeout(() => setCopied(false), 2000)
		}
	}

	const handleDisconnect = () => {
		disconnect()
		onClose()
	}

	const explorerUrl = publicKey
		? explorerAccountUrl(publicKey.toBase58(), network)
		: ''

	if (!isOpen) return null

	return (
		<div className="fixed inset-0 z-[60] flex items-center justify-center px-6">
			<button
				type="button"
				className="absolute inset-0 bg-black/70 backdrop-blur-sm"
				aria-label="Close wallet modal"
				onClick={onClose}
			/>

			<div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-mtf-border bg-mtf-bg shadow-2xl">
				<div className="space-y-6 p-6">
					<div className="flex items-start justify-between">
						<div className="flex-1">
							<p className="mtf-subtitle">Solana Mainnet</p>
							<h2 className="font-heading text-2xl font-extrabold tracking-tight text-mtf-text">
								Wallet
							</h2>
							{loading ? (
								<div className="mt-2 flex items-center gap-2">
									<Loader2 className="h-5 w-5 animate-spin text-mtf-text-muted" />
									<p className="text-mtf-text-muted">Loading...</p>
								</div>
							) : (
								<p className="mt-2 font-mono text-3xl font-bold text-mtf-text">
									{walletBalance.toFixed(4)} SOL
								</p>
							)}
						</div>
						<button
							type="button"
							onClick={onClose}
							className="rounded-xl p-2 transition-all hover:bg-mtf-bg-muted"
						>
							<X className="h-5 w-5 text-mtf-text-muted" />
						</button>
					</div>

					{wallet ? (
						<div className="flex items-center gap-3 rounded-xl border border-mtf-border bg-mtf-bg-subtle px-3 py-2.5">
							<img
								src={wallet.adapter.icon}
								alt=""
								className="h-8 w-8 rounded-lg object-contain"
							/>
							<div className="min-w-0">
								<p className="text-sm font-semibold text-mtf-text">
									{wallet.adapter.name}
								</p>
								<p className="text-xs text-mtf-text-muted">Connected</p>
							</div>
						</div>
					) : null}

					{publicKey && (
						<div className="border-t border-mtf-border pt-4">
							<p className="mb-2 text-sm text-mtf-text-muted">Connected Address</p>
							<div className="flex items-center gap-2">
								<code className="flex-1 truncate rounded-xl border border-mtf-border bg-mtf-bg-subtle px-3 py-2 text-sm text-mtf-text">
									{formatAddress(publicKey.toBase58(), 10, 8)}
								</code>
								<button
									type="button"
									onClick={copyAddress}
									className="rounded-xl p-2 transition-all hover:bg-mtf-bg-muted"
									title="Copy address"
								>
									{copied ? (
										<Check className="h-4 w-4 text-gain" />
									) : (
										<Copy className="h-4 w-4 text-mtf-text-muted" />
									)}
								</button>
							</div>
						</div>
					)}

					<div className="rounded-xl border border-mtf-border bg-mtf-bg-subtle p-4">
						<p className="text-sm text-mtf-text-muted">
							This is a <strong className="text-mtf-text">non-custodial</strong>{' '}
							platform. Your tokens stay in your wallet. You sign every
							transaction yourself.
						</p>
					</div>

					<div className="space-y-3 border-t border-mtf-border pt-4">
						<a
							href={explorerUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="mtf-btn-secondary flex w-full items-center justify-center gap-2 py-3 text-sm"
						>
							<ExternalLink className="h-4 w-4" />
							View on Solscan
						</a>

						<button
							type="button"
							onClick={handleDisconnect}
							className="w-full rounded-full border border-loss/30 bg-loss/10 py-3 text-sm text-loss transition-all hover:bg-loss/15"
						>
							Disconnect Wallet
						</button>
					</div>
				</div>
			</div>
		</div>
	)
}
