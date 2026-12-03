import type { ApiKeyName, ILibrarySettings } from './constants'
import { MAL_CLIENT_ID } from './malSync'
import { AnimeProvider } from './providers/anime'
import { AnimeAggregatorProvider } from './providers/animeAggregator'
import { AudiobookProvider } from './providers/audiobooks'
import { BookAggregatorProvider } from './providers/bookAggregator'
import { CertificateProvider } from './providers/certificates'
import { CinemetaEnricher } from './providers/cinemeta'
import { CollectibleProvider } from './providers/collectibles'
import { ComicsProvider } from './providers/comics'
import { ComicsAggregatorProvider } from './providers/comicsAggregator'
import { DeezerProvider } from './providers/deezer'
import { GameAggregatorProvider } from './providers/gameAggregator'
import { GameTrailerFinder } from './providers/gameTrailer'
import { GoogleBooksProvider } from './providers/googlebooks'
import { KitsuProvider } from './providers/kitsu'
import { MalProvider } from './providers/mal'
import { MangaProvider } from './providers/manga'
import { OmdbProvider } from './providers/omdb'
import { OpenLibraryProvider } from './providers/openlibrary'
import { RawgProvider } from './providers/rawg'
import type { ProviderRegistry } from './providers/registry'
import { SteamProvider } from './providers/steam'
import { TmdbEnricher } from './providers/tmdb'
import { RottenTomatoesEnricher } from './providers/wikidata'
import { WikidataComicProvider } from './providers/wikidataComics'
import { WikidataGameProvider } from './providers/wikidataGames'
import { gateSearch } from './searchSources'

// Fork: the plugin's providers, built once for the full registry (imports,
// refresh, matching: every source) and once for interactive search, where
// `on` says which search sources (src/searchSources.ts) are asked.
export interface ProviderEnv {
	apiKey: (name: ApiKeyName) => string
	settings: () => ILibrarySettings
	imdbConnected: () => boolean
}

export function registerProviders(registry: ProviderRegistry, env: ProviderEnv, on: (id: string) => boolean = () => true): void {
	const key = (name: ApiKeyName) => (): string => env.apiKey(name)
	// Cinemeta is keyless; TMDB runs first and wins where both have data
	registry.register(new OmdbProvider(key('omdbApiKey'), [new TmdbEnricher(key('tmdbApiKey')), new CinemetaEnricher(), new RottenTomatoesEnricher()], env.imdbConnected, on))
	registry.register(new BookAggregatorProvider(
		gateSearch(new GoogleBooksProvider(key('googleBooksApiKey')), 'googlebooks', on),
		gateSearch(new OpenLibraryProvider(), 'openlibrary', on),
		gateSearch(new AudiobookProvider(), 'audiobooks', on)
	))
	const trailers = new GameTrailerFinder(() => ({ id: env.apiKey('twitchClientId'), secret: env.apiKey('twitchClientSecret') }))
	registry.register(new GameAggregatorProvider(
		gateSearch(new RawgProvider(key('rawgApiKey'), trailers), 'rawg', on),
		gateSearch(new SteamProvider(trailers), 'steam', on),
		gateSearch(new WikidataGameProvider(), 'wikidata-games', on)
	))
	registry.register(gateSearch(new DeezerProvider(), 'deezer', on))
	registry.register(new CollectibleProvider(key('numistaApiKey'), on))
	registry.register(gateSearch(new CertificateProvider(), 'certificates', on))
	registry.register(new AnimeAggregatorProvider(
		gateSearch(new AnimeProvider(env.settings), 'anilist-anime', on),
		gateSearch(new MalProvider(() => MAL_CLIENT_ID, env.settings), 'mal', on),
		gateSearch(new KitsuProvider(env.settings), 'kitsu', on)
	))
	registry.register(new ComicsAggregatorProvider(
		gateSearch(new ComicsProvider(key('comicVineApiKey')), 'comicvine', on),
		gateSearch(new WikidataComicProvider(), 'wikidata-comics', on),
		gateSearch(new MangaProvider(env.settings), 'anilist-manga', on)
	))
}
