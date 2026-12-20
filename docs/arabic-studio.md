# Arabic Year

Independent Bengali-guided Standard Arabic preparation:52weeks,156classes, three classes per week. The weekly sequence combines grammar and writing, listening and speaking, then reading and answering questions. Each13thweek consolidates earlier learning and provides recovery time.

## Source audit and curriculum

The prior Gemini material contained26weekly units but was not connected to a public course route. One file failed JavaScript parsing. Review also found incorrect scripture references, an incorrect explanation of nominative case, and overbroad claims about university exams and verb conjugation. The original files remain untouched under the existing local `src/data/arabic` directory; the replacement lives separately in `src/arabic`.

The core Madinah series comprises three books; its four-part edition divides the third book into3A and3B. This publication structure differs from the university's four study levels. Lugaish uses original examples, dialogues, readings and exercises informed by those language-learning themes. It does not reproduce the books or claim institutional affiliation, admission guarantees or equivalence to the university diploma.

Primary references:

- https://iu.edu.sa/colleges/Institute/diplome/LinguisticPreparation
- https://drvaniya.com/?page_id=6043
- https://drvaniya.com/?page_id=15824
- https://drvaniya.com/?page_id=15830
- https://drvaniya.com/?page_id=1420

Platform research considered the published offerings of MadinahArabic and Bayyinah. The design combines script preparation, contextual language, spoken production, graded reading, explicit question commands and spaced review. These are design choices, not claims of measured superiority over other courses.

## Learner tools

Arabic keyboard, connected-letter forms, optional vowel marks and Bangla support, curated regular-verb paradigms, question-command recognition, original synthetic audio, opt-in local recording, written responses, reflection, vocabulary recall scheduling and a personal portfolio. Recording never uploads audio; download it before leaving the class. Browser speech requires an Arabic voice and does not assess pronunciation.

Progress is browser-local under `lugaish_arabic_year_v1`. JSON export/import supports transfer between devices. A portfolio text export includes the learner's written work. Storage failures are visible. Objective answers show practice accuracy; productive answers require self-review and benefit from human feedback.

## Authoring and verification

Full lesson content loads by level. Generated catalog and vocabulary indexes must match the authored content:

```sh
node scripts/arabic/build-index.mjs
node scripts/arabic/build-index.mjs --check
node scripts/arabic/generate-audio.mjs
node scripts/arabic/generate-audio.mjs --check
node --test tests/arabicEngine.test.mjs tests/arabicCourseData.test.mjs
npm test
npm run lint
npm run build
```

Audio generation requires macOS Majed and ffmpeg. Existing MP3s play across platforms. The source manifest verifies text and file integrity. Arabic spelling comparison preserves hamza, ta marbuta and alif maqsura distinctions; vowel-sensitive questions preserve diacritics. Only optional wasl marking is relaxed in lexical comparison.
