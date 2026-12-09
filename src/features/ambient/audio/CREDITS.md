# Ambient sound credits

Since 2026-12-09, seven loops come from the same sources the reference site
[vibe-space-studio.vercel.app](https://vibe-space-studio.vercel.app) streams (owner's request).
`keyboard.mp3` has no counterpart there and stays the CC0/public-domain Wikimedia Commons recording.

| File | Source | Licence (as stated by the repo) | Processing |
|---|---|---|---|
| `rain.mp3` | [karthiknvd/noctune `sounds/rain.mp3`](https://github.com/karthiknvd/noctune) | README: "open-source, free to download, modify and build your own versions" (no LICENSE file) | none — original file, byte-identical |
| `thunder.mp3` | [karthiknvd/noctune `sounds/thunder.mp3`](https://github.com/karthiknvd/noctune) | same as above | none — original file, byte-identical |
| `wind.mp3` | [karthiknvd/noctune `sounds/wind.mp3`](https://github.com/karthiknvd/noctune) | same as above | none — original file, byte-identical |
| `forest.mp3` | [karthiknvd/noctune `sounds/forest.mp3`](https://github.com/karthiknvd/noctune) | same as above | none — original file, byte-identical |
| `campfire.mp3` | [karthiknvd/noctune `sounds/campfire.mp3`](https://github.com/karthiknvd/noctune) | same as above | none — original file, byte-identical |
| `ocean.mp3` | [bradtraversy/ambient-sound-mixer `audio/ocean.mp3`](https://github.com/bradtraversy/ambient-sound-mixer) | README: MIT; sounds "sourced from royalty-free libraries" (original source not named) | none — original file, byte-identical |
| `cafe.mp3` | [bradtraversy/ambient-sound-mixer `audio/cafe.mp3`](https://github.com/bradtraversy/ambient-sound-mixer) | same as above | none — original file, byte-identical |
| `keyboard.mp3` | [File:Laptop keyboard.ogg](https://commons.wikimedia.org/wiki/File:Laptop_keyboard.ogg) — russiandoll (via pdsounds.org) | Public domain | 1.5–62.5 s, 60 s loop, soft limiter |

> ⚠️ The noctune and ambient-sound-mixer files do not name their original recordings, so their
> licence chain cannot be verified the way CC0 can. Before a commercial launch, swap them back to
> verified CC0 sources (previous CC0 set is in git history before this change).

## Processing (vibe-space files)

**None.** The seven files are byte-identical copies of what the reference site streams
(SHA-256 checked), so they sound exactly the same. Earlier re-encodes (mono/loudnorm, then
90 s V0 loops) were dropped because they changed the sound.

They are 0.6–19 MB (cafe is a 10-minute recording), so the app streams them with `<audio loop>`
elements routed through Web Audio gain nodes instead of decoding them into memory
(see `src/features/ambient/audioEngine.ts`). A file is only requested when its sound is switched on.
