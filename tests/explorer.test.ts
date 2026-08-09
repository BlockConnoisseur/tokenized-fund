import { expect } from 'chai'
import {
	explorerAccountUrl,
	explorerTokenUrl,
	explorerTxUrl,
} from '../src/lib/explorer'

describe('explorer helpers', () => {
	it('builds mainnet Solscan URLs without cluster query', () => {
		expect(explorerTxUrl('sig123', 'mainnet-beta')).to.equal(
			'https://solscan.io/tx/sig123',
		)
		expect(explorerAccountUrl('addr', 'mainnet-beta')).to.equal(
			'https://solscan.io/account/addr',
		)
		expect(explorerTokenUrl('mint', 'mainnet-beta')).to.equal(
			'https://solscan.io/token/mint',
		)
	})

	it('appends cluster=devnet for devnet URLs', () => {
		expect(explorerTxUrl('sig123', 'devnet')).to.equal(
			'https://solscan.io/tx/sig123?cluster=devnet',
		)
		expect(explorerAccountUrl('addr', 'devnet')).to.equal(
			'https://solscan.io/account/addr?cluster=devnet',
		)
		expect(explorerTokenUrl('mint', 'devnet')).to.equal(
			'https://solscan.io/token/mint?cluster=devnet',
		)
	})
})
