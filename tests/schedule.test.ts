import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { coalesce } from '../src/schedule'

describe('coalesce', () => {
	beforeEach(() => vi.useFakeTimers())
	afterEach(() => vi.useRealTimers())

	it('runs once for a burst of calls, after the wait', () => {
		const fn = vi.fn()
		const run = coalesce(fn, 100)
		run.schedule()
		run.schedule()
		run.schedule()
		expect(fn).not.toHaveBeenCalled()
		vi.advanceTimersByTime(100)
		expect(fn).toHaveBeenCalledTimes(1)
	})

	it('runs again for calls after the first burst', () => {
		const fn = vi.fn()
		const run = coalesce(fn, 100)
		run.schedule()
		vi.advanceTimersByTime(100)
		run.schedule()
		vi.advanceTimersByTime(100)
		expect(fn).toHaveBeenCalledTimes(2)
	})

	it('drops a pending run when cancelled', () => {
		const fn = vi.fn()
		const run = coalesce(fn, 100)
		run.schedule()
		run.cancel()
		vi.advanceTimersByTime(500)
		expect(fn).not.toHaveBeenCalled()
	})
})
