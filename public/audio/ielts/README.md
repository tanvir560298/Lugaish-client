# Lugaish Listening practice audio

These MP3s are synthetic speech generated locally from the original practice scripts in `src/ielts/speakingListening.js`. They are teaching drills, not official IELTS recordings or a recreation of the full Listening test.

Odd-numbered lessons use the macOS Daniel voice (`en_GB`); even-numbered lessons use Samantha (`en_US`). Speech is generated at 155 words per minute and encoded as mono MP3, 22,050 Hz, 48 kbps. A single synthetic voice reads each complete script, including speaker labels. Use the linked official recordings in the course Resources for authentic conversational speech, accents and full-test timing.

Regenerate all 15 files on macOS with those voices installed and `ffmpeg`/`ffprobe` on `PATH`:

```sh
node scripts/ielts/generate-listening-audio.mjs
```

Verify existing assets without regenerating them:

```sh
node scripts/ielts/generate-listening-audio.mjs --check
```

The check works on other platforms. It verifies each nonempty file against the size recorded in `manifest.json` and verifies that its source transcript has not changed. It also validates actual durations when `ffprobe` is available. The manifest records the exact source transcript’s SHA-256, voice, rate, byte size and duration. Intermediate text and AIFF files are created in an operating-system temporary directory and removed after generation.
