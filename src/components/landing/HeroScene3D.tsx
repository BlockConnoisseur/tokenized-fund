import { useEffect, useRef } from 'react'
import { getHeroStockTokens } from '../../lib/stockTokens'

const HERO_TICKERS = getHeroStockTokens()

interface OrbitalToken {
	object: import('three').Sprite
	angle: number
	radius: number
	speed: number
	baseY: number
	texture: import('three').Texture
}

function getLogoUrl(ticker: string): string | undefined {
	return HERO_TICKERS.find((token) => token.ticker === ticker)?.logoUrl
}

function createFallbackTexture(
	THREE: typeof import('three'),
	ticker: string,
): import('three').CanvasTexture {
	const size = 256
	const canvas = document.createElement('canvas')
	canvas.width = size
	canvas.height = size
	const ctx = canvas.getContext('2d')
	if (!ctx) {
		return new THREE.CanvasTexture(canvas)
	}

	ctx.fillStyle = '#f1f5f9'
	ctx.beginPath()
	ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2)
	ctx.fill()

	ctx.strokeStyle = '#e2e8f0'
	ctx.lineWidth = 6
	ctx.stroke()

	ctx.fillStyle = '#0f172a'
	ctx.font = 'bold 64px system-ui, sans-serif'
	ctx.textAlign = 'center'
	ctx.textBaseline = 'middle'
	const label = ticker.replace(/x$/i, '').slice(0, 4)
	ctx.fillText(label, size / 2, size / 2 + 4)

	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	return texture
}

function createCircularLogoTexture(
	THREE: typeof import('three'),
	image: HTMLImageElement,
): import('three').CanvasTexture {
	const size = 256
	const canvas = document.createElement('canvas')
	canvas.width = size
	canvas.height = size
	const ctx = canvas.getContext('2d')
	if (!ctx) {
		return new THREE.CanvasTexture(canvas)
	}

	const pad = 10

	ctx.fillStyle = '#ffffff'
	ctx.beginPath()
	ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2)
	ctx.fill()

	ctx.strokeStyle = '#e5e7eb'
	ctx.lineWidth = 5
	ctx.stroke()

	ctx.save()
	ctx.beginPath()
	ctx.arc(size / 2, size / 2, size / 2 - pad - 2, 0, Math.PI * 2)
	ctx.closePath()
	ctx.clip()
	ctx.drawImage(image, pad, pad, size - pad * 2, size - pad * 2)
	ctx.restore()

	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	return texture
}

function loadLogoTexture(
	THREE: typeof import('three'),
	ticker: string,
	url: string | undefined,
): Promise<import('three').Texture> {
	return new Promise((resolve) => {
		if (!url) {
			resolve(createFallbackTexture(THREE, ticker))
			return
		}

		const image = new Image()
		image.crossOrigin = 'anonymous'
		image.onload = () => {
			resolve(createCircularLogoTexture(THREE, image))
		}
		image.onerror = () => {
			resolve(createFallbackTexture(THREE, ticker))
		}
		image.src = url
	})
}

export function HeroScene3D() {
	const containerRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const container = containerRef.current
		if (!container) return

		let disposed = false
		let frameId = 0
		let resizeObserver: ResizeObserver | undefined
		let cleanupScene: (() => void) | undefined

		const prefersReducedMotion = window.matchMedia(
			'(prefers-reduced-motion: reduce)',
		).matches

		const pointer = { x: 0, y: 0, active: false }

		const handlePointerMove = (event: PointerEvent) => {
			const rect = container.getBoundingClientRect()
			pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
			pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
			pointer.active = true
		}

		const handlePointerLeave = () => {
			pointer.active = false
		}

		container.addEventListener('pointermove', handlePointerMove)
		container.addEventListener('pointerleave', handlePointerLeave)

		void (async () => {
			const THREE = await import('three')
			if (disposed) return

			const scene = new THREE.Scene()
			scene.fog = new THREE.FogExp2(0xffffff, 0.038)

			const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
			camera.position.set(0, 0.2, 7.5)

			const renderer = new THREE.WebGLRenderer({
				antialias: true,
				alpha: true,
				powerPreference: 'high-performance',
			})
			renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
			renderer.setClearColor(0x000000, 0)
			renderer.domElement.className = 'h-full w-full touch-none'
			container.appendChild(renderer.domElement)

			const fundGroup = new THREE.Group()
			scene.add(fundGroup)

			const coreGeometry = new THREE.IcosahedronGeometry(1.05, 1)
			const coreMaterial = new THREE.MeshStandardMaterial({
				color: 0x0a0a0a,
				metalness: 0.45,
				roughness: 0.35,
			})
			const core = new THREE.Mesh(coreGeometry, coreMaterial)
			fundGroup.add(core)

			const wireMaterial = new THREE.MeshBasicMaterial({
				color: 0x0a0a0a,
				wireframe: true,
				transparent: true,
				opacity: 0.14,
			})
			const wireframe = new THREE.Mesh(coreGeometry, wireMaterial)
			wireframe.scale.setScalar(1.12)
			fundGroup.add(wireframe)

			const ringGeometry = new THREE.TorusGeometry(2.15, 0.012, 8, 128)
			const ringMaterial = new THREE.MeshBasicMaterial({
				color: 0xcbd5e1,
				transparent: true,
				opacity: 0.55,
			})
			const ring = new THREE.Mesh(ringGeometry, ringMaterial)
			ring.rotation.x = Math.PI / 2.4
			fundGroup.add(ring)

			let lineMaterial: import('three').LineBasicMaterial | undefined
			let themeObserver: MutationObserver | undefined

			const syncTheme = () => {
				const isDark = document.documentElement.classList.contains('dark')
				const fog = scene.fog as import('three').FogExp2
				fog.color.setHex(isDark ? 0x000000 : 0xffffff)
				coreMaterial.color.setHex(isDark ? 0xededed : 0x0a0a0a)
				wireMaterial.color.setHex(isDark ? 0xededed : 0x0a0a0a)
				ringMaterial.color.setHex(isDark ? 0x333333 : 0xcbd5e1)
				lineMaterial?.color.setHex(isDark ? 0x222222 : 0xe2e8f0)
			}
			syncTheme()

			const textures = await Promise.all(
				HERO_TICKERS.map((token) =>
					loadLogoTexture(THREE, token.ticker, getLogoUrl(token.ticker)),
				),
			)
			if (disposed) {
				textures.forEach((texture) => texture.dispose())
				themeObserver?.disconnect()
				renderer.dispose()
				return
			}

			const orbitals: OrbitalToken[] = []

			for (let i = 0; i < HERO_TICKERS.length; i++) {
				const texture = textures[i]
				const spriteMaterial = new THREE.SpriteMaterial({
					map: texture,
					transparent: true,
					depthWrite: false,
				})
				const sprite = new THREE.Sprite(spriteMaterial)
				const scale = 0.48 + (i % 3) * 0.06
				sprite.scale.set(scale, scale, 1)
				fundGroup.add(sprite)

				orbitals.push({
					object: sprite,
					texture,
					angle: (i / HERO_TICKERS.length) * Math.PI * 2,
					radius: 2 + (i % 3) * 0.55,
					speed: prefersReducedMotion ? 0 : 0.22 + i * 0.035,
					baseY: (i % 2 === 0 ? 1 : -1) * 0.35,
				})
			}

			const linePositions = new Float32Array(orbitals.length * 6)
			const lineGeometry = new THREE.BufferGeometry()
			lineGeometry.setAttribute(
				'position',
				new THREE.BufferAttribute(linePositions, 3),
			)
			lineMaterial = new THREE.LineBasicMaterial({
				color: 0xe2e8f0,
				transparent: true,
				opacity: 0.85,
			})
			const lines = new THREE.LineSegments(lineGeometry, lineMaterial)
			fundGroup.add(lines)
			syncTheme()
			themeObserver = new MutationObserver(syncTheme)
			themeObserver.observe(document.documentElement, {
				attributes: true,
				attributeFilter: ['class'],
			})

			scene.add(new THREE.AmbientLight(0xffffff, 0.9))
			const keyLight = new THREE.DirectionalLight(0xffffff, 1.15)
			keyLight.position.set(5, 8, 6)
			scene.add(keyLight)
			const fillLight = new THREE.DirectionalLight(0xf8fafc, 0.45)
			fillLight.position.set(-6, -2, 4)
			scene.add(fillLight)

			const resize = () => {
				const { clientWidth, clientHeight } = container
				if (clientWidth === 0 || clientHeight === 0) return
				camera.aspect = clientWidth / clientHeight
				camera.updateProjectionMatrix()
				renderer.setSize(clientWidth, clientHeight, false)
			}

			resizeObserver = new ResizeObserver(resize)
			resizeObserver.observe(container)
			resize()

			const clock = new THREE.Clock()
			const targetCamera = new THREE.Vector3(0, 0, 7.5)

			const animate = () => {
				frameId = requestAnimationFrame(animate)
				const elapsed = clock.getElapsedTime()

				if (!prefersReducedMotion) {
					core.rotation.y = elapsed * 0.18
					core.rotation.x = Math.sin(elapsed * 0.25) * 0.12
					wireframe.rotation.copy(core.rotation)
					ring.rotation.z = elapsed * 0.08

					orbitals.forEach((orbital) => {
						const t = elapsed * orbital.speed + orbital.angle
						orbital.object.position.set(
							Math.cos(t) * orbital.radius,
							orbital.baseY + Math.sin(elapsed * 0.9 + orbital.angle) * 0.28,
							Math.sin(t) * orbital.radius,
						)
					})

					for (let i = 0; i < orbitals.length; i++) {
						const orbital = orbitals[i]
						const offset = i * 6
						linePositions[offset] = 0
						linePositions[offset + 1] = 0
						linePositions[offset + 2] = 0
						linePositions[offset + 3] = orbital.object.position.x
						linePositions[offset + 4] = orbital.object.position.y
						linePositions[offset + 5] = orbital.object.position.z
					}
					lineGeometry.attributes.position.needsUpdate = true
				}

				const parallaxX = pointer.active ? pointer.x * 0.55 : 0
				const parallaxY = pointer.active ? -pointer.y * 0.35 : 0
				targetCamera.set(parallaxX, 0.2 + parallaxY, 7.5)
				camera.position.lerp(targetCamera, 0.06)
				camera.lookAt(0, 0, 0)

				fundGroup.rotation.y = prefersReducedMotion
					? 0.35
					: Math.sin(elapsed * 0.12) * 0.08

				renderer.render(scene, camera)
			}

			animate()

			cleanupScene = () => {
				cancelAnimationFrame(frameId)
				themeObserver?.disconnect()
				coreGeometry.dispose()
				coreMaterial.dispose()
				wireMaterial.dispose()
				ringGeometry.dispose()
				ringMaterial.dispose()
				lineGeometry.dispose()
				lineMaterial?.dispose()
				orbitals.forEach((orbital) => {
					;(orbital.object.material as import('three').Material).dispose()
					orbital.texture.dispose()
				})
				renderer.dispose()
				if (renderer.domElement.parentNode === container) {
					container.removeChild(renderer.domElement)
				}
			}
		})()

		return () => {
			disposed = true
			cancelAnimationFrame(frameId)
			resizeObserver?.disconnect()
			cleanupScene?.()
			container.removeEventListener('pointermove', handlePointerMove)
			container.removeEventListener('pointerleave', handlePointerLeave)
		}
	}, [])

	return (
		<div
			ref={containerRef}
			className="mtf-hero-scene h-full min-h-[320px] w-full lg:min-h-0"
			aria-hidden
		/>
	)
}
