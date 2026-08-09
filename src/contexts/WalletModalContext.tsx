import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useState,
	type ReactNode,
} from 'react'
import { WalletConnectModal } from '../components/WalletConnectModal'
import { WalletModal } from '../components/WalletModal'

type WalletModalView = 'closed' | 'connect' | 'account'

interface WalletModalContextValue {
	openConnect: () => void
	openAccount: () => void
	close: () => void
	view: WalletModalView
}

const WalletModalContext = createContext<WalletModalContextValue | undefined>(
	undefined,
)

export function WalletModalUIProvider({ children }: { children: ReactNode }) {
	const [view, setView] = useState<WalletModalView>('closed')

	const openConnect = useCallback(() => setView('connect'), [])
	const openAccount = useCallback(() => setView('account'), [])
	const close = useCallback(() => setView('closed'), [])

	const value = useMemo(
		() => ({ openConnect, openAccount, close, view }),
		[openConnect, openAccount, close, view],
	)

	return (
		<WalletModalContext.Provider value={value}>
			{children}
			<WalletConnectModal
				isOpen={view === 'connect'}
				onClose={close}
				onConnected={close}
			/>
			<WalletModal isOpen={view === 'account'} onClose={close} />
		</WalletModalContext.Provider>
	)
}

export function useWalletModalUI() {
	const context = useContext(WalletModalContext)
	if (!context) {
		throw new Error('useWalletModalUI must be used within WalletModalUIProvider')
	}
	return context
}
