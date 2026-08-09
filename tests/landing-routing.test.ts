import { expect } from 'chai'

/**
 * Lightweight regression checks for landing ↔ app path resolution.
 * Mirrors the resolveInitialView logic in src/App.tsx.
 */
function resolveInitialView(pathname: string): 'landing' | 'app' {
	return pathname.startsWith('/app') ? 'app' : 'landing'
}

describe('landing routing', () => {
	it('treats / as landing', () => {
		expect(resolveInitialView('/')).to.equal('landing')
	})

	it('treats /app as app shell', () => {
		expect(resolveInitialView('/app')).to.equal('app')
	})

	it('treats nested /app paths as app shell', () => {
		expect(resolveInitialView('/app/settings')).to.equal('app')
	})

	it('keeps unrelated paths on landing', () => {
		expect(resolveInitialView('/adminmonke')).to.equal('landing')
	})
})
