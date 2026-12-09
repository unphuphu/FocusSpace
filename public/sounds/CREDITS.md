# Ambient sound credits

Since 2026-12-09, seven loops come from the same sources the reference site
[vibe-space-studio.vercel.app](https://vibe-space-studio.vercel.app) streams (owner's request).
`keyboard.mp3` has no counterpart there and stays the CC0/public-domain Wikimedia Commons recording.

| File | Source | Licence (as stated by the repo) | Processing |
|---|---|---|---|
| `rain.mp3` | [karthiknvd/noctune `sounds/rain.mp3`](https://github.com/karthiknvd/noctune) | README: "open-source, free to download, modify and build your own versions" (no LICENSE file) | 10–103 s, 90 s loop |
| `thunder.mp3` | [karthiknvd/noctune `sounds/thunder.mp3`](https://github.com/karthiknvd/noctune) | same as above | 10–103 s, 90 s loop |
| `wind.mp3` | [karthiknvd/noctune `sounds/wind.mp3`](https://github.com/karthiknvd/noctune) | same as above | 10–103 s, 90 s loop |
| `forest.mp3` | [karthiknvd/noctune `sounds/forest.mp3`](https://github.com/karthiknvd/noctune) | same as above | 10–103 s, 90 s loop |
| `campfire.mp3` | [karthiknvd/noctune `sounds/campfire.mp3`](https://github.com/karthiknvd/noctune) | same as above | 0–30 s, 27 s loop |
| `ocean.mp3` | [bradtraversy/ambient-sound-mixer `audio/ocean.mp3`](https://github.com/bradtraversy/ambient-sound-mixer) | README: MIT; sounds "sourced from royalty-free libraries" (original source not named) | 10–103 s, 90 s loop |
| `cafe.mp3` | [bradtraversy/ambient-sound-mixer `audio/cafe.mp3`](https://github.com/bradtraversy/ambient-sound-mixer) | same as above | 30–123 s, 90 s loop |
| `keyboard.mp3` | [File:Laptop keyboard.ogg](https://commons.wikimedia.org/wiki/File:Laptop_keyboard.ogg) — russiandoll (via pdsounds.org) | Public domain | 1.5–62.5 s, 60 s loop, soft limiter |

> ⚠️ The noctune and ambient-sound-mixer files do not name their original recordings, so their
> licence chain cannot be verified the way CC0 can. Before a commercial launch, swap them back to
> verified CC0 sources (previous CC0 set is in git history before this change).

## Processing (vibe-space files)

Kept as close to the source as possible (an earlier mono + loudnorm pass raised the noise floor
and bass hum, so it was dropped):

1. Stereo and the source sample rate (44.1 kHz) are kept; **no gain or loudness change**.
2. Seamless loop: cut `length + 3 s`; the last 3 s fade out (quarter-sine, equal power) over the
   first 3 s fading in.
3. Encode MP3 VBR V0 (~245 kbps, libmp3lame), metadata stripped. Files are ~0.7–2.6 MB and are
   only fetched when the sound is switched on.
