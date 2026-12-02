import { afterEach, describe, expect, it } from 'vitest'
import { setLanguage } from './stubs/obsidian'
import { tr } from '../src/i18n'
import { FORK_I18N } from '../src/i18nFork'

afterEach(() => setLanguage('en'))

describe('fork strings', () => {
	it('come in English, Chinese and Japanese with the same keys', () => {
		const keys = Object.keys(FORK_I18N.en ?? {}).sort()
		expect(keys.length).toBeGreaterThan(0)
		expect(Object.keys(FORK_I18N.zh ?? {}).sort()).toEqual(keys)
		expect(Object.keys(FORK_I18N.ja ?? {}).sort()).toEqual(keys)
	})

	it('are found by tr in the reader’s language', () => {
		setLanguage('zh')
		expect(tr('settings.page.search')).toBe(FORK_I18N.zh?.['settings.page.search'])
		setLanguage('ja')
		expect(tr('settings.page.search')).toBe(FORK_I18N.ja?.['settings.page.search'])
	})

	it('fall back to English in other languages', () => {
		setLanguage('de')
		expect(tr('settings.page.search')).toBe(FORK_I18N.en?.['settings.page.search'])
	})

	it('leave upstream strings alone', () => {
		setLanguage('zh')
		expect(tr('settings.default.music')).toBe('音乐')
	})

	it('fill in variables', () => {
		expect(tr('search.source.langs', { langs: 'ja' })).toContain('ja')
	})
})
