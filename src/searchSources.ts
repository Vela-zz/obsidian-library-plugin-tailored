import type { ApiKeyName } from './constants'
import type { ContentType, SearchResult } from './providers/types'

// Fork: which search sources each medium asks, and which of them are on.
// A source turned off is skipped by both searches (Search everything and a
// category's own search); notes it already made still refresh from it.

export interface SearchSource {
	id: string
	name: string
	media: ContentType[]
	// asked only with one of these keys set
	keys?: ApiKeyName[]
	// asked only while the IMDb connector is signed in
	needsImdb?: boolean
	// languages it is good at, as shown in the settings
	langs?: string
}

const FILM: ContentType[] = ['movie', 'series']

export const SEARCH_SOURCES: readonly SearchSource[] = [
	{ id: 'imdb', name: 'IMDb', media: FILM, needsImdb: true },
	{ id: 'omdb', name: 'OMDb', media: FILM, keys: ['omdbApiKey'], langs: 'en' },
	{ id: 'cinemeta', name: 'Cinemeta', media: FILM, langs: 'en' },
	{ id: 'wikidata-film', name: 'Wikidata', media: FILM, langs: 'multi' },
	{ id: 'anilist-anime', name: 'AniList', media: ['anime'], langs: 'en, ja' },
	{ id: 'mal', name: 'MyAnimeList', media: ['anime'], langs: 'en, ja' },
	{ id: 'kitsu', name: 'Kitsu', media: ['anime'], langs: 'en, ja' },
	{ id: 'bangumi-anime', name: 'Bangumi', media: ['anime'], langs: 'zh, ja' },
	{ id: 'googlebooks', name: 'Google Books', media: ['book'], keys: ['googleBooksApiKey'], langs: 'multi' },
	{ id: 'openlibrary', name: 'Open Library', media: ['book'], langs: 'en' },
	{ id: 'audiobooks', name: 'Audible · Apple Books · LibriVox · Internet Archive', media: ['book'], langs: 'en' },
	{ id: 'comicvine', name: 'Comic Vine', media: ['comic'], keys: ['comicVineApiKey'], langs: 'en' },
	{ id: 'wikidata-comics', name: 'Wikidata', media: ['comic'], langs: 'multi' },
	{ id: 'anilist-manga', name: 'AniList', media: ['comic'], langs: 'en, ja' },
	{ id: 'bangumi-manga', name: 'Bangumi', media: ['comic'], langs: 'zh, ja' },
	{ id: 'itunes', name: 'Apple Music (iTunes)', media: ['music'], langs: 'multi, by storefront' },
	{ id: 'deezer', name: 'Deezer', media: ['music'], langs: 'multi' },
	{ id: 'rawg', name: 'RAWG', media: ['game'], keys: ['rawgApiKey'], langs: 'en' },
	{ id: 'steam', name: 'Steam', media: ['game'], langs: 'en' },
	{ id: 'wikidata-games', name: 'Wikidata', media: ['game'], langs: 'multi' },
	{ id: 'bangumi-games', name: 'Bangumi', media: ['game'], langs: 'zh, ja' },
	{ id: 'pokemon', name: 'Pokémon TCG (TCGdex)', media: ['collectible'], langs: 'en' },
	{ id: 'mtg', name: 'Magic (Scryfall)', media: ['collectible'], langs: 'en' },
	{ id: 'ygo', name: 'Yu-Gi-Oh! (YGOPRODeck)', media: ['collectible'], langs: 'en' },
	{ id: 'numista', name: 'Numista', media: ['collectible'], keys: ['numistaApiKey'], langs: 'en' },
	{ id: 'certificates', name: 'Certificate link', media: ['certificate'] },
]

// Search everything: a group per medium, in this order.
export const SEARCH_ORDER: ContentType[] = ['movie', 'series', 'anime', 'book', 'comic', 'music', 'game', 'collectible', 'certificate']

export interface SearchSettings {
	// source ids turned off
	disabledSources: string[]
	// media Search everything leaves out
	searchSkipMedia: string[]
}

export function sourcesFor(type: ContentType): SearchSource[] {
	return SEARCH_SOURCES.filter(source => source.media.includes(type))
}

export function isSourceOn(settings: SearchSettings, id: string): boolean {
	return !settings.disabledSources.includes(id)
}

export function setSourceOn(settings: SearchSettings, id: string, on: boolean): void {
	settings.disabledSources = settings.disabledSources.filter(other => other !== id)
	if (!on) settings.disabledSources.push(id)
}

export function isMediumOn(settings: SearchSettings, type: ContentType): boolean {
	return !settings.searchSkipMedia.includes(type)
}

export function setMediumOn(settings: SearchSettings, type: ContentType, on: boolean): void {
	settings.searchSkipMedia = settings.searchSkipMedia.filter(other => other !== type)
	if (!on) settings.searchSkipMedia.push(type)
}

export function activeSources(settings: SearchSettings, type: ContentType): SearchSource[] {
	return sourcesFor(type).filter(source => isSourceOn(settings, source.id))
}

// The media Search everything asks, in order: turned on, with a source on.
export function searchPlan(settings: SearchSettings): ContentType[] {
	return SEARCH_ORDER.filter(type => isMediumOn(settings, type) && activeSources(settings, type).length > 0)
}

export type SourceStatus = 'ready' | 'needs-key' | 'needs-imdb'

// Whether a source on would be asked at all, as the settings explain it.
export function sourceStatus(source: SearchSource, env: { hasKey: (name: ApiKeyName) => boolean; imdbConnected: boolean }): SourceStatus {
	if (source.needsImdb && !env.imdbConnected) return 'needs-imdb'
	if (source.keys && !source.keys.some(name => env.hasKey(name))) return 'needs-key'
	return 'ready'
}

export function normalizeSearchSettings(settings: SearchSettings): void {
	const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
	settings.disabledSources = strings(settings.disabledSources)
	settings.searchSkipMedia = strings(settings.searchSkipMedia)
}

interface Searchable {
	search(query: string, type: ContentType): Promise<SearchResult[]>
}

// The provider itself, whose search answers nothing while the source is off.
export function gateSearch<T extends Searchable>(provider: T, id: string, isOn: (id: string) => boolean): T {
	const search = provider.search.bind(provider)
	provider.search = (query, type) => isOn(id) ? search(query, type) : Promise.resolve([])
	return provider
}
