import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { classKey, countArabicWords, gradeQuestions, normalizeArabicAnswer } from '../src/arabic/engine.js';
import { alphabet, examCommands } from '../src/arabic/toolkit.js';

let curriculumPromise;
function fullCurriculum() {
  curriculumPromise ||= Promise.all([
    import('../src/arabic/level1.js').then(module => module.level1Weeks),
    import('../src/arabic/level2.js').then(module => module.level2Weeks),
    import('../src/arabic/level3.js').then(module => module.level3Weeks),
    import('../src/arabic/level4.js').then(module => module.level4Weeks),
  ]).then(levels => ({ levels, weeks: levels.flat() }));
  return curriculumPromise;
}
const hasArabic = value => typeof value === 'string' && /\p{Script=Arabic}/u.test(value);
const hasBangla = value => typeof value === 'string' && /[\u0980-\u09FF]/u.test(value);
const expectArabic = (value, label) => assert.ok(hasArabic(value), `${label}: Arabic text is required`);
const expectBangla = (value, label) => assert.ok(hasBangla(value), `${label}: Bangla support is required`);

test('Arabic curriculum contains all 52 weeks and 156 distinct classes in four progressive quarters', async () => {
  const { levels, weeks } = await fullCurriculum();
  assert.equal(levels.length, 4);
  assert.equal(weeks.length, 52);
  assert.deepEqual(weeks.map(week => week.week), Array.from({ length: 52 }, (_, index) => index + 1));
  const ids = new Set();
  for (const [index, level] of levels.entries()) {
    assert.equal(level.length, 13, `level ${index + 1}`);
    assert.deepEqual(level.map(week => week.level), Array(13).fill(index + 1));
    assert.ok(level.at(-1).classes[2].output.minWords >= level[0].classes[2].output.minWords, `level ${index + 1}: response targets develop`);
    for (const week of level) {
      assert.deepEqual(week.classes.map(unit => unit.slot), [1, 2, 3], `week ${week.week}: writing, speaking and reading slots`);
      for (const unit of week.classes) {
        const id = classKey(week.week, unit.slot);
        assert.ok(!ids.has(id), `duplicate class ${id}`);
        ids.add(id);
      }
    }
  }
  assert.equal(ids.size, 156);
});

test('every week supplies teaching, contextual vocabulary, a dialogue, reading and Bangla support', async () => {
  const { weeks } = await fullCurriculum();
  for (const week of weeks) {
    const label = `week ${week.week}`;
    expectBangla(week.titleBn, label);
    expectArabic(week.titleAr, label);
    expectBangla(week.focusBn, label);
    assert.ok(week.outcomesBn.length >= 3, `${label}: learning outcomes`);
    week.outcomesBn.forEach(value => expectBangla(value, label));
    expectBangla(week.grammar.titleBn, `${label} grammar`);
    expectBangla(week.grammar.explanationBn, `${label} grammar`);
    assert.ok(week.grammar.explanationBn.trim().split(/\s+/u).length >= 80, `${label}: developed grammar explanation`);
    assert.ok(week.grammar.examples.length >= 4, `${label}: worked grammar examples`);
    for (const example of week.grammar.examples) {
      expectArabic(example.ar, `${label} example`);
      expectBangla(example.bn, `${label} example meaning`);
    }
    assert.equal(week.vocabulary.length, [8, 8, 10][week.week - 1] || 15, `${label}: staged vocabulary load`);
    for (const word of week.vocabulary) {
      expectArabic(word.ar, `${label} word`);
      expectBangla(word.bn, `${label} word meaning`);
      expectArabic(word.exampleAr, `${label} contextual sentence`);
      expectBangla(word.exampleBn, `${label} sentence meaning`);
    }
    assert.ok(week.dialogue.length >= 6, `${label}: interactive turns`);
    for (const turn of week.dialogue) {
      expectArabic(turn.speakerAr, `${label} speaker`);
      expectArabic(turn.ar, `${label} dialogue`);
      expectBangla(turn.bn, `${label} dialogue meaning`);
    }
    expectArabic(week.reading.titleAr, `${label} reading title`);
    expectArabic(week.reading.ar, `${label} reading`);
    expectBangla(week.reading.bn, `${label} reading meaning`);
    if (week.level === 3) assert.ok(countArabicWords(week.reading.ar) >= 140, `${label}: connected intermediate reading`);
    expectBangla(week.homeworkBn, `${label} homework`);
    assert.ok(week.reviewBn.length >= 3, `${label}: reflection prompts`);
    assert.doesNotMatch(JSON.stringify(week), /\b(?:TODO|TBD|PLACEHOLDER|lorem ipsum)\b/iu, label);
  }
});

test('all class answer keys and alternatives grade correctly without collapsing distinct choices', async () => {
  const { weeks } = await fullCurriculum();
  const ids = new Set();
  for (const week of weeks) for (const unit of week.classes) {
    const label = classKey(week.week, unit.slot);
    expectBangla(unit.titleBn, label);
    expectArabic(unit.titleAr, label);
    assert.ok(unit.notesBn.length >= 2, `${label}: explicit class teaching`);
    unit.notesBn.forEach(value => expectBangla(value, label));
    assert.ok(unit.questions.length >= 6, `${label}: adequate question set`);
    const prompts = new Set();
    for (const question of unit.questions) {
      assert.ok(!ids.has(question.id), `duplicate question ${question.id}`);
      ids.add(question.id);
      assert.match(question.id, new RegExp(`^w0?${week.week}-c${unit.slot}-q\\d+$`), `${label}: stable question id`);
      expectBangla(question.promptBn, `${question.id} prompt`);
      expectBangla(question.explanationBn, `${question.id} evidence feedback`);
      const prompt = `${question.promptBn}\n${question.promptAr || ''}`;
      assert.ok(!prompts.has(prompt), `${question.id}: duplicate question within class`);
      prompts.add(prompt);
      assert.ok(['choice', 'text'].includes(question.type), `${question.id}: supported question interaction`);
      const alternatives = Array.isArray(question.answer) ? question.answer : [question.answer];
      assert.ok(alternatives.length > 0 && alternatives.every(value => typeof value === 'string' && value.trim()), `${question.id}: nonempty answer key`);
      for (const answer of alternatives) assert.equal(gradeQuestions([question], { [question.id]: answer }).correct, 1, `${question.id}: accepted answer ${answer}`);
      assert.equal(gradeQuestions([question], {}).correct, 0, `${question.id}: empty response is incorrect`);
      if (question.type === 'choice') {
        assert.ok(question.options.length >= 2, `${question.id}: choice options`);
        const options = question.options.map(value => normalizeArabicAnswer(value, 'exact'));
        assert.equal(new Set(options).size, options.length, `${question.id}: choices remain distinct in exact mode`);
        for (const answer of alternatives) assert.ok(options.includes(normalizeArabicAnswer(answer, 'exact')), `${question.id}: answer is an offered choice`);
      } else assert.ok(['letters', 'exact', 'vowels'].includes(question.comparison || 'letters'), `${question.id}: declared comparison mode`);
    }
  }
  assert.ok(ids.size >= 936);
});

test('every class has a complete output model that meets its Arabic word target', async () => {
  const { weeks } = await fullCurriculum();
  for (const week of weeks) for (const unit of week.classes) {
    const label = classKey(week.week, unit.slot);
    const response = unit.output;
    expectBangla(response.promptBn, `${label} output task`);
    expectArabic(response.promptAr, `${label} Arabic task`);
    expectArabic(response.modelAr, `${label} response model`);
    expectBangla(response.modelBn, `${label} model meaning`);
    assert.ok(Number.isInteger(response.minWords) && response.minWords > 0, `${label}: response minimum`);
    assert.ok(countArabicWords(response.modelAr) >= response.minWords, `${label}: model ${countArabicWords(response.modelAr)} words falls below ${response.minWords}`);
    assert.ok(response.speakingSeconds > 0 && response.speakingSeconds <= 900, `${label}: feasible speaking timer`);
    assert.ok(response.checklistBn.length >= 3, `${label}: self-review criteria`);
    response.checklistBn.forEach(value => expectBangla(value, label));
  }
});

test('lightweight catalog and lazy class loading match the complete curriculum', async () => {
  const { weeks } = await fullCurriculum();
  const course = await import('../src/arabic/course.js');
  assert.deepEqual(course.levels.map(level => level.range), [[1, 13], [14, 26], [27, 39], [40, 52]]);
  assert.equal(course.weeks.length, 52);
  assert.equal(course.classes.length, 156);
  assert.equal(course.vocabulary.length, weeks.reduce((total, week) => total + week.vocabulary.length, 0));
  for (const pair of [['كُتُبٌ', 'كَتَبَ'], ['دَرْسٌ', 'دَرَسَ']]) {
    for (const word of pair) assert.ok(course.uniqueVocabulary.some(item => normalizeArabicAnswer(item.ar, 'exact') === normalizeArabicAnswer(word, 'exact')), `word review must preserve the distinct vocalized word ${word}`);
  }
  for (const week of weeks) {
    const metadata = course.weeks.find(item => item.week === week.week);
    assert.equal(metadata.titleBn, week.titleBn, `week ${week.week}: catalog title`);
    assert.equal(metadata.level, week.level, `week ${week.week}: catalog level`);
    assert.ok(!('reading' in metadata) && !('dialogue' in metadata), `week ${week.week}: landing catalog excludes full source texts`);
    week.vocabulary.forEach((word, index) => {
      const indexedWord = course.vocabulary.find(item => item.id === `w${String(week.week).padStart(2, '0')}-v${index + 1}`);
      assert.ok(indexedWord, `week ${week.week}: contextual word ${index + 1}`);
      for (const field of ['ar', 'bn', 'exampleAr', 'exampleBn']) assert.equal(indexedWord[field], word[field], `${indexedWord.id}: ${field}`);
    });
    for (const unit of week.classes) {
      const indexed = course.findClass(week.week, unit.slot);
      assert.equal(indexed.id, classKey(week.week, unit.slot));
      assert.equal(indexed.titleBn, unit.titleBn);
      assert.ok(!('questions' in indexed), `${indexed.id}: catalog excludes exercise payloads`);
      const loaded = await course.loadFullClass(week.week, unit.slot);
      assert.deepEqual(loaded.questions, unit.questions, `${indexed.id}: lazily loaded question set`);
      assert.deepEqual(loaded.output, unit.output, `${indexed.id}: lazily loaded productive task`);
      assert.equal(loaded.weekData.reading.ar, week.reading.ar);
      assert.equal(course.findClassById(indexed.id).id, indexed.id);
    }
  }
  assert.equal(await course.loadFullClass(53, 1), null);
  assert.equal(await course.loadFullClass(1, 4), null);
});

test('script lab and exam-command reference provide complete supported source entries', () => {
  assert.equal(alphabet.length, 28);
  assert.equal(new Set(alphabet.map(letter => letter.ar)).size, 28);
  assert.equal(new Set(alphabet.map(letter => letter.audioId)).size, 28);
  for (const letter of alphabet) {
    for (const field of ['ar', 'nameAr', 'initial', 'medial', 'final']) expectArabic(letter[field], `alphabet ${letter.ar}`);
    expectBangla(letter.nameBn, `alphabet ${letter.ar}`);
    expectBangla(letter.soundBn, `alphabet ${letter.ar}`);
    assert.equal(typeof letter.joinsNext, 'boolean');
  }
  assert.ok(examCommands.length >= 12);
  for (const command of examCommands) {
    expectArabic(command.ar, 'exam command');
    expectBangla(command.bn, 'exam command meaning');
    expectBangla(command.tipBn, 'exam command guidance');
    expectArabic(command.modelAr, 'exam command model');
    assert.ok(command.forms.length > 0);
  }
});

test('all 132 Arabic MP3 assets match their exact teaching sources and recorded metadata', async () => {
  const { weeks } = await fullCurriculum();
  const directory = new URL('../public/audio/arabic/', import.meta.url);
  const sources = [
    ...weeks.flatMap(week => [
      { id: `week-${String(week.week).padStart(2, '0')}-dialogue`, text: week.dialogue.map(line => line.ar).join('\n') },
      { id: `week-${String(week.week).padStart(2, '0')}-reading`, text: week.reading.ar },
    ]),
    ...alphabet.map(letter => ({ id: letter.audioId, text: letter.nameAr })),
  ];
  const manifest = JSON.parse(await readFile(new URL('manifest.json', directory), 'utf8'));
  assert.equal(sources.length, 132);
  assert.equal(manifest.files.length, sources.length);
  assert.equal(new Set(manifest.files.map(file => file.id)).size, sources.length);
  for (const source of sources) {
    const metadata = manifest.files.find(file => file.id === source.id);
    assert.ok(metadata, `${source.id}: audio metadata`);
    assert.equal(metadata.sourceSha256, createHash('sha256').update(source.text, 'utf8').digest('hex'), `${source.id}: recording script is current`);
    const file = await stat(new URL(`${source.id}.mp3`, directory));
    assert.ok(file.size > 500, `${source.id}: nonempty MP3`);
    assert.equal(metadata.bytes, file.size, `${source.id}: recorded byte size`);
    assert.ok(metadata.seconds > 0, `${source.id}: positive duration`);
  }
});
