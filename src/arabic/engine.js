// Arabic practice feedback is formative: it does not certify language proficiency.
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/gu;
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const safeKey = key => typeof key === 'string' && /^[\p{L}\p{N}_:.-]{1,160}$/u.test(key) && !['__proto__', 'prototype', 'constructor'].includes(key);
const string = value => typeof value === 'string' ? value.slice(0, 60000) : '';
export const classKey = (week, slot) => `w${String(week).padStart(2, '0')}-c${slot}`;
export function stripVowels(value) { return String(value || '').normalize('NFC').replace(MARKS, ''); }
export function normalizeArabicAnswer(value, comparison = 'letters') {
  let text = String(value ?? '').normalize('NFKC').normalize('NFC')
    .replace(/اً/gu,'ًا')
    .replace(/[\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/gu, '')
    .replace(/[،؛؟.!:,?"“”«»()\[\]]/gu, ' ').replace(/\s+/gu, ' ').trim();
  if (comparison === 'letters') text = text.replace(MARKS, '').replace(/ٱ/gu,'ا');
  return text; // Optional wasl marking is tolerated only in lexical mode; أ/إ/آ, ة/ه and ى/ي remain distinct.
}
export function countWords(value) { return (String(value || '').match(/\S+/gu) || []).filter(word => /[\p{L}\p{N}]/u.test(word)).length; }
export function countArabicWords(value) {
  return (String(value || '').match(/\S+/gu) || []).filter(word => Array.from(word).some(char => /\p{L}/u.test(char) && /\p{Script=Arabic}/u.test(char))).length;
}
export function gradeQuestions(questions, answers = {}) {
  const results = questions.map(question => {
    const submitted = object(answers) && own(answers, question.id) ? string(answers[question.id]) : '';
    const comparison = question.type === 'choice' ? 'exact' : question.comparison || 'letters';
    const accepted = (Array.isArray(question.answer) ? question.answer : [question.answer]).filter(answer => typeof answer === 'string');
    const value = normalizeArabicAnswer(submitted, comparison);
    return { id: question.id, submitted, answer: accepted[0] || '', correct: value !== '' && accepted.some(answer => normalizeArabicAnswer(answer, comparison) === value), explanationBn: question.explanationBn || '' };
  });
  const correct = results.filter(result => result.correct).length;
  return { correct, total: results.length, percentage: results.length ? Math.round(100 * correct / results.length) : 0, results };
}
export function emptyProgress() {
  return { version: 1, startDate: '', lastClass: '', preferences: { vowels: true, meaning: true }, entries: {}, words: {} };
}
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(`${value}T12:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}
function validTime(value) { return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/u.test(value) && validDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value)); }
function score(value) {
  return object(value) && Number.isInteger(value.total) && value.total > 0 && value.total <= 1000 && Number.isInteger(value.correct) && value.correct >= 0 && value.correct <= value.total
    ? { correct: value.correct, total: value.total, percentage: Math.round(value.correct / value.total * 100) } : null;
}
function cleanMap(value) {
  const result = {};
  if (object(value)) for (const [key, item] of Object.entries(value).slice(0, 200)) if (safeKey(key) && typeof item === 'string') result[key] = string(item);
  return result;
}
function cleanEntry(value) {
  if (!object(value)) return null;
  const result = {};
  for (const field of ['draft', 'notes', 'speakingNotes', 'reflection']) if (typeof value[field] === 'string') result[field] = string(value[field]);
  for (const field of ['answers', 'lastAnswers']) if (object(value[field])) result[field] = cleanMap(value[field]);
  if (Array.isArray(value.lastResults)) result.lastResults = value.lastResults.slice(0,100).filter(item=>object(item)&&safeKey(item.id)).map(item=>({id:item.id,correct:item.correct===true,submitted:string(item.submitted),answer:string(item.answer),explanationBn:string(item.explanationBn)}));
  for (const field of ['attemptedAt', 'completedAt', 'updatedAt', 'nextReviewAt', 'reviewedAt']) if (validTime(value[field])) result[field] = value[field];
  if (Array.isArray(value.selfChecks)) result.selfChecks = [...new Set(value.selfChecks.filter(item => typeof item === 'string' && /^\d{1,2}$/u.test(item)))];
  for (const field of ['firstScore', 'lastScore']) { const valid = score(value[field]); if (valid) result[field] = valid; }
  if (result.firstScore && !result.lastScore) result.lastScore = { ...result.firstScore };
  if (result.lastScore && !result.firstScore) result.firstScore = { ...result.lastScore };
  if (Number.isInteger(value.attempts) && value.attempts >= 0 && value.attempts < 1000000) result.attempts = value.attempts;
  if (result.firstScore && !result.attempts) result.attempts = 1;
  return result;
}
export function sanitizeProgress(value) {
  const result = emptyProgress();
  if (!object(value)) return result;
  if (validDate(value.startDate)) result.startDate = value.startDate;
  if (/^w(0[1-9]|[1-4]\d|5[0-2])-c[123]$/u.test(value.lastClass || '')) result.lastClass = value.lastClass;
  if (object(value.preferences)) for (const field of ['vowels', 'meaning']) if (typeof value.preferences[field] === 'boolean') result.preferences[field] = value.preferences[field];
  if (object(value.entries)) for (const [key, item] of Object.entries(value.entries).slice(0, 156)) {
    if (!/^w(0[1-9]|[1-4]\d|5[0-2])-c[123]$/u.test(key)) continue;
    const entry = cleanEntry(item); if (entry) result.entries[key] = entry;
  }
  if (object(value.words)) for (const [key, item] of Object.entries(value.words).slice(0, 2000)) {
    if (!safeKey(key) || !object(item) || !validTime(item.dueAt)) continue;
    result.words[key] = { dueAt: item.dueAt, intervalDays: Number.isInteger(item.intervalDays) && item.intervalDays > 0 && item.intervalDays <= 90 ? item.intervalDays : 1, attempts: Number.isInteger(item.attempts) && item.attempts > 0 && item.attempts < 1000000 ? item.attempts : 1, known: item.known === true };
  }
  return result;
}
export function readProgress(storage, key) { try { return sanitizeProgress(JSON.parse(storage.getItem(key) || 'null')); } catch { return emptyProgress(); } }
export function saveProgress(storage, key, value) { try { storage.setItem(key, JSON.stringify(sanitizeProgress(value))); return true; } catch { return false; } }
export function recordAttempt(entry, grade, now = new Date().toISOString()) {
  const previous = cleanEntry(entry) || {};
  const result = score(grade);
  if (!result) return previous;
  return { ...previous, firstScore: previous.firstScore || result, lastScore: result, lastAnswers: { ...previous.answers }, lastResults:Array.isArray(grade.results)?grade.results.map(item=>({...item})):previous.lastResults||[], attempts: (previous.attempts || 0) + 1, attemptedAt: now, updatedAt: now };
}
export function reviewWord(previous, remembered, now = new Date().toISOString()) {
  const intervalDays = remembered ? Math.min(60, Math.max(3, (previous?.intervalDays || 1) * 2)) : 1;
  return { intervalDays, dueAt: new Date(Date.parse(now) + intervalDays * 86400000).toISOString(), attempts: (previous?.attempts || 0) + 1, known: Boolean(remembered) };
}
export function dueClasses(progress, now = new Date().toISOString()) {
  const timestamp = Date.parse(now);
  return Object.entries(sanitizeProgress(progress).entries).filter(([, entry]) => entry.completedAt && entry.nextReviewAt && Date.parse(entry.nextReviewAt) <= timestamp).map(([id, entry]) => ({ id, ...entry }));
}
export function parseProgressImport(text) {
  if (typeof text !== 'string' || text.length > 8 * 1024 * 1024) throw new Error('ফাইলটি খুব বড় বা পড়া যাচ্ছে না।');
  let value; try { value = JSON.parse(text); } catch { throw new Error('এটি সঠিক JSON অগ্রগতির ফাইল নয়।'); }
  if (!object(value) || value.course !== 'lugaish-arabic-year' || value.version !== 1 || !object(value.entries)) throw new Error('Lugaish Arabic-এর নিজের export করা ফাইল বেছে নিন।');
  return sanitizeProgress(value);
}
