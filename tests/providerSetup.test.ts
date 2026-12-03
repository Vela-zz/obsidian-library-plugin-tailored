import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestUrl } from 'obsidian'
import { ProviderRegistry } from '../src/providers/registry'
import { registerProviders, type ProviderEnv } from '../src/providerSetup'
import { DEFAULT_SETTINGS } from '../src/constants'
import { SEARCH_ORDER } from '../src/searchSources'

const env: ProviderEnv = {
	apiKey: () => 'key',
	settings: () => DEFAULT_SETTINGS,
	imdbConnected: () => true,
}

beforeEach(() => {
	vi.mocked(requestUrl).mockReset()
	vi.mocked(requestUrl).mockResolvedValue({ status: 404, headers: {}, text: '', json: null, arrayBuffer: new ArrayBuffer(0) })
})

describe('registerProviders', () => {
	it('registers a provider for every medium Search everything covers', () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env)
		for (const type of SEARCH_ORDER) expect(registry.forType(type), type).not.toBeNull()
	})

	it('asks no source at all when every source is off', async () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env, () => false)
		for (const type of SEARCH_ORDER) {
			const query = type === 'certificate' ? 'https://example.com/badge' : 'query'
			expect(await registry.forType(type)?.search(query, type), type).toEqual([])
		}
		expect(requestUrl).not.toHaveBeenCalled()
	})

	it('asks only the sources turned on', async () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env, (id) => id === 'steam')
		await registry.forType('game')?.search('Hades', 'game')
		await registry.forType('anime')?.search('Frieren', 'anime')
		const urls = vi.mocked(requestUrl).mock.calls.map(([param]) => (typeof param === 'string' ? param : param.url))
		expect(urls.length).toBeGreaterThan(0)
		for (const url of urls) expect(url).toContain('steampowered.com')
	})
})
