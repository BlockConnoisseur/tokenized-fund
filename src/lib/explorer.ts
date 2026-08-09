export type SolanaCluster = 'mainnet-beta' | 'devnet'

function clusterQuery(network: SolanaCluster): string {
	return network === 'mainnet-beta' ? '' : '?cluster=devnet'
}

export function explorerTxUrl(
	signature: string,
	network: SolanaCluster = 'mainnet-beta',
): string {
	return `https://solscan.io/tx/${signature}${clusterQuery(network)}`
}

export function explorerAccountUrl(
	address: string,
	network: SolanaCluster = 'mainnet-beta',
): string {
	return `https://solscan.io/account/${address}${clusterQuery(network)}`
}

export function explorerTokenUrl(
	mint: string,
	network: SolanaCluster = 'mainnet-beta',
): string {
	return `https://solscan.io/token/${mint}${clusterQuery(network)}`
}
