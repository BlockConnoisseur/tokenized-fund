import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useTheme } from 'next-themes'

export interface ChartTheme {
	isDark: boolean
	accent: string
	grid: string
	tick: string
	axis: string
	cursorStroke: string
	cursorFill: string
	gradientOpacity: number
	tooltip: CSSProperties
	tooltipItem: CSSProperties
	pieColors: string[]
}

export function useChartTheme(): ChartTheme {
	const { resolvedTheme } = useTheme()
	const [mounted, setMounted] = useState(false)

	useEffect(() => {
		setMounted(true)
	}, [])

	const isDark = !mounted || resolvedTheme !== 'light'

	return useMemo(() => {
		if (isDark) {
			return {
				isDark: true,
				accent: '#ededed',
				grid: 'rgba(255,255,255,0.06)',
				tick: '#888888',
				axis: 'rgba(255,255,255,0.1)',
				cursorStroke: 'rgba(255,255,255,0.14)',
				cursorFill: 'rgba(255,255,255,0.04)',
				gradientOpacity: 0.22,
				tooltip: {
					backgroundColor: '#0a0a0a',
					border: '1px solid #333333',
					borderRadius: '12px',
					fontSize: '12px',
					color: '#ededed',
					boxShadow: '0 8px 24px rgba(0,0,0,0.7)',
				},
				tooltipItem: { color: '#ededed' },
				pieColors: ['#ededed', '#a1a1a1', '#888888', '#666666', '#444444'],
			}
		}

		return {
			isDark: false,
			accent: '#0a0a0a',
			grid: 'rgba(0,0,0,0.06)',
			tick: '#94a3b8',
			axis: 'rgba(0,0,0,0.08)',
			cursorStroke: 'rgba(0,0,0,0.06)',
			cursorFill: 'rgba(0,0,0,0.03)',
			gradientOpacity: 0.15,
			tooltip: {
				backgroundColor: '#ffffff',
				border: '1px solid #e5e7eb',
				borderRadius: '12px',
				fontSize: '12px',
				color: '#0f172a',
				boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
			},
			tooltipItem: { color: '#0a0a0a' },
			pieColors: ['#0f172a', '#334155', '#64748b', '#94a3b8', '#cbd5e1'],
		}
	}, [isDark])
}
