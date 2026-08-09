import { useEffect, useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import {
	WalletReadyState,
	type WalletName,
} from '@solana/wallet-adapter-base'
import { Loader2, X, ExternalLink } from 'lucide-react'

interface WalletConnectModalProps {
	isOpen: boolean
	onClose: () => void
	onConnected?: () => void
}

export function WalletConnectModal({
	isOpen,
	onClose,
	onConnected,
}: WalletConnectModalProps) {
	const { wallets, select, connect, connecting, connected, wallet } =
		useWallet()
	const [pendingName, setPendingName] = useState<WalletName | null>(null)
	const [error, setError] = useState('')

	useEffect(() => {
		if (!isOpen) {
			setPendingName(null)
			setError('')
		}
	}, [isOpen])

	useEffect(() => {
		if (connected && isOpen) {
			onConnected?.()
		}
	}, [connected, isOpen, onConnected])

	useEffect(() => {
		if (!pendingName || !wallet) return
		if (wallet.adapter.name !== pendingName) return

		let cancelled = false
		;(async () => {
			try {
				await connect()
				if (!cancelled) {
					setPendingName(null)
					onConnected?.()
				}
			} catch (err) {
				if (!cancelled) {
					const message =
						err instanceof Error ? err.message : 'Failed to connect wallet'
					setError(message)
					setPendingName(null)
				}
			}
		})()

		return () => {
			cancelled = true
		}
	}, [pendingName, wallet, connect, onConnected])

	if (!isOpen) return null

	const handleSelect = (name: WalletName, readyState: WalletReadyState, url: string) => {
		setError('')
		if (
			readyState === WalletReadyState.NotDetected ||
			readyState === WalletReadyState.Unsupported
		) {
			window.open(url, '_blank', 'noopener,noreferrer')
			return
		}
		setPendingName(name)
		select(name)
	}

	const sorted = [...wallets].sort((a, b) => {
		const rank = (state: WalletReadyState) => {
			switch (state) {
				case WalletReadyState.Installed:
					return 0
				case WalletReadyState.Loadable:
					return 1
				case WalletReadyState.NotDetected:
					return 2
				case WalletReadyState.Unsupported:
					return 3
				default: {
					const _exhaustive: never = state
					return _exhaustive
				}
			}
		}
		return rank(a.readyState) - rank(b.readyState)
	})

	return (
		<div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
			<button
				type="button"
				className="absolute inset-0 bg-black/70 backdrop-blur-sm"
				aria-label="Close wallet modal"
				onClick={onClose}
			/>

			<div
				role="dialog"
				aria-modal="true"
				aria-labelledby="wallet-connect-title"
				className="relative w-full max-w-md overflow-hidden rounded-2xl border border-mtf-border bg-mtf-bg shadow-2xl"
			>
				<div className="flex items-start justify-between border-b border-mtf-border px-5 py-4">
					<div>
						<p className="mtf-subtitle">Connect</p>
						<h2
							id="wallet-connect-title"
							className="font-heading text-xl font-bold tracking-tight text-mtf-text"
						>
							Choose a wallet
						</h2>
					</div>
					<button
						type="button"
						onClick={onClose}
						className="rounded-lg p-2 text-mtf-text-muted transition-colors hover:bg-mtf-bg-muted hover:text-mtf-text"
						aria-label="Close"
					>
						<X className="h-5 w-5" />
					</button>
				</div>

				<div className="space-y-2 p-4">
					{sorted.map((item) => {
						const { adapter, readyState } = item
						const isPending =
							pendingName === adapter.name ||
							(connecting && wallet?.adapter.name === adapter.name)
						const isInstalled = readyState === WalletReadyState.Installed
						const needsInstall =
							readyState === WalletReadyState.NotDetected ||
							readyState === WalletReadyState.Unsupported

						return (
							<button
								key={adapter.name}
								type="button"
								disabled={isPending || connecting}
								onClick={() =>
									handleSelect(adapter.name, readyState, adapter.url)
								}
								className="flex w-full items-center gap-3 rounded-xl border border-mtf-border bg-mtf-bg-subtle px-3 py-3 text-left transition-colors hover:border-mtf-text-subtle hover:bg-mtf-bg-muted disabled:cursor-wait disabled:opacity-70"
							>
								<img
									src={adapter.icon}
									alt=""
									className="h-10 w-10 shrink-0 rounded-xl bg-mtf-bg object-contain p-1"
								/>
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm font-semibold text-mtf-text">
										{adapter.name}
									</p>
									<p className="text-xs text-mtf-text-muted">
										{needsInstall
											? 'Not installed — open download'
											: isInstalled
												? 'Detected'
												: 'Available'}
									</p>
								</div>
								{isPending ? (
									<Loader2 className="h-4 w-4 shrink-0 animate-spin text-mtf-text-muted" />
								) : needsInstall ? (
									<ExternalLink className="h-4 w-4 shrink-0 text-mtf-text-subtle" />
								) : null}
							</button>
						)
					})}
				</div>

				{error ? (
					<div className="border-t border-mtf-border px-5 py-3">
						<p className="text-sm text-loss">{error}</p>
					</div>
				) : null}

				<div className="border-t border-mtf-border px-5 py-3">
					<p className="text-xs leading-relaxed text-mtf-text-subtle">
						Non-custodial. Dexora never holds your keys — you sign every
						transaction in your wallet.
					</p>
				</div>
			</div>
		</div>
	)
}
