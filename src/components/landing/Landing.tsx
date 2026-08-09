import { LandingNav } from './LandingNav'
import { LandingHero, LandingFees } from './LandingHero'
import { LandingHowItWorks } from './LandingHowItWorks'
import { LandingCreateFund } from './LandingCreateFund'
import { LandingFooter } from './LandingFooter'
import type { LandingProps } from './types'

export function Landing({ onEnterApp }: LandingProps) {
	return (
		<div className="mtf-landing min-h-screen bg-mtf-bg-subtle">
			<LandingNav onEnterApp={onEnterApp} />
			<main>
				<LandingHero onEnterApp={onEnterApp} />
				<LandingHowItWorks onEnterApp={onEnterApp} />
				<LandingCreateFund onEnterApp={onEnterApp} />
				<LandingFees />
			</main>
			<LandingFooter onEnterApp={onEnterApp} />
		</div>
	)
}
