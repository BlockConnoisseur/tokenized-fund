import { useState } from 'react'
import { X, ExternalLink, CheckCircle, Loader2, AlertCircle } from 'lucide-react'
import { explorerTxUrl, type SolanaCluster } from '../lib/explorer'

export interface TransactionToastData {
	id: string
	type: 'etf_create' | 'etf_buy' | 'etf_sell' | 'token_swap'
	status: 'pending' | 'success' | 'error'
	message: string
	txSignature?: string
	swapSignatures?: string[]
	tokenSubstitutions?: Array<{
		originalToken: string
		actualToken: string
		isSubstituted: boolean
		symbol: string
		weight: number
	}>
	network?: SolanaCluster | 'mainnet'
}

interface TransactionToastProps {
	toast: TransactionToastData
	onClose: (id: string) => void
}

function resolveCluster(network?: SolanaCluster | 'mainnet'): SolanaCluster {
	if (network === 'mainnet' || network === 'mainnet-beta') return 'mainnet-beta'
	if (network === 'devnet') return 'devnet'
	return 'mainnet-beta'
}

export function TransactionToast({ toast, onClose }: TransactionToastProps) {
	const [isExpanded, setIsExpanded] = useState(false)

	const getIcon = () => {
		switch (toast.status) {
			case 'success':
				return <CheckCircle className="w-5 h-5 text-gain" />
			case 'pending':
				return <Loader2 className="w-5 h-5 text-mtf-text-muted animate-spin" />
			case 'error':
				return <AlertCircle className="w-5 h-5 text-loss" />
			default: {
				const _exhaustive: never = toast.status
				return _exhaustive
			}
		}
	}

	const getTypeLabel = () => {
		switch (toast.type) {
			case 'etf_create':
				return 'Fund Created'
			case 'etf_buy':
				return 'Fund Purchase'
			case 'etf_sell':
				return 'Fund Sale'
			case 'token_swap':
				return 'Token Swap'
			default: {
				const _exhaustive: never = toast.type
				return _exhaustive
			}
		}
	}

	const cluster = resolveCluster(toast.network as SolanaCluster | 'mainnet' | undefined)

	return (
		<div className="mtf-card min-w-[400px] max-w-[500px] p-4 shadow-2xl">
			<div className="flex items-start justify-between gap-3">
				<div className="flex items-start gap-3 flex-1">
					{getIcon()}
					<div className="flex-1">
						<div className="flex items-center justify-between mb-1">
							<h4 className="font-medium text-mtf-text">{getTypeLabel()}</h4>
							<button
								onClick={() => onClose(toast.id)}
								className="text-mtf-text-subtle hover:text-mtf-text transition-colors"
							>
								<X className="w-4 h-4" />
							</button>
						</div>
						<p className="text-mtf-text text-sm">{toast.message}</p>

						{toast.txSignature && toast.status === 'success' && (
							<a
								href={explorerTxUrl(toast.txSignature, cluster)}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1 mt-2 text-xs text-mtf-accent hover:opacity-80 transition-opacity"
							>
								View on Solscan
								<ExternalLink className="w-3 h-3" />
							</a>
						)}

						{toast.swapSignatures && toast.swapSignatures.length > 0 && (
							<div className="mt-3">
								<button
									onClick={() => setIsExpanded(!isExpanded)}
									className="text-xs text-mtf-text hover:text-mtf-text-muted transition-colors"
								>
									{isExpanded ? '▼' : '▶'} {toast.swapSignatures.length} Token Swap
									{toast.swapSignatures.length > 1 ? 's' : ''}
								</button>

								{isExpanded && toast.tokenSubstitutions && (
									<div className="mt-2 space-y-2 pl-4 border-l-2 border-mtf-border">
										{toast.tokenSubstitutions.map((swap, idx) => (
											<div key={idx} className="text-xs">
												<div className="flex items-center justify-between">
													<div className="text-mtf-text">
														{swap.isSubstituted && (
															<span className="text-mtf-accent mr-1">Substituted:</span>
														)}
														{swap.weight.toFixed(1)}% allocation - {swap.symbol}
													</div>
												</div>
												{swap.isSubstituted && (
													<div className="text-mtf-text-muted mt-1">
														Original: {swap.originalToken.slice(0, 8)}...
														<br />
														Used: USDC ({swap.actualToken.slice(0, 8)}...)
													</div>
												)}
											</div>
										))}
									</div>
								)}
							</div>
						)}
					</div>
				</div>
			</div>
		</div>
	)
}

interface ToastContainerProps {
	toasts: TransactionToastData[]
	onClose: (id: string) => void
}

export function ToastContainer({ toasts, onClose }: ToastContainerProps) {
	return (
		<div className="fixed top-4 right-4 z-50 space-y-3">
			{toasts.map((toast) => (
				<TransactionToast key={toast.id} toast={toast} onClose={onClose} />
			))}
		</div>
	)
}

export function useToast() {
	const [toasts, setToasts] = useState<TransactionToastData[]>([])

	const addToast = (toast: Omit<TransactionToastData, 'id'>) => {
		const id = `toast-${Date.now()}-${Math.random()}`
		const newToast = { ...toast, id }
		setToasts((prev) => [...prev, newToast])

		if (toast.status === 'success') {
			setTimeout(() => {
				removeToast(id)
			}, 10000)
		}

		return id
	}

	const updateToast = (id: string, updates: Partial<TransactionToastData>) => {
		setToasts((prev) =>
			prev.map((toast) => (toast.id === id ? { ...toast, ...updates } : toast))
		)
	}

	const removeToast = (id: string) => {
		setToasts((prev) => prev.filter((toast) => toast.id !== id))
	}

	return { toasts, addToast, updateToast, removeToast }
}
