import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from 'obsidian'
import { SearchEverythingModal, type SearchEverythingOptions } from '../src/ui/addContentModal'
import type { ContentProvider, ContentType, SearchResult } from '../src/providers/types'

const hit = (title: string): SearchResult => ({ provider: 'p', sourceId: title, title, year: null, cover: null, subtitle: null, raw: null })

function providerOf(type: ContentType): ContentProvider {
	return { id: type, contentTypes: [type], search: vi.fn(async () => [hit(`${type} hit`)]), fetch: vi.fn(async () => null) }
}

function setup(plan: ContentType[], extra: Partial<SearchEverythingOptions> = {}) {
	const providers = new Map<ContentType, ContentProvider>()
	const options: SearchEverythingOptions = {
		providerFor: (type) => {
			if (!providers.has(type)) providers.set(type, providerOf(type))
			return providers.get(type)
		},
		known: new Set(),
		folded: () => false,
		toggle: () => undefined,
		onPick: () => undefined,
		plan: () => plan,
		...extra,
	}
	return { modal: new SearchEverythingModal(new App(), options), providers }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('SearchEverythingModal', () => {
	it('asks only the media in the plan, in its order', async () => {
		const { modal, providers } = setup(['anime', 'music'])
		const found = modal.getSuggestions('frieren')
		await vi.advanceTimersByTimeAsync(400)
		const results = await found
		expect([...providers.keys()].sort()).toEqual(['anime', 'music'])
		expect(results[0]?.type).toBe('anime')
	})

	it('starts the search about a third of a second after typing stops', async () => {
		const { modal, providers } = setup(['anime'])
		void modal.getSuggestions('frieren')
		await vi.advanceTimersByTimeAsync(300)
		expect(providers.size).toBe(0)
		await vi.advanceTimersByTimeAsync(100)
		expect(providers.size).toBe(1)
	})

	it('redraws once for answers arriving together', async () => {
		const { modal } = setup(['anime', 'music', 'game'])
		const redraws = vi.fn()
		modal.inputEl.addEventListener('input', redraws)
		const found = modal.getSuggestions('zelda')
		await vi.advanceTimersByTimeAsync(400)
		await found
		await vi.advanceTimersByTimeAsync(500)
		expect(redraws).toHaveBeenCalledTimes(1)
	})

	describe('the media bar', () => {
		const on = new Set<ContentType>(['movie', 'anime'])
		const media = {
			all: ['movie', 'anime', 'music'] as ContentType[],
			isOn: (type: ContentType) => on.has(type),
			setOn: vi.fn((type: ContentType, value: boolean) => {
				if (value) on.add(type)
				else on.delete(type)
			}),
			describe: (type: ContentType) => `${type} sources`,
		}

		it('shows a chip per medium, marking the ones turned off', () => {
			const { modal } = setup(['movie', 'anime'], { media })
			modal.onOpen()
			const chips = Array.from(modal.modalEl.querySelectorAll<HTMLElement>('.library-search-medium'))
			expect(chips.map(chip => chip.dataset.type)).toEqual(['movie', 'anime', 'music'])
			expect(chips.map(chip => chip.hasClass('is-off'))).toEqual([false, false, true])
			expect(chips[0]?.getAttribute('aria-label')).toBe('movie sources')
		})

		it('turns a medium on or off with a click and searches again', () => {
			const { modal } = setup(['movie', 'anime'], { media })
			modal.onOpen()
			const again = vi.fn()
			modal.inputEl.addEventListener('input', again)
			modal.modalEl.querySelector<HTMLElement>('.library-search-medium[data-type="music"]')?.click()
			expect(media.setOn).toHaveBeenCalledWith('music', true)
			expect(modal.modalEl.querySelector('.library-search-medium[data-type="music"]')?.hasClass('is-off')).toBe(false)
			expect(again).toHaveBeenCalled()
		})
	})
})
