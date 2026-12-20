import test from 'node:test';
import assert from 'node:assert/strict';
import { classKey, countArabicWords, countWords, dueClasses, emptyProgress, gradeQuestions, normalizeArabicAnswer, parseProgressImport, readProgress, recordAttempt, reviewWord, sanitizeProgress, saveProgress, stripVowels } from '../src/arabic/engine.js';
import { alphabet, decodeCommands, regularParadigm, regularVerbs, weakVerbSamples } from '../src/arabic/toolkit.js';

test('Arabic comparison tolerates optional vowels while preserving spelling and case exercise distinctions',()=>{
  assert.equal(normalizeArabicAnswer('  الْكِتَابُ،  '),'الكتاب');
  assert.notEqual(normalizeArabicAnswer('عَلَى'),normalizeArabicAnswer('عَلِيّ'));
  assert.notEqual(normalizeArabicAnswer('أَكْتُبُ'),normalizeArabicAnswer('اُكْتُبْ'));
  assert.notEqual(normalizeArabicAnswer('مَدْرَسَة'),normalizeArabicAnswer('مَدْرَسَه'));
  assert.notEqual(normalizeArabicAnswer('الطَّالِبُ','vowels'),normalizeArabicAnswer('الطَّالِبَ','vowels'));
  assert.equal(normalizeArabicAnswer('ﻛﺘﺎﺏ'),'كتاب');
  assert.equal(normalizeArabicAnswer('ٱلْكِتَابُ'),'الكتاب');
  assert.equal(stripVowels('مُدَرِّسٌ'),'مدرس');
});
test('grading never collapses vowel-sensitive choice options or grants blank answers',()=>{
  const questions=[{id:'case',type:'choice',answer:'الطَّالِبُ',explanationBn:'মুবতাদা মারফু।'},{id:'dictation',type:'text',comparison:'vowels',answer:'إِنَّ الطَّالِبَ مُجْتَهِدٌ'},{id:'lexical',type:'text',answer:['كِتَابٌ','الْكِتَابُ']},{id:'empty',type:'text',answer:''}];
  const result=gradeQuestions(questions,{case:'الطَّالِبَ',dictation:'إن الطالب مجتهد',lexical:'كتاب',empty:''});
  assert.equal(result.correct,1);assert.equal(result.results[2].correct,true);
  assert.equal(gradeQuestions([{id:'q',type:'text',answer:'عَلَى'}],{q:'علي'}).correct,0);
  assert.equal(gradeQuestions([],{}).percentage,0);
});
test('Arabic response counts require letters rather than English words, digits or vowel marks',()=>{
  assert.equal(countArabicWords('أَنَا طَالِبٌ فِي الْجَامِعَةِ.'),4);
  assert.equal(countArabicWords('English only 123 ١٢٣ ـ َ'),0);
  assert.equal(countWords('আমার একটি নির্দিষ্ট বলার লক্ষ্য আছে।'),6);
  assert.equal(classKey(1,2),'w01-c2');
});
test('unavailable or damaged browser storage stays usable and malformed state is constrained',()=>{
  const broken={getItem(){throw Error('blocked');},setItem(){throw Error('quota');}};
  assert.deepEqual(readProgress(broken,'key'),emptyProgress());assert.equal(saveProgress(broken,'key',emptyProgress()),false);
  assert.deepEqual(readProgress({getItem:()=>'{bad'},'key'),emptyProgress());
  const malicious=JSON.parse('{"startDate":"2026-02-30","preferences":{"vowels":"false"},"entries":{"__proto__":{"polluted":true},"w01-c1":{"answers":{"__proto__":"bad","q1":"كتاب"},"firstScore":{"correct":1,"total":2},"completedAt":"bad"},"w99-c1":{},"w01-c2":[]}}');
  const cleaned=sanitizeProgress(malicious);assert.equal(cleaned.startDate,'');assert.equal(cleaned.preferences.vowels,true);assert.deepEqual(Object.keys(cleaned.entries),['w01-c1']);assert.equal({}.polluted,undefined);assert.deepEqual(cleaned.entries['w01-c1'].answers,{q1:'كتاب'});assert.equal(cleaned.entries['w01-c1'].lastScore.percentage,50);
});
test('retakes preserve first scores and last submitted evidence until the next submission',()=>{
  const first=recordAttempt({answers:{q:'كَتَبَ'},draft:'أَنَا طَالِبٌ.'},{correct:1,total:2},'2026-12-19T00:00:00.000Z');
  const edited={...first,answers:{q:'يكتب'}};
  assert.deepEqual(edited.lastAnswers,{q:'كَتَبَ'});
  const next=recordAttempt(edited,{correct:2,total:2},'2026-12-20T00:00:00.000Z');
  assert.equal(next.firstScore.correct,1);assert.equal(next.lastScore.correct,2);assert.equal(next.attempts,2);assert.deepEqual(next.lastAnswers,{q:'يكتب'});assert.equal(next.draft,'أَنَا طَالِبٌ.');
});
test('class and vocabulary review schedules respond to actual completion and recall reports',()=>{
  const now='2026-12-19T00:00:00.000Z';
  const forgotten=reviewWord(null,false,now),known=reviewWord(forgotten,true,now),knownAgain=reviewWord(known,true,now);
  assert.equal(forgotten.intervalDays,1);assert.equal(known.intervalDays,3);assert.equal(knownAgain.intervalDays,6);
  const progress={...emptyProgress(),entries:{'w01-c1':{completedAt:now,nextReviewAt:'2026-12-22T00:00:00.000Z'},'w01-c2':{nextReviewAt:now}}};
  assert.equal(dueClasses(progress,'2026-12-21T00:00:00.000Z').length,0);assert.equal(dueClasses(progress,'2026-12-22T00:00:00.000Z').length,1);
});
test('progress export can be restored across devices while unrelated JSON is rejected',()=>{
  const progress={...emptyProgress(),course:'lugaish-arabic-year',entries:{'w52-c3':{draft:'هذا جوابي.',reflection:'আমি আরও পরিষ্কার করে লিখব।'}}};
  const restored=parseProgressImport(JSON.stringify(progress));assert.equal(restored.entries['w52-c3'].draft,'هذا جوابي.');
  assert.throws(()=>parseProgressImport('{}'));assert.throws(()=>parseProgressImport('{bad'));assert.throws(()=>parseProgressImport(JSON.stringify({...progress,version:2})));
});
test('alphabet covers all28 letters and the six non-connecting letters',()=>{
  assert.equal(alphabet.length,28);assert.equal(new Set(alphabet.map(item=>item.ar)).size,28);
  assert.deepEqual(alphabet.filter(item=>!item.joinsNext).map(item=>item.ar),['ا','د','ذ','ر','ز','و']);
  assert.ok(alphabet.every(item=>item.nameAr&&item.audioId&&item.nameBn&&item.soundBn));
});
test('the restricted regular paradigm generates known correct forms and refuses arbitrary weak verbs',()=>{
  const kataba=regularParadigm('kataba');assert.equal(kataba.length,14);
  assert.equal(kataba.find(row=>row.pronoun==='أَنَا').past,'كَتَبْتُ');assert.equal(kataba.find(row=>row.pronoun==='هُنَّ').present,'يَكْتُبْنَ');assert.equal(kataba.find(row=>row.pronoun==='أَنْتِ').imperative,'اُكْتُبِي');
  assert.equal(regularParadigm('jalasa').find(row=>row.pronoun==='أَنْتَ').imperative,'اِجْلِسْ');
  assert.deepEqual(regularParadigm('qala'),[]);assert.equal(weakVerbSamples.find(row=>row.past==='قَالَ').imperative,'قُلْ');
  assert.equal(regularVerbs.length,4);
});
test('question-command recognition supports vowels and conjunctions without pretending to solve the subject',()=>{
  assert.deepEqual(decodeCommands('اِقْرَأِ النَّصَّ وَاسْتَخْرِجْ مِثَالًا.').map(item=>item.bn),['পড়ুন','লেখা থেকে খুঁজে নিন']);
  assert.equal(decodeCommands('قَارِنْ بَيْنَ الرَّأْيَيْنِ.').some(item=>item.bn==='তুলনা করুন'),true);
  assert.equal(decodeCommands('هذا نص عن القراءة.').length,0);
});
