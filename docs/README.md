# Documentation

The developers' index. The public home page on GitHub Pages,
<https://live-translation.frederickmadore.com/>, is [`index.html`](index.html) in this folder
([#252](https://github.com/fmadore/Live-translation/issues/252)); it links here as *Developer
documentation*, through GitHub, because Pages publishes this file only as raw Markdown once an
`index.html` exists. Pages publishes `docs/` and nothing above it, so a link from these guides to
a file elsewhere in the repository uses its GitHub URL; `src/lib/docsLinks.test.ts` fails on a
relative link that leaves `docs/`.

Jekyll renders every other Markdown page here with [`_layouts/default.html`](https://github.com/fmadore/Live-translation/blob/main/docs/_layouts/default.html),
which gives it the home page's masthead, palette and footer from
[`assets/site.css`](assets/site.css); [`assets/site.js`](assets/site.js) adds a `#` link to each
heading, the section being read in the bar under the masthead and an *On this page* list. The
user guides the home page lists are in [`_data/guides.yml`](https://github.com/fmadore/Live-translation/blob/main/docs/_data/guides.yml), which names them
*Guide* and lists the others at the foot of each; a new guide goes there and on the home page.

These guides describe `main` at **[2.3.2](https://github.com/fmadore/Live-translation/releases/tag/v2.3.2)**
(18 December 2026), which follows **[2.3.1](https://github.com/fmadore/Live-translation/releases/tag/v2.3.1)**
(15 December 2026) with recovery banners, Zoom echo suppression, OpenAI subtitle metering, quiet
`whisper.cpp` logging, a shared `helper-common` crate and Node 26 support on top of
**[2.3.0](https://github.com/fmadore/Live-translation/releases/tag/v2.3.0)**
(published on 14 December 2026 and live in the Microsoft Store): resumable local model
downloads, multi-stretch Silero speech detection, session keep-awake, a 180 s idle local model
cache, mid-session Bluetooth and default-device recovery (fixing Windows `RPC_E_CHANGED_MODE`),
Mistral spoken-language hints, real Gemini/Mistral usage metering, Gemini detected-language badges
with RTL rendering, and server `Retry-After` backoff. See the release sections
below for each version's notes and Store handoff, and the
[app reviews](app-review-2026-11-16.md) and [archive](archive/) for earlier audits.

## Using the app

- [Offline captions with Whisper and Cohere](local-whisper.md): models (Large v3 Turbo and
  Cohere Transcribe included), languages, offline setup, translation into English, speech
  detection, the graphics processor, pending audio and Stop.
- [Language coverage](language-coverage.md): translation targets, spoken-language selection and verification limits.
- [Audio checks](audio-device-testing.md) and [application capture](application-capture.md).
- [Meeting controls and profiles](usability.md): Pause, two caption languages and shortcuts.
- [Names and terms](names-and-terms.md): the spellings each engine is asked to favour, added
  one at a time, pasted or imported from a file, and exported.
- [Caption layout](caption-layout.md): overlay placement, reading modes and filler-word lists.
- [Captions in Zoom](zoom-captions.md): sharing one caption language with a Zoom meeting's
  caption bar.
- [LM Studio translation](lmstudio.md): local Whisper transcription with translation by a
  model in LM Studio, lifting Whisper's English-only limit.
- [Qwen LiveTranslate](qwen-livetranslate.md): setting up an Alibaba Cloud Model Studio API key
  (Singapore region) for 60 languages.
- [Transcript export](transcript-export.md) and [optional history](transcript-history.md).
- [Privacy](privacy.md), [accessibility checks](accessibility.md) and [interface localisation](localization.md).

## Development

- [Architecture](architecture.md), [Kalamu parity checklist](kalamu-parity.md) and [native Whisper build requirements](local-whisper.md#building).
- [macOS port](macos.md): what is implemented, the test build and the checklist for a first run
  on a Mac ([#195](https://github.com/fmadore/Live-translation/issues/195)), and the
  [Mac App Store submission](mac-app-store.md), with its
  [decision record](decisions/2026-11-05-mac-app-store.md).
- [Linux port](linux.md): system audio (an output's PulseAudio or PipeWire
  monitor), `.deb`/`.rpm`/AppImage packages, what is still to test and the checklist for a first
  run on a desktop.
- Design notes in [decisions/](decisions/): the
  [one-click fallback engine](decisions/2026-11-23-fallback-engine.md) for a cloud source that
  ends mid-session (shipped in 1.16.0, [#248](https://github.com/fmadore/Live-translation/issues/248)).
- Provider integration notes: [Gemini](gemini-live-api.md), [OpenAI translation](openai-realtime-api.md), [OpenAI subtitles](openai-transcribe-api.md), [Mistral](mistral-realtime-api.md), [DeepL](deepl-voice-api.md), [Qwen LiveTranslate](qwen-livetranslate-api.md).
  Research for a possible sixth cloud engine, not built:
  [Soniox](soniox-realtime-api.md) ([#250](https://github.com/fmadore/Live-translation/issues/250)).
- [Security policy](https://github.com/fmadore/Live-translation/blob/main/SECURITY.md),
  [roadmap](https://github.com/fmadore/Live-translation/blob/main/ROADMAP.md) and
  [release history](release-notes.md).
- [Repository statistics](repository-statistics.md): downloads per version and visits to the
  repository, recorded daily on the `stats` branch.

## Release 2.3.2 (18 December 2026)

- [Release notes](release-2.3.2.md): device-loss recovery banners, cleared reconnecting status,
  Zoom echo suppression, OpenAI subtitle metering, frozen history durations, quiet `whisper.cpp`
  logging, shared `helper-common` crate and Node 26 support
  ([#394](https://github.com/fmadore/Live-translation/pull/394),
  [#397](https://github.com/fmadore/Live-translation/pull/397),
  [#398](https://github.com/fmadore/Live-translation/pull/398)).
- [Release handoff](store-updates.md#release-232-handoff) and
  [the Store copy](store-listing.md).

## Release 2.3.1 (15 December 2026)

- [Release notes](release-2.3.1.md): the fixes from the audit of 2.3.0
  ([#369](https://github.com/fmadore/Live-translation/issues/369)–[#379](https://github.com/fmadore/Live-translation/issues/379)),
  for local helpers on Linux, caption times, device recovery, engine switches, the overlay and the
  running cost.
- [Release handoff](store-updates.md#release-231-handoff) and
  [the Store copy](store-listing.md).

## Release 2.3.0 (14 December 2026, live in the Microsoft Store)

- [Release notes](release-2.3.0.md): resumable model downloads with 256 MiB free-space check,
  multi-stretch Silero VAD, session keep-awake, 180 s idle local model cache and clean helper
  shutdown; mid-session Bluetooth and default-device recovery fixing Windows `RPC_E_CHANGED_MODE`;
  Mistral spoken-language hint, real Gemini/Mistral usage metering, Gemini detected-language chip
  with RTL rendering, and server `Retry-After` backoff.
- [Release handoff](store-updates.md#release-230-handoff) and
  [the Store copy](store-listing.md).

## Release 2.2.0 (11 December 2026, tagged on GitHub)

- [Release notes](release-2.2.0.md): reordered setup rail with collapsible sections, one-click
  saved overlay positions across monitors, one-click meeting profile loading and in-place updates;
  Names and terms (first 100 entries) and clean sentence-end turn finalisation on Gemini 4 Live
  Translate; local Silero Hybrid VAD pause detection on Gemini subtitles; refreshed 10-screenshot
  Store and guide visuals.
- [Release handoff](store-updates.md#release-220-handoff) and
  [the Store copy](store-listing.md).

## Release 2.1.1 (11 December 2026, tagged on GitHub)

- [Release notes](release-2.1.1.md): cloud-session keepalives, idle commits and silence flushes on
  quiet system audio across Gemini, OpenAI, Qwen, Mistral and DeepL; streaming helper-model
  hashing, Cohere helper reset, echo-filter punctuation, Names and terms import fixes and OpenAI
  spoken-language preservation.
- [Release handoff](store-updates.md#release-211-handoff) and
  [the Store copy](store-listing.md).

## Release 2.1.0 (11 December 2026, tagged on GitHub)

- [Release notes](release-2.1.0.md): names and terms up to 1,000 entries, pasted, imported from a
  file and exported; Gemini subtitles on Gemini Transcribe Live 1; Rehearse in the spoken
  language for subtitles.
- [Release handoff](store-updates.md#release-210-handoff) and
  [the Store copy](store-listing.md).

## Release 2.0.0 (9 December 2026, in the Store)

- [Release notes](release-2.0.0.md): Cohere Transcribe 2 on your computer, Cohere Nano and
  Cohere 2B beside Whisper's models; the local engine renamed *On this computer*.
- [Release handoff](store-updates.md#release-200-handoff).

## Release 1.18.2 (8 December 2026)

- [Release notes](release-1.18.2.md): a first Linux beta (`.deb`, `.rpm`, AppImage) with the
  opt-in new-version notice, and the operator window fitted to small screens.
- [Release handoff](store-updates.md#release-1182-handoff).

## Release 1.18.1 (7 December 2026, tagged on GitHub)

- [Release notes](release-1.18.1.md): the Mac overlay over full-screen apps again, no audio tick
  from a rehearsal, the overlay starting along the bottom, Room and Remote in saved transcripts,
  Settings… (⌘,) on a Mac.
- [Release handoff](store-updates.md#release-1181-handoff) and
  [the Store copy](store-listing.md).

## Release 1.18.0 (4 December 2026, live in the Store)

- [Release notes](release-1.18.0.md): Qwen LiveTranslate (Alibaba Cloud Model Studio, Singapore)
  as a fifth translation engine, in 60 caption languages.
- [Release handoff](store-updates.md#release-1180-handoff) and
  [the Store copy](store-listing.md).

## Release 1.17.1 (2 December 2026, in the Store until 1.18.0)

- [Release notes](release-1.17.1.md): Gemini translation on Gemini 4 Live Translate, a
  confirmation before Remove deletes a saved key, and links to the new documentation site.
- [Release handoff](store-updates.md#release-1171-handoff).

## Release 1.17.0 (30 November 2026, published; goes to the Store inside 1.17.1)

- [Release notes](release-1.17.0.md): a text size of its own for the operator window, and a
  Loudspeakers? reminder in the pre-flight checklist under Both sources.
- [Release handoff](store-updates.md#release-1170-handoff).

## Release 1.16.1 (24 November 2026, in the Store until 1.17.1)

- [Release notes](release-1.16.1.md): Gemini subtitles on Google's VERBATIM mode, as 1.16.0
  announced, and a segment Gemini ends without a final kept.
- [Release handoff](store-updates.md#release-1161-handoff) and
  [the Store copy](store-listing.md).

## Release 1.16.0 (23 November 2026, in the Store until 1.16.1)

- [Release notes](release-1.16.0.md): OpenAI subtitles, continuing a cloud source with offline
  Whisper when its engine stops, a spoken language for Gemini subtitles, Gemini subtitles that
  no longer repeat earlier speech, the first words after Start kept, and the fixes of the
  20 November audit.
- [Release handoff](store-updates.md#release-1160-handoff) and
  [what the Store submission needs](store-listing-next.md).

## Release 1.15.0 (tagged 17 November 2026, in the Store)

- [Release notes](release-1.15.0.md): a spending guard for cloud engines, markers and Find in
  the transcript, a notice on the overlay for breaks, opt-in system-wide Pause and overlay keys,
  a new-version notice for copies installed from GitHub, and the fixes of the
  [16 November app review](app-review-2026-11-16.md).
- [Release handoff](store-updates.md#release-1150-handoff).

## Release 1.14.0 (tagged 13 November 2026, replaced in the Store by 1.15.0)

- [Release notes](release-1.14.0.md): DeepL as an experimental fourth cloud translation engine
  (paid DeepL API plan only), Mistral reconnecting after a transcription timeout, and overlay rows
  that each show a line when both sources share a shallow strip.
- [Release handoff](store-updates.md#release-1140-handoff); 1.14.0.0 is live in the Store, read
  from the installed package on 17 November 2026. [DeepL notes](deepl-voice-api.md).

## Release 1.13.1 (tagged 11 November 2026, replaced by 1.14.0)

- [Release notes](release-1.13.1.md): the fixes from the Mac app's first run on a real Mac.
- [Release handoff](store-updates.md#release-1131-handoff); 1.13.1.0 was live in the Store from
  at least 13 November 2026 until 1.14.0.0 replaced it. The 1.13.1 Mac App Store submission was
  withdrawn on 23 November and replaced by 1.16.0.
  [Mac App Store screenshots](store-screenshots/README.md#mac-app-store-english).

## Release 1.12.0 (tagged 27 October 2026, replaced by 1.13.1)

- [Release notes](release-1.12.0.md) and [release handoff](store-updates.md#release-1120-handoff).

## Release 1.13.0 (tagged 10 November 2026, published on GitHub, never submitted)

- [Release notes](release-1.13.0.md): the Mac app, Whisper on the graphics processor,
  speech detection, Large v3 Turbo, names and terms for Gemini Transcribe and Whisper, and the
  prompt before audio first goes to a cloud provider.
- [Release handoff](store-updates.md#release-1130-handoff) and
  [what the Store submission needs](store-listing-next.md).
- Whisper on the graphics processor (Metal on a Mac, a Vulkan helper on Windows), bundled speech
  detection, loop and credit filters and Large v3 Turbo: [local Whisper](local-whisper.md#graphics-processor).

## Release 1.11.0 (replaced by 1.12.0) and earlier

- [Release notes](release-1.11.0.md) and [release handoff](store-updates.md#release-1110-handoff).
- 1.10.0: [release notes](release-1.10.0.md) and [release handoff](store-updates.md#release-1100-handoff).
- 1.9.0: [release notes](release-1.9.0.md) and [release handoff](store-updates.md#release-190-handoff).
- 1.8.0: [release notes](release-1.8.0.md) and [release handoff](store-updates.md#release-180-handoff).
- 1.7.1: [release notes](release-1.7.1.md) and [release handoff](store-updates.md#release-171-handoff).
- 1.7.0, GitHub only, which reached the Store as 1.7.1: [release notes](release-1.7.0.md) and [release handoff](store-updates.md#release-170-handoff).
- 1.6.1: [release notes](release-1.6.1.md) and [release handoff](store-updates.md#release-161-handoff).
- [Store copy in English, French and German](store-listing.md) and [screenshot plan](store-screenshots/README.md).
- [MSIX packaging](packaging-msix.md), [Store identity and acceptance](microsoft-store.md),
  [Partner Center walkthrough](partner-center-walkthrough.md).
