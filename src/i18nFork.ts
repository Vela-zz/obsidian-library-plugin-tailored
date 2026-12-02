// Fork: interface text this fork adds, kept apart from upstream's locale
// table in constants.ts so upstream merges stay clean. tr() looks here first;
// languages without an entry fall back to English.
export const FORK_I18N: Partial<Record<string, Record<string, string>>> = {
	en: {
		'settings.page.search': 'Search',
		'search.sources.desc': 'Choose which sources a search asks: fewer sources answer sooner. This only changes searching — notes already made still refresh from their source, and imports still use every source.',
		'search.medium.name': 'Include in Search everything',
		'search.medium.desc': 'Also switchable from the chips under the search box.',
		'search.medium.shared': 'Uses the same sources as {medium}.',
		'search.source.langs': 'Good for: {langs}',
		'search.source.needsKey': 'Asked only with its API key (API keys tab).',
		'search.source.needsImdb': 'Asked only while IMDb is connected.',
		'search.itunesStores.name': 'Apple Music storefronts',
		'search.itunesStores.desc': 'Two-letter storefront codes, asked in this order, e.g. jp,tw,us. Each has its own catalogue and title language: jp for Japanese, tw or hk for Chinese. The mainland cn storefront answers no searches.',
	},
	zh: {
		'settings.page.search': '搜索',
		'search.sources.desc': '选择搜索时要查询的来源：来源越少，结果越快。这里只影响搜索——已建好的笔记仍从原来源刷新，导入仍使用全部来源。',
		'search.medium.name': '加入“全局搜索”',
		'search.medium.desc': '也可以在搜索框下方的标签中切换。',
		'search.medium.shared': '与{medium}使用相同的来源。',
		'search.source.langs': '擅长：{langs}',
		'search.source.needsKey': '仅在填写 API 密钥后查询（API 密钥页）。',
		'search.source.needsImdb': '仅在连接 IMDb 时查询。',
		'search.itunesStores.name': 'Apple Music 地区商店',
		'search.itunesStores.desc': '两个字母的地区代码，按顺序查询，例如 jp,tw,us。各地区目录和标题语言不同：日文用 jp，中文用 tw 或 hk。中国大陆的 cn 商店不支持搜索。',
	},
	ja: {
		'settings.page.search': '検索',
		'search.sources.desc': '検索で問い合わせるソースを選びます。ソースが少ないほど結果が早く出ます。検索だけに影響し、作成済みのノートは元のソースから更新され、インポートはすべてのソースを使います。',
		'search.medium.name': '「すべて検索」に含める',
		'search.medium.desc': '検索ボックスの下のチップでも切り替えられます。',
		'search.medium.shared': '{medium}と同じソースを使います。',
		'search.source.langs': '得意な言語：{langs}',
		'search.source.needsKey': 'API キーを設定したときだけ問い合わせます（API キータブ）。',
		'search.source.needsImdb': 'IMDb に接続しているときだけ問い合わせます。',
		'search.itunesStores.name': 'Apple Music ストアフロント',
		'search.itunesStores.desc': '2 文字のストア コードを順番に問い合わせます（例：jp,tw,us）。ストアごとにカタログとタイトルの言語が異なります：日本語は jp、中国語は tw か hk。中国本土の cn ストアは検索に応答しません。',
	},
}
