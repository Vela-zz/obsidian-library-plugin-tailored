// Runs `fn` once, `ms` after the first of a burst of schedule() calls.
export interface Coalesced {
	schedule(): void
	cancel(): void
}

export function coalesce(fn: () => void, ms: number): Coalesced {
	let timer: number | null = null
	return {
		schedule(): void {
			if (timer !== null) return
			timer = window.setTimeout(() => {
				timer = null
				fn()
			}, ms)
		},
		cancel(): void {
			if (timer !== null) window.clearTimeout(timer)
			timer = null
		},
	}
}
