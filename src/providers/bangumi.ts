import { requestUrl } from 'obsidian'
import type { ILibrarySettings } from '../constants'
import { releasedDmy } from '../util'
import type { ContentProvider, ContentType, NormalizedMetadata, SearchResult } from './types'

// Fork: Bangumi (bgm.tv), keyless, strong for Chinese and Japanese anime,
// manga and games. Source ID: "bgm:<subject id>". Notes from it have no
// AniList or MyAnimeList id, so list sync and airing dates skip them.

export const BANGUMI_PREFIX = 'bgm:'

const API = 'https://api.bgm.tv'
// Bangumi asks every client to name itself.
const USER_AGENT = 'obsidian-library-plugin (https://github.com/venvk/obsidian-library-plugin)'
const LIMIT = 20

// Bangumi's subject types
const TYPE: Partial<Record<ContentType, number>> = { book: 1, comic: 1, music: 3, anime: 2, game: 4 }

type InfoValue = string | Array<{ k?: string; v?: string }>

interface Subject {
	id: number
	type?: number
	name?: string
	name_cn?: string
	summary?: string
	date?: string | null
	platform?: string
	series?: boolean
	eps?: number
	total_episodes?: number
	volumes?: number
	images?: { large?: string; common?: string; medium?: string }
	infobox?: Array<{ key: string; value: InfoValue }>
	rating?: { score?: number }
	meta_tags?: string[]
	nsfw?: boolean
}

// Bangumi's own tags that say what kind of thing a subject is or where it is from, not its genre.
const NOT_GENRES = new Set(['TV', 'WEB', 'OVA', 'OAD', '剧场版', '动画', '漫画', '游戏', '小说', '轻小说', '系列', '连载中', '已完结', '原创', '日本', '中国', '中国大陆', '中国香港', '中国台湾', '韩国', '美国', '欧美'])

function yearOf(date: string | null | undefined): number | null {
	const match = date?.match(/^(\d{4})/)
	return match ? Number(match[1]) : null
}

function values(value: InfoValue | undefined): string[] {
	if (value === undefined) return []
	if (typeof value === 'string') return [value]
	return value.map(item => item.v ?? '').filter(Boolean)
}

// "山田鐘人・アベツカサ（小学館…）" → ['山田鐘人', 'アベツカサ']
function names(value: InfoValue | undefined): string[] {
	return values(value)
		.flatMap(text => text.replace(/[（(][^)）]*[)）]/g, '').split(/[・、/／,，]/))
		.map(name => name.trim())
		.filter(Boolean)
}

function info(subject: Subject, ...keys: string[]): InfoValue | undefined {
	for (const key of keys) {
		const found = subject.infobox?.find(entry => entry.key === key)
		if (found) return found.value
	}
	return undefined
}

function unique(list: string[]): string[] {
	return list.filter((item, i) => list.indexOf(item) === i)
}

// "2023年5月12日" or "2023-05-12 日本" → "2023-05-12"
function isoDate(text: string | undefined): string {
	const match = text?.match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/)
	return match ? `${match[1] ?? ''}-${(match[2] ?? '').padStart(2, '0')}-${(match[3] ?? '').padStart(2, '0')}` : ''
}

export class BangumiProvider implements ContentProvider {
	readonly id = 'bangumi'
	readonly contentTypes: ContentType[] = ['anime', 'comic', 'game']

	constructor(private readonly prefs: () => Pick<ILibrarySettings, 'titleLanguage' | 'adultTitles'>) {}

	private async call<T>(path: string, body?: unknown): Promise<T | null> {
		try {
			const resp = await requestUrl({
				url: `${API}${path}`,
				method: body === undefined ? 'GET' : 'POST',
				headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
				...(body === undefined ? {} : { body: JSON.stringify(body) }),
				throw: false,
			})
			return resp.status === 200 ? (resp.json as T) : null
		} catch (e) {
			console.error('Library: Bangumi error', path, e)
			return null
		}
	}

	// The Chinese title, or the original with titles set to native; the other as a subtitle.
	private titles(subject: Subject): { title: string; other: string } {
		const original = subject.name ?? ''
		const chinese = subject.name_cn || original
		return this.prefs().titleLanguage === 'native' ? { title: original || chinese, other: chinese === original ? '' : chinese } : { title: chinese, other: chinese === original ? '' : original }
	}

	async search(query: string, type: ContentType): Promise<SearchResult[]> {
		const kind = TYPE[type]
		if (!kind) return []
		const json = await this.call<{ data?: Subject[] }>(`/v0/search/subjects?limit=${String(LIMIT)}`, { keyword: query, filter: { type: [kind], nsfw: this.prefs().adultTitles } })
		return (json?.data ?? [])
			// a manga's series, not each of its volumes; no novels or art books
			.filter(subject => type !== 'comic' || (subject.platform === '漫画' && subject.series !== false))
			.map(subject => {
				const { title, other } = this.titles(subject)
				return {
					provider: this.id,
					sourceId: `${BANGUMI_PREFIX}${String(subject.id)}`,
					title,
					year: yearOf(subject.date),
					cover: subject.images?.common ?? subject.images?.large ?? null,
					subtitle: [other, subject.platform].filter(Boolean).join(' · ') || null,
					raw: null,
				}
			})
	}

	async fetch(sourceId: string, type: ContentType): Promise<NormalizedMetadata | null> {
		const match = sourceId.match(/^bgm:(\d+)$/)
		if (!match) return null
		const subject = await this.call<Subject>(`/v0/subjects/${match[1] ?? ''}`)
		if (!subject || typeof subject.id !== 'number') return null
		const kind = subject.type ?? TYPE[type]
		const fields: Record<string, unknown> = {
			Name: this.titles(subject).title,
			Year: yearOf(subject.date),
			Genre: (subject.meta_tags ?? []).filter(tag => !NOT_GENRES.has(tag)),
			Creator: [],
			Cover: subject.images?.large ?? subject.images?.common ?? null,
			URL: `https://bgm.tv/subject/${String(subject.id)}`,
		}
		if (subject.summary) fields.Description = subject.summary
		if (typeof subject.rating?.score === 'number' && subject.rating.score > 0) fields['Rating Bangumi'] = subject.rating.score
		let total: number | null = null
		if (kind === 2) {
			fields.Creator = names(info(subject, '动画制作', '导演'))
			// eps: the main episodes; total_episodes adds specials
			const episodes = subject.eps || subject.total_episodes || 0
			total = episodes > 0 ? episodes : null
		} else if (kind === 1) {
			fields.Creator = unique([...names(info(subject, '原作', '作者')), ...names(info(subject, '作画'))])
			total = subject.volumes && subject.volumes > 0 ? subject.volumes : null
		} else if (kind === 4) {
			fields.Creator = names(info(subject, '游戏开发商', '开发'))
			fields.Genre = names(info(subject, '游戏类型'))
			const released = releasedDmy(isoDate(values(info(subject, '发行日期'))[0]) || subject.date)
			if (released) fields.Released = released
		}
		return { fields, progressTotal: total, imdbId: null }
	}
}
