import { requestUrl } from 'obsidian'
import type { Recommendation } from '../recommendations'
import { SEARCH_BUDGET_MS, within } from '../util'
import type { ContentProvider, ContentType, NormalizedMetadata, SearchResult } from './types'

// Fork: albums from the iTunes Search API (Apple Music's catalogue), keyless.
// Each storefront has its own catalogue and names: Japanese titles in jp,
// Chinese in tw/hk. The mainland cn storefront answers no searches.
// Source ID: "itunes:<storefront>:<collectionId>", the storefront a lookup needs.

export const ITUNES_PREFIX = 'itunes:'
export const DEFAULT_ITUNES_STORES = ['jp', 'tw', 'us']

const BASE = 'https://itunes.apple.com'
const PER_STORE = 15

interface ItunesCollection {
	wrapperType?: string
	collectionType?: string
	collectionId?: number
	collectionName?: string
	collectionCensoredName?: string
	artistId?: number
	artistName?: string
	releaseDate?: string
	trackCount?: number
	primaryGenreName?: string
	artworkUrl100?: string
	collectionViewUrl?: string
}

interface ItunesTrack {
	wrapperType?: string
	kind?: string
	trackName?: string
	trackNumber?: number
	discNumber?: number
	trackTimeMillis?: number
}

interface ItunesAnswer {
	resultCount?: number
	results?: Array<ItunesCollection & ItunesTrack>
}

// "jp, TW; us" → ['jp', 'tw', 'us']; nothing usable → the defaults.
export function parseStores(value: string): string[] {
	const codes = value.toLowerCase().split(/[\s,;]+/).filter(code => /^[a-z]{2}$/.test(code))
	const unique = codes.filter((code, i) => codes.indexOf(code) === i)
	return unique.length > 0 ? unique : [...DEFAULT_ITUNES_STORES]
}

// Apple's only other interface language is Japanese.
function langFor(store: string): string {
	return store === 'jp' ? 'ja_jp' : 'en_us'
}

function artwork(url: string | undefined, size: number): string | null {
	if (!url) return null
	return url.replace(/\/\d+x\d+bb\.(jpg|png)$/, `/${String(size)}x${String(size)}bb.$1`)
}

function yearOf(date: string | undefined): number | null {
	const match = date?.match(/^(\d{4})/)
	return match ? Number(match[1]) : null
}

// "Intentions - Single" → "Intentions", "Single"
function splitKind(name: string): { title: string; kind: string | null } {
	const match = name.match(/^(.*) - (Single|EP)$/)
	return match ? { title: match[1] ?? name, kind: match[2] ?? null } : { title: name, kind: null }
}

function parseId(sourceId: string): { store: string; id: string } | null {
	const match = sourceId.match(/^itunes:([a-z]{2}):(\d+)$/)
	return match ? { store: match[1] ?? '', id: match[2] ?? '' } : null
}

async function ask(path: string, params: Record<string, string>): Promise<ItunesAnswer | null> {
	const resp = await requestUrl({ url: `${BASE}${path}?${new URLSearchParams(params).toString()}`, throw: false })
	return resp.status === 200 ? (resp.json as ItunesAnswer) : null
}

export class ITunesProvider implements ContentProvider {
	readonly id = 'itunes'
	readonly contentTypes: ContentType[] = ['music']

	constructor(private readonly stores: () => string[] = () => DEFAULT_ITUNES_STORES) {}

	async search(query: string): Promise<SearchResult[]> {
		const stores = this.stores()
		const answers = await Promise.all(stores.map(store => within(this.searchStore(query, store), SEARCH_BUDGET_MS, [])))
		const seen = new Set<string>()
		const out: SearchResult[] = []
		for (const result of answers.flat()) {
			const id = result.sourceId.split(':')[2] ?? ''
			if (seen.has(id)) continue
			seen.add(id)
			out.push(result)
		}
		return out
	}

	private async searchStore(query: string, store: string): Promise<SearchResult[]> {
		try {
			const answer = await ask('/search', { term: query, entity: 'album', country: store, lang: langFor(store), limit: String(PER_STORE) })
			return (answer?.results ?? [])
				.filter(item => item.wrapperType === 'collection' && typeof item.collectionId === 'number' && item.collectionName)
				.map(item => {
					const { title, kind } = splitKind(item.collectionName ?? '')
					return {
						provider: this.id,
						sourceId: `${ITUNES_PREFIX}${store}:${String(item.collectionId)}`,
						title,
						year: yearOf(item.releaseDate),
						cover: artwork(item.artworkUrl100, 600),
						subtitle: [item.artistName, store.toUpperCase()].filter(Boolean).join(' · '),
						raw: null,
						...(kind ? { badge: kind } : {}),
					}
				})
		} catch (e) {
			console.error('Library: iTunes search error', store, e)
			return []
		}
	}

	async fetch(sourceId: string): Promise<NormalizedMetadata | null> {
		const parsed = parseId(sourceId)
		if (!parsed) return null
		try {
			const answer = await ask('/lookup', { id: parsed.id, entity: 'song', country: parsed.store, lang: langFor(parsed.store), limit: '200' })
			const results = answer?.results ?? []
			const album = results.find(item => item.wrapperType === 'collection')
			if (!album?.collectionName) return null
			const songs = results
				.filter(item => item.wrapperType === 'track' && item.trackName)
				.sort((a, b) => (a.discNumber ?? 1) - (b.discNumber ?? 1) || (a.trackNumber ?? 0) - (b.trackNumber ?? 0))
			const fields: Record<string, unknown> = {
				Name: splitKind(album.collectionName).title,
				Year: yearOf(album.releaseDate),
				Creator: album.artistName ? [album.artistName] : [],
				Genre: album.primaryGenreName ? [album.primaryGenreName] : [],
				Cover: artwork(album.artworkUrl100, 1200),
			}
			if (album.collectionViewUrl) fields['URL'] = album.collectionViewUrl.replace(/\?.*$/, '')
			// tracks to tick and rate; a one-track single has none
			if (songs.length > 1) fields['Tracks'] = songs.map(song => ({ title: song.trackName ?? '' }))
			const millis = songs.reduce((sum, song) => sum + (song.trackTimeMillis ?? 0), 0)
			if (millis > 0) fields['Runtime'] = Math.max(1, Math.round(millis / 60000))
			const total = songs.length || album.trackCount || 1
			return { fields, progressTotal: total, imdbId: null }
		} catch (e) {
			console.error('Library: iTunes fetch error', e)
			return null
		}
	}
}

// iTunes has no similar albums: the artist's other albums, from the same storefront.
export async function itunesMoreFromArtist(sourceId: string, limit = 10): Promise<Array<Recommendation & { sourceId: string }>> {
	const parsed = parseId(sourceId)
	if (!parsed) return []
	try {
		const album = (await ask('/lookup', { id: parsed.id, country: parsed.store }))?.results?.[0]
		if (typeof album?.artistId !== 'number') return []
		const albums = await ask('/lookup', { id: String(album.artistId), entity: 'album', country: parsed.store, lang: langFor(parsed.store), limit: String(limit + 1) })
		return (albums?.results ?? [])
			.filter(item => item.wrapperType === 'collection' && typeof item.collectionId === 'number' && String(item.collectionId) !== parsed.id)
			.slice(0, limit)
			.map(item => ({
				title: splitKind(item.collectionName ?? '').title,
				year: yearOf(item.releaseDate),
				cover: artwork(item.artworkUrl100, 600),
				type: 'music' as ContentType,
				sourceId: `${ITUNES_PREFIX}${parsed.store}:${String(item.collectionId)}`,
			}))
	} catch {
		return []
	}
}
