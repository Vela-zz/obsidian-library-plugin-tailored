# Customized Obsidian Library plugin

A customized build of [Library](https://github.com/venvk/obsidian-library-plugin), the Obsidian plugin by [venvk](https://github.com/venvk) that keeps movies, series, anime, manga, books, games, comics and music as notes in a gallery of covers.

It adds the changes listed below. Everything else is the original plugin: for what it does and how to use it, read the [original README](https://github.com/venvk/obsidian-library-plugin#readme) and [wiki](https://github.com/venvk/obsidian-library-plugin/wiki).

If you just want the plugin, install the original from Obsidian's Community plugins. If you find it useful, please [support the original project](https://github.com/venvk/obsidian-library-plugin#support).

## Changes

- **Search sources you can turn off.** A Search tab in the settings has a switch for each medium and for each source, with the languages the source is good at and whether it needs an API key. Chips under the search box turn a medium on or off for the current search. Search starts 350 ms after you stop typing (was 1 s) and redraws once when several sources answer together. Imports, refresh and sync still use every source.
- **Bangumi for anime, manga and games**, no key. Titles come in Chinese, or in the original language when titles are set to *native*, with the studio, writer and artist or developer, genres, episode count, `Rating Bangumi` and the Chinese summary. Bangumi's results come first for Chinese and Japanese searches. An anime note made from Bangumi has no AniList or MyAnimeList id, so list sync and airing dates skip it: pick the AniList result when you need those.
- **Apple Music for albums**, no key. Searched first, on the storefronts set in the Search tab (`jp, tw, us` by default), with tracks in disc order, running time, a large cover and the Apple Music link. Put `us` first to get Western artists' names in English rather than katakana. Deezer is still searched after it, and older Deezer notes still refresh.
- **NFT support left out of the build**: no NFT settings tab, no Etherscan or OpenSea key, no NFT commands, no wallet imports, and the code that asks blockchain explorers and NFT services isn't in `main.js`. NFT notes already in a vault stay and still show, their pictures loading from where they are stored. The switch is `"nft"` in `features.json`.
- **Development**: tests, CI, tag-driven releases and a script to merge upstream changes. See [DEVELOPMENT.md](DEVELOPMENT.md).

Version numbers continue from the original's 2.7.5 but follow this build's own changes, so they don't match the original's releases.

## Install

This build is its own plugin, **Library (Customized)** with the id `library-tailored`, so Obsidian never replaces it with an update of the original. It reads the same notes, but it uses the same `library` code block and Library tab as the original, so keep only one of the two turned on. Notes made from Bangumi or Apple Music refresh only with this build.

- With [BRAT](https://github.com/TfTHacker/obsidian42-brat): add `Vela-zz/obsidian-library-plugin-tailored`.
- By hand: copy `main.js`, `manifest.json` and `styles.css` from a [release](https://github.com/Vela-zz/obsidian-library-plugin-tailored/releases) into `.obsidian/plugins/library-tailored/` in your vault.

Coming from the original in the same vault:

1. Turn the original Library off in *Settings → Community plugins*.
2. Copy `.obsidian/plugins/library/data.json` to `.obsidian/plugins/library-tailored/data.json`, to keep your settings, API keys and connected accounts.
3. Turn on Library (Customized). Hotkeys set for Library commands need setting again.

Each release names the version of the original it is based on.

## Privacy

Same as the [original](https://github.com/venvk/obsidian-library-plugin#privacy), without the NFT import hosts, plus these:

| Hosts | Use | Data sent |
| --- | --- | --- |
| `api.bgm.tv`, `lain.bgm.tv` | Bangumi search, details and covers | Search text or Bangumi id |
| `itunes.apple.com`, `is1-ssl.mzstatic.com` to `is5-ssl.mzstatic.com` | Apple Music album search, details and covers | Search text or album id, storefront |

## License

[MIT](LICENSE), as the original.
