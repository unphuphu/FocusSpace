# Ambient sound credits

Since 2026-12-09, seven loops come from the same sources the reference site
[vibe-space-studio.vercel.app](https://vibe-space-studio.vercel.app) streams (owner's request).
`keyboard.mp3` has no counterpart there and stays the CC0/public-domain Wikimedia Commons recording.

| File | Source | Licence (as stated by the repo) | Processing |
|---|---|---|---|
| `rain.mp3` | [karthiknvd/noctune `sounds/rain.mp3`](https://github.com/karthiknvd/noctune) | README: "open-source, free to download, modify and build your own versions" (no LICENSE file) | 10–73 s, 60 s loop |
| `thunder.mp3` | [karthiknvd/noctune `sounds/thunder.mp3`](https://github.com/karthiknvd/noctune) | same as above | 10–73 s, 60 s loop |
| `wind.mp3` | [karthiknvd/noctune `sounds/wind.mp3`](https://github.com/karthiknvd/noctune) | same as above | 10–73 s, 60 s loop |
| `forest.mp3` | [karthiknvd/noctune `sounds/forest.mp3`](https://github.com/karthiknvd/noctune) | same as above | 10–73 s, 60 s loop |
| `campfire.mp3` | [karthiknvd/noctune `sounds/campfire.mp3`](https://github.com/karthiknvd/noctune) | same as above | 0–30 s, 27 s loop, −7 dB |
| `ocean.mp3` | [bradtraversy/ambient-sound-mixer `audio/ocean.mp3`](https://github.com/bradtraversy/ambient-sound-mixer) | README: MIT; sounds "sourced from royalty-free libraries" (original source not named) | 10–73 s, 60 s loop |
| `cafe.mp3` | [bradtraversy/ambient-sound-mixer `audio/cafe.mp3`](https://github.com/bradtraversy/ambient-sound-mixer) | same as above | 30–93 s, 60 s loop |
| `keyboard.mp3` | [File:Laptop keyboard.ogg](https://commons.wikimedia.org/wiki/File:Laptop_keyboard.ogg) — russiandoll (via pdsounds.org) | Public domain | 1.5–62.5 s, 60 s loop, soft limiter |

> ⚠️ The noctune and ambient-sound-mixer files do not name their original recordings, so their
> licence chain cannot be verified the way CC0 can. Before a commercial launch, swap them back to
> verified CC0 sources (previous CC0 set is in git history before this change).

## Processing (all files)

1. Downmix to mono, 44.1 kHz (ffmpeg); `loudnorm` to roughly −20 LUFS.
2. Seamless loop: cut `length + 3 s`; the last 3 s fade out and are mixed over the first 3 s fading in.
3. Encode MP3 128 kbps CBR mono (libmp3lame), metadata stripped. Every file is ≤ 1 MB.
