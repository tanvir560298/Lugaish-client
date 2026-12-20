# Lugaish Arabic practice audio

These synthetic recordings read original Lugaish teaching material. They are not recordings from the Madinah books, university lectures, scripture recitation, or a pronunciation assessment. A single synthetic voice reads each dialogue; learners should alternate the roles themselves and practise with a proficient speaker when possible.

The course ships one dialogue and one reading recording for each of52weeks, plus28letter-name recordings. The letter recordings teach names; sounds and vowel contrasts need the examples in the lessons. Browser speech is optional supplementary playback and requires an installed Arabic voice.

Generation uses the locally installed macOS Majed Arabic voice at135words per minute, encoded as mono MP3,22,050Hz,48kbps. Source text, byte size and audio duration are recorded in `manifest.json`. No learner recordings or written responses are used in these files.

```sh
node scripts/arabic/generate-audio.mjs
node scripts/arabic/generate-audio.mjs --check
```

Generation requires macOS and `ffmpeg`/`ffprobe`. Verification works on other platforms and checks actual durations when `ffprobe` is available. Temporary source text and AIFF files are removed after generation. Editing a dialogue, reading or letter-name source requires regeneration of its corresponding asset and manifest entry.
