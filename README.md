# Library (personal build)

A personal build of [Library](https://github.com/venvk/obsidian-library-plugin), the Obsidian plugin by [venvk](https://github.com/venvk) that keeps movies, series, anime, manga, books, games, comics and music as notes in a gallery of covers.

It adds a few changes I wanted for my own use. Everything else is the original plugin: for what it does and how to use it, read the [original README](https://github.com/venvk/obsidian-library-plugin#readme) and [wiki](https://github.com/venvk/obsidian-library-plugin/wiki).

If you just want the plugin, install the original from Obsidian's Community plugins. If you find it useful, please [support the original project](https://github.com/venvk/obsidian-library-plugin#support).

## Changes

- **Search sources you can turn off.** A Search tab in the settings has a switch for each medium and for each source, with the languages the source is good at and whether it needs an API key. Chips under the search box turn a medium on or off for the current search. Search starts 350 ms after you stop typing (was 1 s) and redraws once when several sources answer together. Imports, refresh and sync still use every source.
- **Bangumi for anime, manga and games**, no key. Titles come in Chinese, or in the original language when titles are set to *native*, with the studio, writer and artist or developer, genres, episode count, `Rating Bangumi` and the Chinese summary. Bangumi's results come first for Chinese and Japanese searches. An anime note made from Bangumi has no AniList or MyAnimeList id, so list sync and airing dates skip it: pick the AniList result when you need those.
- **Apple Music for albums**, no key. Searched first, on the storefronts set in the Search tab (`jp, tw, us` by default), with tracks in disc order, running time, a large cover and the Apple Music link. Put `us` first to get Western artists' names in English rather than katakana. Deezer is still searched after it, and older Deezer notes still refresh.
- **Development**: tests, CI, release-please versioning and a script to merge upstream changes. See [DEVELOPMENT.md](DEVELOPMENT.md).

Version numbers continue from the original's 2.7.5 but follow this build's own changes, so they don't match the original's releases.

## Install

This build has the same plugin id (`library`) as the original and replaces it: install one or the other. Your notes stay the same Markdown, but notes made from Bangumi or Apple Music refresh only with this build.

- With [BRAT](https://github.com/TfTHacker/obsidian42-brat): add `Vela-zz/obsidian-library-plugin-tailored`.
- By hand: copy `main.js`, `manifest.json` and `styles.css` from a [release](https://github.com/Vela-zz/obsidian-library-plugin-tailored/releases) into `.obsidian/plugins/library/` in your vault.

## Privacy

Same as the [original](https://github.com/venvk/obsidian-library-plugin#privacy), plus these hosts:

| Hosts | Use | Data sent |
| --- | --- | --- |
| `api.bgm.tv`, `lain.bgm.tv` | Bangumi search, details and covers | Search text or Bangumi id |
| `itunes.apple.com`, `is1-ssl.mzstatic.com` to `is5-ssl.mzstatic.com` | Apple Music album search, details and covers | Search text or album id, storefront |

## License

[MIT](LICENSE), as the original.
