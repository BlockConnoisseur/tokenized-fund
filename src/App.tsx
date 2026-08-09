import { useState, useEffect, useCallback } from 'react'
import { WalletContextProvider } from './components/providers/WalletProvider'
import { Sidebar } from './components/Sidebar'
import { Dashboard } from './components/Dashboard'
import { Listings } from './components/Listings'
import { ETFDetail } from './components/ETFDetail'
import { Leaderboard } from './components/Leaderboard'
import { Portfolio } from './components/Portfolio'
import { Rewards } from './components/Rewards'
import { Settings } from './components/Settings'
import { ListNewETF } from './components/ListNewETF'
import { Admin } from './components/Admin'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ToastContainer, useToast } from './components/TransactionToast'
import { ToastProvider } from './contexts/ToastContext'
import { NetworkProvider } from './contexts/NetworkContext'
import { Landing } from './components/landing/Landing'

interface NavigationData {
	etfId?: string
}

type AppView = 'landing' | 'app'

function resolveInitialView(): AppView {
	if (typeof window === 'undefined') {
		return 'landing'
	}
	return window.location.pathname.startsWith('/app') ? 'app' : 'landing'
}

export default function App() {
	const [view, setView] = useState<AppView>(resolveInitialView)
	const [activeTab, setActiveTab] = useState('dashboard')
	const [navData, setNavData] = useState<NavigationData>({})
	const [isAdminPage, setIsAdminPage] = useState(false)
	const { toasts, addToast, updateToast, removeToast } = useToast()

	const enterApp = useCallback((tab = 'dashboard') => {
		setView('app')
		setActiveTab(tab)
		if (window.location.pathname !== '/app') {
			window.history.pushState({}, '', '/app')
		}
	}, [])

	useEffect(() => {
		const params = new URLSearchParams(window.location.search)
		const code = params.get('code')
		const state = params.get('state')
		const error = params.get('error')

		if (error) {
			sessionStorage.setItem('x_oauth_error', error)
			window.history.replaceState({}, '', '/app')
			setView('app')
			setActiveTab('settings')
			return
		}

		if (code && state) {
			sessionStorage.setItem('x_oauth_code', code)
			sessionStorage.setItem('x_oauth_state', state)
			window.history.replaceState({}, '', '/app')
			setView('app')
			setActiveTab('settings')
		}
	}, [])

	useEffect(() => {
		const handlePopState = () => {
			const path = window.location.pathname
			if (path === '/adminmonke') {
				setIsAdminPage(true)
				return
			}
			setIsAdminPage(false)
			setView(path.startsWith('/app') ? 'app' : 'landing')
		}

		window.addEventListener('popstate', handlePopState)
		return () => window.removeEventListener('popstate', handlePopState)
	}, [])

	useEffect(() => {
		const checkPath = () => {
			setIsAdminPage(window.location.pathname === '/adminmonke')
		}
		checkPath()
		window.addEventListener('popstate', checkPath)
		return () => window.removeEventListener('popstate', checkPath)
	}, [])

	const handleNavigate = (tab: string, data?: NavigationData) => {
		setActiveTab(tab)
		if (data) {
			setNavData(data)
		}
	}

	const renderContent = () => {
		try {
			switch (activeTab) {
				case 'dashboard':
					return <Dashboard onNavigate={handleNavigate} />
				case 'listings':
					return <Listings onNavigate={handleNavigate} />
				case 'etf-detail':
					return navData.etfId ? (
						<ETFDetail etfId={navData.etfId} onNavigate={handleNavigate} />
					) : (
						<Listings onNavigate={handleNavigate} />
					)
				case 'leaderboard':
					return <Leaderboard onNavigate={handleNavigate} />
				case 'portfolio':
					return <Portfolio />
				case 'rewards':
					return <Rewards />
				case 'settings':
					return <Settings />
				case 'list-new-etf':
					return <ListNewETF onNavigate={handleNavigate} />
				default:
					return <Dashboard onNavigate={handleNavigate} />
			}
		} catch (error) {
			console.error('Error rendering content:', error)
			return (
				<div className="mx-auto max-w-xl px-6 py-12 text-center">
					<div className="mtf-card p-8">
						<h2 className="mb-4 text-xl text-loss">Something went wrong</h2>
						<p className="mb-6 text-mtf-text-muted">Failed to load this page</p>
						<button
							type="button"
							onClick={() => handleNavigate('dashboard')}
							className="mtf-btn-primary"
						>
							Go to Dashboard
						</button>
					</div>
				</div>
			)
		}
	}

	if (isAdminPage) {
		return <Admin />
	}

	if (view === 'landing') {
		return <Landing onEnterApp={enterApp} />
	}

	return (
		<NetworkProvider>
			<WalletContextProvider>
				<ToastProvider value={{ addToast, updateToast, removeToast }}>
					<div className="mtf-app flex min-h-screen flex-col">
						<Sidebar activeTab={activeTab} onTabChange={handleNavigate} />
						<main className="relative z-10 flex-1 overflow-auto">
							<ErrorBoundary>{renderContent()}</ErrorBoundary>
						</main>
						<ToastContainer toasts={toasts} onClose={removeToast} />
					</div>
				</ToastProvider>
			</WalletContextProvider>
		</NetworkProvider>
	)
}
