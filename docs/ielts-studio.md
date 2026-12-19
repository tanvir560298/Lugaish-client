# IELTS Studio

The public course opens at `/learn/ielts`, with individual classes at `/learn/ielts/:module/:classNumber`. The homepage and course catalog link to it. The original `/learn/ielts-writing` foundation remains available.

## Curriculum

The course contains 15 original classes per skill: Speaking, Listening, Reading, and Writing. Academic is the default. Weeks 1–7 contain two classes per skill, and week 8 contains one capstone per skill. Suggested class time plus review is about 7–9 hours per week; learners may slow down without losing access.

Each class includes learning outcomes, three teaching sections, a worked example, an original task, evidence-based review criteria or answer explanations, reflection, and homework. Reading and Listening contain 104 primary questions each. Writing includes complete model responses, Academic Task 1 data, essay tasks, and a full-duration two-task capstone with separate word counters. General Training alternatives are included where indicated; shared Academic-style transfer exercises are labelled.

Short Reading and Listening sets are skill drills, not complete 40-question IELTS tests. Their scores show accuracy only. Speaking self-review and Writing checklists do not predict a band. Official IELTS materials are linked for independent benchmarking after weeks 1, 4, and 8.

## Local practice and recording

Progress, first and latest objective scores, last submitted answers, drafts, notes, checklists, and reflections are stored under `lugaish_ielts_mastery_v1` in browser localStorage. Tracks have separate entries. Storage failures are visible, and learners can export JSON. Progress does not sync to their account or another device. Export contains their written work, so it should be kept as a personal file.

Answer edits do not overwrite the last submitted error log. Completion requires every objective question to be attempted and checked, or a productive response plus self-review. Every class also needs a specific reflection. Reviews are due after three days and can be rescheduled seven days after review.

The opt-in Speaking recorder uses the existing browser recording engine with a 15-minute/32MB cap. It releases the microphone when stopped, hidden, or unmounted. Recordings stay in memory in the class tab and can be downloaded; they are never uploaded or persisted. Written speaking notes provide an alternative when recording is unavailable.

All Listening lessons ship original synthetic MP3s. Audio is loaded only on demand. A browser speech fallback and optional transcript are available. See `public/audio/ielts/README.md` for voices, provenance, regeneration and verification.

## Development checks

```sh
node --test tests/ieltsCourseEngine.test.mjs tests/ieltsCourseUi.test.mjs tests/ieltsRecording.test.mjs
node scripts/ielts/generate-listening-audio.mjs --check
npm test
npm run lint
npm run build
```

The tests exercise exact answer alternatives and word limits, malformed/unavailable storage, first-attempt retention, submitted-answer snapshots, due reviews, all 60 classes, model word counts, audio provenance, rendered course search, answer-to-completion flow, draft restoration, separate capstone word minima, General Training resources, invalid routes, and long Speaking recording.

`TaskVisual.jsx` renders the supplied Academic Task 1 values as native visual stimuli; the prompt also provides full text equivalents. There are no new runtime dependencies or backend migrations.
