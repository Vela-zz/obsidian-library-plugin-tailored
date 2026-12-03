import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { featureDefines } from './scripts/features.mjs'

export default defineConfig({
	// the same build-time switches as the build (features.json)
	define: featureDefines(),
	resolve: {
		// `obsidian` ships type declarations only; tests run against a small stub.
		alias: { obsidian: fileURLToPath(new URL('./tests/stubs/obsidian.ts', import.meta.url)) },
	},
	test: {
		environment: 'jsdom',
		include: ['tests/**/*.test.ts'],
		restoreMocks: true,
		setupFiles: ['tests/setup.ts'],
	},
})
