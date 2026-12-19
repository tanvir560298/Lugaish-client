import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import {
  normalizeAnswer, countWords, gradeQuestions, emptyProgress, sanitizeProgress,
  readProgress, saveProgress, entryKey, recordAttempt, getDueReviews,
} from '../src/ielts/engine.js';

test('answer normalization tolerates presentation but preserves meaningful punctuation', () => {
  assert.equal(normalizeAnswer('  ＮＯＴ\nＧＩＶＥＮ.  '), 'not given');
  assert.equal(normalizeAnswer(' 2.5. '), '2.5');
  assert.equal(normalizeAnswer('part-time'), 'part-time');
  assert.notEqual(normalizeAnswer('part-time'), normalizeAnswer('part time'));
  assert.notEqual(normalizeAnswer('3.5'), normalizeAnswer('35'));
  assert.equal(normalizeAnswer(null), '');
});

test('word counts retain contractions, hyphenation, email addresses and decimals', () => {
  assert.equal(countWords("It's a well-planned course."), 4);
  assert.equal(countWords('Email mia.park@example.org before 3.30.'), 4);
  assert.equal(countWords('   \n — ... '), 0);
});

test('grading accepts explicit alternatives and applies exact choices and word limits', () => {
  const grade = gradeQuestions([
    { id: 'name', answer: ['Park', 'Mia Park'], wordLimit: 2, explanation: 'The caller gives her surname as Park.' },
    { id: 'limit', answer: ['community garden', 'the community garden'], wordLimit: 2 },
    { id: 'truth', answer: 'NOT GIVEN', options: ['TRUE', 'FALSE', 'NOT GIVEN'] },
    { id: 'blank', answer: ['', '.', 'visitor'] },
    { id: 'decimal', answer: '3.5' },
  ], { name: '  MIA   PARK. ', limit: 'the community garden', truth: 'NOT', blank: '.', decimal: '35' });
  assert.equal(grade.correct, 1);
  assert.equal(grade.total, 5);
  assert.equal(grade.percentage, 20);
  assert.deepEqual(grade.results[0], { id: 'name', correct: true, answer: 'Park', explanation: 'The caller gives her surname as Park.', submitted: '  MIA   PARK. ', overLimit: false });
  assert.equal(grade.results[1].overLimit, true);
  assert.equal(grade.results[2].correct, false);
  assert.equal(grade.results[3].correct, false);
  assert.equal(gradeQuestions([], {}).percentage, 0);
  assert.equal(gradeQuestions([{ id: 'truth', answer: 'NOT GIVEN' }], { truth: 'not given.' }).correct, 1);
});

test('progress starts with independent mutable entry maps', () => {
  const first = emptyProgress();
  first.entries.test = {};
  assert.deepEqual(emptyProgress(), { version: 1, track: 'academic', startDate: '', lastLesson: '', entries: {} });
  assert.equal(entryKey('academic', 'speaking-01'), 'academic:speaking-01');
});

test('persisted progress strips malformed entries and prototype pollution properties', () => {
  const malicious = JSON.parse('{"track":"other","entries":{"__proto__":{"polluted":true},"academic:speaking-01":{"answers":{"__proto__":{"polluted":true},"q1":"hello","q2":[]},"draft":"My draft","attempts":-1,"firstScore":{"correct":9,"total":2},"selfChecks":["1","1",null,"constructor"],"completedAt":"not a date"},"academic:speaking-02":null,"academic:speaking-03":[]}}');
  const clean = sanitizeProgress(malicious);
  assert.equal(clean.track, 'academic');
  assert.deepEqual(Object.keys(clean.entries), ['academic:speaking-01']);
  assert.deepEqual(clean.entries['academic:speaking-01'], { draft: 'My draft', answers: { q1: 'hello' }, selfChecks: ['1'] });
  assert.equal({}.polluted, undefined);
  assert.equal(Object.getPrototypeOf(clean.entries), Object.prototype);
  assert.deepEqual(sanitizeProgress([]), emptyProgress());
  assert.equal(sanitizeProgress({ startDate: '2026-02-30' }).startDate, '');
  assert.equal(sanitizeProgress({ startDate: '2028-02-29' }).startDate, '2028-02-29');
  const orphan = sanitizeProgress({ entries: { 'academic:reading-01': { firstScore: { correct: 2, total: 4 } } } }).entries['academic:reading-01'];
  assert.deepEqual(orphan.lastScore, { correct: 2, total: 4, percentage: 50 });
  assert.equal(orphan.attempts, 1);
  const capstone = sanitizeProgress({ entries: { 'academic:writing-15': { draftTask1: 'Report draft', draftTask2: 'Essay draft' } } }).entries['academic:writing-15'];
  assert.equal(capstone.draftTask1, 'Report draft');
  assert.equal(capstone.draftTask2, 'Essay draft');
});

test('storage failures and corrupt JSON fall back safely and report unsuccessful saves', () => {
  const blocked = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceededError'); } };
  assert.deepEqual(readProgress(blocked, 'key'), emptyProgress());
  assert.equal(saveProgress(blocked, 'key', emptyProgress()), false);
  assert.deepEqual(readProgress({ getItem: () => '{broken' }, 'key'), emptyProgress());
  const memory = new Map();
  const storage = { getItem: (key) => memory.get(key), setItem: (key, value) => memory.set(key, value) };
  assert.equal(saveProgress(storage, 'key', { ...emptyProgress(), startDate: '2026-12-19', lastLesson: 'reading-01' }), true);
  assert.equal(readProgress(storage, 'key').startDate, '2026-12-19');
  assert.equal(readProgress(storage, 'key').lastLesson, 'reading-01');
});

test('retakes preserve baseline scores and work while updating latest accuracy', () => {
  const first = recordAttempt({ answers: { q1: 'FALSE' }, notes: 'Check the evidence.' }, { correct: 1, total: 4, percentage: 999 }, '2026-12-19T00:00:00.000Z');
  const second = recordAttempt(first, { correct: 4, total: 4, percentage: 100 }, '2026-12-20T00:00:00.000Z');
  assert.equal(first.firstScore.percentage, 25);
  assert.equal(second.firstScore.percentage, 25);
  assert.equal(second.lastScore.percentage, 100);
  assert.equal(second.attempts, 2);
  assert.deepEqual(second.answers, { q1: 'FALSE' });
  assert.equal(second.notes, 'Check the evidence.');
  assert.equal(second.attemptedAt, '2026-12-20T00:00:00.000Z');
  assert.equal(first.attempts, 1);
  const edited = sanitizeProgress({ entries: { 'academic:reading-01': { ...second, answers: { q1: 'TRUE' } } } }).entries['academic:reading-01'];
  assert.deepEqual(edited.lastAnswers, { q1: 'FALSE' });
  assert.deepEqual(edited.answers, { q1: 'TRUE' });
  const resubmitted = recordAttempt(edited, { correct: 2, total: 4 }, '2026-12-21T00:00:00.000Z');
  assert.deepEqual(resubmitted.lastAnswers, { q1: 'TRUE' });
  assert.equal(resubmitted.firstScore.percentage, 25);
});

test('review queue uses completed lessons with due dates and respects rescheduling', () => {
  const completedAt = '2026-12-19T00:00:00.000Z';
  const progress = { ...emptyProgress(), entries: {
    'academic:speaking-01': { completedAt, nextReviewAt: '2026-12-22T00:00:00.000Z' },
    'academic:reading-01': { completedAt, nextReviewAt: '2026-12-25T00:00:00.000Z', reviewedAt: '2026-12-22T00:00:00.000Z' },
    'academic:writing-01': { nextReviewAt: '2026-12-21T00:00:00.000Z' },
  } };
  assert.deepEqual(getDueReviews(progress, '2026-12-21T23:59:59.999Z'), []);
  assert.deepEqual(getDueReviews(progress, '2026-12-22T00:00:00.000Z').map((entry) => entry.key), ['academic:speaking-01']);
  assert.equal(getDueReviews(progress, 'broken').length, 0);
});

test('the course delivers 60 unique classes, 15 in each skill, throughout eight weeks', async () => {
  const { modules, lessons, weeks } = await import('../src/ielts/course.js');
  assert.equal(modules.length, 4);
  assert.equal(lessons.length, 60);
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, 60);
  for (const module of modules) {
    assert.equal(module.lessons.length, 15, module.id);
    assert.deepEqual(module.lessons.map(lesson => lesson.number), Array.from({ length: 15 }, (_, index) => index + 1));
    for (const lesson of module.lessons) {
      assert.equal(lesson.module, module.id);
      assert.match(lesson.id, new RegExp(`^${module.id}-\\d{2}$`));
      assert.ok(lesson.title && lesson.skill && lesson.homework, lesson.id);
      assert.ok(lesson.outcomes.length >= 3, `${lesson.id}: outcomes`);
      assert.ok(lesson.lesson.length >= 3, `${lesson.id}: teaching sections`);
      for (const section of lesson.lesson) assert.ok(section.title && section.body.length >= 100, `${lesson.id}: developed teaching`);
      assert.ok(lesson.workedExample.prompt && lesson.workedExample.response && lesson.workedExample.why, `${lesson.id}: worked example`);
      assert.ok(lesson.review.length >= 3, `${lesson.id}: reflection`);
    }
  }
  assert.equal(weeks.length, 8);
  assert.deepEqual(weeks.map(week => week.lessons.length), [8, 8, 8, 8, 8, 8, 8, 4]);
  assert.equal(new Set(weeks.flatMap(week => week.lessons.map(lesson => lesson.id))).size, 60);
});

test('objective drills have complete, gradeable answer keys and developed source material', async () => {
  const { lessons } = await import('../src/ielts/course.js');
  const ids = new Set();
  for (const lesson of lessons) {
    for (const practice of [lesson.practice, lesson.generalPractice].filter(value => value?.type === 'objective')) {
      assert.ok(countWords(practice.passage || practice.transcript) >= 250, `${lesson.id}: developed original source`);
      assert.ok(practice.questions.length >= ([5, 10, 15].includes(lesson.number) ? 10 : 6), `${lesson.id}: question coverage`);
      const answers = Object.fromEntries(practice.questions.map(question => [question.id, [].concat(question.answer)[0]]));
      assert.equal(gradeQuestions(practice.questions, answers).percentage, 100, `${lesson.id}: canonical key`);
      for (const question of practice.questions) {
        assert.ok(!ids.has(question.id), `duplicate question id: ${question.id}`);
        ids.add(question.id);
        assert.ok(question.prompt && question.explanation?.length >= 20, `${question.id}: prompt and evidence explanation`);
        assert.ok(['choice', 'text'].includes(question.type), question.id);
        const accepted = [].concat(question.answer);
        assert.ok(accepted.length > 0 && accepted.every(answer => typeof answer === 'string' && normalizeAnswer(answer)), `${question.id}: nonempty answer key`);
        for (const answer of accepted) {
          assert.equal(gradeQuestions([question], { [question.id]: answer }).correct, 1, `${question.id}: accepted alternative ${answer}`);
          if (question.type === 'choice') assert.ok(question.options.some(option => normalizeAnswer(option) === normalizeAnswer(answer)), `${question.id}: answer is an option`);
        }
        if (question.type === 'choice') assert.equal(new Set(question.options.map(normalizeAnswer)).size, question.options.length, `${question.id}: distinct choices`);
      }
    }
  }
});

test('Writing models meet their task word targets and Speaking tasks provide timed reflection', async () => {
  const { lessons } = await import('../src/ielts/course.js');
  for (const lesson of lessons) {
    for (const practice of [lesson.practice, lesson.generalPractice].filter(Boolean)) {
      if (practice.type === 'writing') {
        assert.ok(practice.prompt && practice.instructions, `${lesson.id}: writing instructions`);
        assert.ok([150, 250, 400].includes(practice.minWords), `${lesson.id}: task word target`);
        assert.ok(countWords(practice.modelAnswer) >= practice.minWords, `${lesson.id}: model has ${countWords(practice.modelAnswer)} words, requires ${practice.minWords}`);
        assert.ok(practice.checklist.length >= 4, `${lesson.id}: writing reflection criteria`);
        if (practice.minWords === 400) {
          assert.equal(practice.tasks?.length, 2, `${lesson.id}: separate compulsory tasks`);
          assert.deepEqual(practice.tasks.map(task => task.minWords), [150, 250], `${lesson.id}: individual task word targets`);
          const modelTasks = practice.modelAnswer.match(/^TASK 1\s+([\s\S]*?)\s+TASK 2\s+([\s\S]*)$/u);
          if (modelTasks) {
            assert.ok(countWords(modelTasks[1]) >= 150, `${lesson.id}: full Task 1 model`);
            assert.ok(countWords(modelTasks[2]) >= 250, `${lesson.id}: full Task 2 model`);
          }
        }
      } else if (practice.type === 'speaking') {
        assert.ok(practice.prompt && practice.modelAnswer, `${lesson.id}: speaking prompt and example`);
        assert.ok(practice.responseSeconds > 0 && practice.responseSeconds <= 900, `${lesson.id}: response timing`);
        assert.ok(practice.preparationSeconds >= 0 && practice.preparationSeconds <= 60, `${lesson.id}: preparation timing`);
        assert.ok(practice.checklist.length >= 4, `${lesson.id}: speaking reflection criteria`);
      }
    }
  }
});

test('all 15 Listening classes ship nonempty MP3s tied to their exact original transcripts', async () => {
  const { listeningLessons } = await import('../src/ielts/speakingListening.js');
  const directory = new URL('../public/audio/ielts/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('manifest.json', directory), 'utf8'));
  assert.equal(manifest.files.length, 15);
  assert.equal(new Set(manifest.files.map(item => item.lessonId)).size, 15);
  for (const lesson of listeningLessons) {
    const metadata = manifest.files.find(item => item.lessonId === lesson.id);
    assert.ok(metadata, lesson.id);
    assert.equal(metadata.transcriptSha256, createHash('sha256').update(lesson.practice.transcript, 'utf8').digest('hex'), `${lesson.id}: source script matches audio manifest`);
    const file = await stat(new URL(`${lesson.id}.mp3`, directory));
    assert.ok(file.size > 1024, `${lesson.id}: nonempty audio`);
    assert.equal(file.size, metadata.bytes, `${lesson.id}: byte size`);
    assert.ok(metadata.durationSeconds > 0, `${lesson.id}: recorded duration`);
  }
});
