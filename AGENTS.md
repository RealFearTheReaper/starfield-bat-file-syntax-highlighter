# AGENTS.md

Engineering guidelines for contributors working on `starfield-bat-file-syntax-highlighter`.

## Architecture

- `package.json`: Extension manifest, `starfield-batch` language contribution, `.sfbat` extension, path `filenamePatterns`, portable `firstLine` header trigger, and grammar registration.
- `starfield-batch.tmLanguage.json`: Linear-time TextMate grammar (`source.starfield-batch`) tokenizing comments, FormID reference commands (`#ref-commands`), strings with inline Papyrus `cgf` calls (`#strings`), named target commands (`#commands`), Bethesda INI keys (`#ini-settings`), hex FormIDs (`#hex-ids`), numbers, and arguments.
- `language-configuration.json`: Line comment (`;`), bracket pairs, and auto-closing double quotes.
- `assets/syntax-dark.png` & `assets/syntax-light.png`: 2x Retina (`2400x496`) adaptive dark/light workflow banners referenced by `README.md`.
- `test/grammar.test.js`: Zero-dependency Node unit test suite run via `npm test`.
- `test/verifyVsix.js`: Pure-Node ZIP Central Directory verifier checking packaged `.vsix` contents.

## Grammar & Portability Invariants

- **Keep `#ref-commands` ahead of `#strings` and `#commands`:** Both quoted (`"0001C21C".addtofaction`) and unquoted (`00000014.additem`, `14.modav`) FormID targets must match `#ref-commands` before `#strings` or `#commands` can capture them.
- **Single-line strings & colon-namespaced Papyrus calls:** `repository.strings.end` must remain `"\"|$"` so an unclosed quote never bleeds into subsequent lines, and the nested `cgf` rule must allow colon-separated namespaces (`Namespace:Sub:Script.Func`).
- **Portable `firstLine` regex:** Never use ES2025 inline modifiers such as `(?i:...)` in `package.json` `firstLine`; use portable character classes (`[Ss][Tt]...`) that compile cleanly across Node/V8 and Oniguruma.

## Activation Collision Guardrails

- Never broaden `filenamePatterns` to `**/Starfield/*.txt` or similar wildcard roots that match `%LOCALAPPDATA%\Starfield\Plugins.txt` or `Documents\My Games\Starfield\`.

## VSIX Packaging Guardrails

- `@vscode/vsce` rejects `.svg` images in `README.md`. Keep the adaptive dark/light workflow banners as 2x PNGs (`2400x496`) and ensure zero `.svg` files remain in `README.md` or inside the packaged `.vsix`.

## Verification Commands

```sh
npm test
npx --yes @vscode/vsce package --no-dependencies
node test/verifyVsix.js
```

## Public Repository Hygiene

- Never commit personal OS usernames, local machine paths, private Drive URLs, or credentials into any repository file or test fixture.
