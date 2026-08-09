import type { Metadata } from 'next'

export const metadata: Metadata = {
	title: 'Dexora',
	description:
		'Dexora — create, list, and trade custom funds of tokenized stocks and stock-quoted tokens on Solana',
	icons: {
		icon: '/dexora-logo.svg',
		shortcut: '/dexora-logo.svg',
		apple: '/dexora-logo.svg',
	},
}

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<html lang="en">
			<body>{children}</body>
		</html>
	)
}
