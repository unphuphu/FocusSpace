# Ambient sound credits

All 8 loops are **CC0** or **public domain** recordings from Wikimedia Commons (PRD F3.9, ADR-8).
No attribution is legally required; credits are listed for transparency.

| File | Source | Author | Licence | Processing |
|---|---|---|---|---|
| `rain.mp3` | [File:Rain (1).ogg](https://commons.wikimedia.org/wiki/File:Rain_(1).ogg) | ezwa (via pdsounds.org) | Public domain | 6.0–44.5 s, 37 s loop |
| `thunder.mp3` | [File:Rain thunder and birds.ogg](https://commons.wikimedia.org/wiki/File:Rain_thunder_and_birds.ogg) | ezwa (via pdsounds.org) | Public domain | 2–64 s, 60 s loop (rain bed with a thunder roll), soft limiter |
| `wind.mp3` | [File:Howling wind.ogg](https://commons.wikimedia.org/wiki/File:Howling_wind.ogg) | Tvabutzku1234 | CC0 1.0 | 30–92 s, 60 s loop (source is 16 kHz, upsampled) |
| `forest.mp3` | [File:20090610 0 ambience.ogg](https://commons.wikimedia.org/wiki/File:20090610_0_ambience.ogg) ("forest ambience") | nille (via pdsounds.org) | Public domain | 2–63.5 s, 60 s loop |
| `campfire.mp3` | [File:Barbecue.ogg](https://commons.wikimedia.org/wiki/File:Barbecue.ogg) | aldor (via pdsounds.org) | Public domain | Commons MP3 derivative, 2–55.5 s, 52 s loop, soft limiter |
| `ocean.mp3` | [File:Beach sounds South Carolina.ogg](https://commons.wikimedia.org/wiki/File:Beach_sounds_South_Carolina.ogg) | Anthropic42 at en.wikipedia | Public domain | 1–61 s, 58 s loop |
| `cafe.mp3` | [File:Cafe ambiance.ogg](https://commons.wikimedia.org/wiki/File:Cafe_ambiance.ogg) | Marble Toast | CC0 1.0 | Commons MP3 derivative, 330–392 s, 60 s loop |
| `keyboard.mp3` | [File:Laptop keyboard.ogg](https://commons.wikimedia.org/wiki/File:Laptop_keyboard.ogg) | russiandoll (via pdsounds.org) | Public domain | 1.5–62.5 s, 60 s loop, soft limiter |

## Processing (all files)

1. Downmix to mono, resample to 44.1 kHz (ffmpeg).
2. Seamless loop: the section is cut `length + crossfade` long and its last 1–2 s are
   equal-power crossfaded into its first 1–2 s, so the end flows into the start.
3. Linear gain to roughly −20 LUFS (measured with ffmpeg `loudnorm`), sample peak ≤ −1 dBFS.
   Transient-heavy sources (thunder, campfire, keyboard) get a stateless soft-knee limiter so they
   can reach the target without clipping (results ≈ −20.5 … −23 LUFS).
4. Encode MP3 128 kbps CBR mono (libmp3lame), metadata stripped. Every file is ≤ 1 MB.
