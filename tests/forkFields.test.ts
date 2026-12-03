import { describe, expect, it } from 'vitest'
import { FORK_FIELDS, resolveForkFields } from '../scripts/forkFields.mjs'

const json = (value: unknown, newline = false): string => JSON.stringify(value, null, '\t') + (newline ? '\n' : '')

describe('resolveForkFields: an upstream merge that conflicts in a version file', () => {
	it('takes upstream manifest.json and keeps the fork id, name and version', () => {
		const ours = json({ id: 'library-tailored', name: 'Library (Customized)', version: '2.8.0', minAppVersion: '1.8.7', description: 'old' })
		const theirs = json({ id: 'library', name: 'Library', version: '2.9.0', minAppVersion: '1.9.0', description: 'new' })
		expect(JSON.parse(resolveForkFields('manifest.json', ours, theirs))).toEqual({ id: 'library-tailored', name: 'Library (Customized)', version: '2.8.0', minAppVersion: '1.9.0', description: 'new' })
	})

	it('takes upstream package.json, dependencies included, and keeps the fork version', () => {
		const ours = json({ name: 'library', version: '2.8.0', devDependencies: { esbuild: '0.28.2' } }, true)
		const theirs = json({ name: 'library', version: '2.9.0', devDependencies: { esbuild: '0.29.0', vite: '^7' } }, true)
		expect(JSON.parse(resolveForkFields('package.json', ours, theirs))).toEqual({ name: 'library', version: '2.8.0', devDependencies: { esbuild: '0.29.0', vite: '^7' } })
	})

	it('takes upstream package-lock.json and keeps the fork version in both places', () => {
		const ours = json({ name: 'library', version: '2.8.0', packages: { '': { name: 'library', version: '2.8.0' } } }, true)
		const theirs = json({ name: 'library', version: '2.9.0', packages: { '': { name: 'library', version: '2.9.0', devDependencies: { a: '1' } }, 'node_modules/a': { version: '1.0.0' } } }, true)
		const merged = JSON.parse(resolveForkFields('package-lock.json', ours, theirs)) as { version: string; packages: Record<string, { version: string }> }
		expect(merged.version).toBe('2.8.0')
		expect(merged.packages['']?.version).toBe('2.8.0')
		expect(merged.packages['node_modules/a']?.version).toBe('1.0.0')
	})

	it('keeps every versions.json entry, the fork one winning where both list a version', () => {
		const ours = json({ '2.7.5': '1.8.7', '2.8.0': '1.8.7' })
		const theirs = json({ '2.7.5': '1.8.7', '2.7.6': '1.8.7', '2.8.0': '1.9.0' })
		expect(JSON.parse(resolveForkFields('versions.json', ours, theirs))).toEqual({ '2.7.5': '1.8.7', '2.7.6': '1.8.7', '2.8.0': '1.8.7' })
	})

	it('writes upstream layout: tabs, and a final newline only where upstream has one', () => {
		const ours = json({ id: 'x', name: 'X', version: '1.0.0' })
		expect(resolveForkFields('manifest.json', ours, json({ id: 'y', name: 'Y', version: '2.0.0' }))).toBe(json({ id: 'x', name: 'X', version: '1.0.0' }))
		expect(resolveForkFields('manifest.json', ours, json({ id: 'y', name: 'Y', version: '2.0.0' }, true))).toBe(json({ id: 'x', name: 'X', version: '1.0.0' }, true))
	})

	it('covers the files the sync resolves, and refuses others', () => {
		expect(Object.keys(FORK_FIELDS).sort()).toEqual(['manifest.json', 'package-lock.json', 'package.json', 'versions.json'])
		expect(() => resolveForkFields('styles.css', '', '')).toThrow(/styles\.css/)
	})
})
