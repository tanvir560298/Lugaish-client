// Local practice helpers. Accuracy and word counts are practice feedback, not IELTS bands.
const TRACKS = new Set(['academic', 'general']);
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_TEXT_LENGTH = 100_000;
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const safeKey = (key) => typeof key === 'string' && key.length > 0 && key.length <= 160 && !UNSAFE_KEYS.has(key);
const textValue = (value) => typeof value === 'string' ? value : (typeof value === 'number' && Number.isFinite(value) ? String(value) : '');
const boundedText = (value) => typeof value === 'string' ? value.slice(0, MAX_TEXT_LENGTH) : '';

export function normalizeAnswer(value) {
  return textValue(value).normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ').replace(/\.$/u, '').trim();
}

export function countWords(text) {
  // Whitespace separates words; contractions, hyphenated words, emails and numbers stay together.
  // Standalone punctuation is excluded. This is a helpful writing counter, not examiner scoring.
  return (textValue(text).trim().match(/\S+/gu) || []).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

export function gradeQuestions(questions, answers = {}) {
  const items = Array.isArray(questions) ? questions : [];
  const submittedAnswers = isRecord(answers) ? answers : {};
  const results = items.map((item, index) => {
    const question = isRecord(item) ? item : {};
    const id = typeof question.id === 'string' ? question.id : String(index);
    const accepted = (Array.isArray(question.answer) ? question.answer : [question.answer]).map(textValue).filter((answer) => normalizeAnswer(answer) !== '');
    const submitted = own(submittedAnswers, id) ? textValue(submittedAnswers[id]) : '';
    const normalized = normalizeAnswer(submitted);
    const limit = Number.isInteger(question.wordLimit) && question.wordLimit > 0 ? question.wordLimit : null;
    const overLimit = limit !== null && countWords(submitted) > limit;
    return {
      id,
      correct: normalized !== '' && !overLimit && accepted.some((answer) => normalizeAnswer(answer) === normalized),
      answer: accepted[0] || '',
      explanation: typeof question.explanation === 'string' ? question.explanation : '',
      submitted,
      overLimit,
    };
  });
  const correct = results.filter((result) => result.correct).length;
  const total = results.length;
  return { correct, total, percentage: total ? Math.round((correct / total) * 100) : 0, results };
}

export function emptyProgress() {
  return { version: 1, track: 'academic', startDate: '', lastLesson: '', entries: {} };
}

function validISO(value) {
  return typeof value === 'string' && value.length <= 40 && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u.test(value) && validDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value));
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function sanitizeScore(score) {
  if (!isRecord(score) || !Number.isInteger(score.total) || score.total < 0 || score.total > 1000 || !Number.isInteger(score.correct) || score.correct < 0 || score.correct > score.total) return null;
  return { correct: score.correct, total: score.total, percentage: score.total ? Math.round((score.correct / score.total) * 100) : 0 };
}

function sanitizeEntry(value) {
  if (!isRecord(value)) return null;
  const entry = {};
  for (const field of ['draft', 'draftTask1', 'draftTask2', 'notes', 'reflection']) {
    if (own(value, field) && typeof value[field] === 'string') entry[field] = boundedText(value[field]);
  }
  for (const field of ['answers', 'lastAnswers']) {
    if (!isRecord(value[field])) continue;
    entry[field] = {};
    for (const [key, answer] of Object.entries(value[field]).slice(0, 200)) {
      if (safeKey(key) && typeof answer === 'string') entry[field][key] = boundedText(answer);
    }
  }
  if (Array.isArray(value.selfChecks)) entry.selfChecks = [...new Set(value.selfChecks.filter((item) => typeof item === 'string' && safeKey(item)).slice(0, 100))];
  for (const field of ['completedAt', 'nextReviewAt', 'reviewedAt', 'attemptedAt']) {
    if (validISO(value[field])) entry[field] = value[field];
  }
  for (const field of ['firstScore', 'lastScore']) {
    const score = sanitizeScore(value[field]);
    if (score) entry[field] = score;
  }
  if (Number.isInteger(value.attempts) && value.attempts >= 0 && value.attempts <= 1_000_000) entry.attempts = value.attempts;
  if (entry.firstScore && !entry.lastScore) entry.lastScore = { ...entry.firstScore };
  if (entry.lastScore && !entry.firstScore) entry.firstScore = { ...entry.lastScore };
  if (entry.firstScore && !entry.attempts) entry.attempts = 1;
  return entry;
}

export function sanitizeProgress(input) {
  const progress = emptyProgress();
  if (!isRecord(input)) return progress;
  if (TRACKS.has(input.track)) progress.track = input.track;
  if (validDate(input.startDate)) progress.startDate = input.startDate;
  if (typeof input.lastLesson === 'string' && safeKey(input.lastLesson)) progress.lastLesson = input.lastLesson;
  if (isRecord(input.entries)) {
    for (const [key, value] of Object.entries(input.entries).slice(0, 1000)) {
      if (!/^(academic|general):[a-zA-Z0-9][a-zA-Z0-9_-]{0,120}$/u.test(key)) continue;
      const entry = sanitizeEntry(value);
      if (entry) progress.entries[key] = entry;
    }
  }
  return progress;
}

export function readProgress(storage, key) {
  try {
    return sanitizeProgress(JSON.parse(storage.getItem(key) || 'null'));
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(storage, key, data) {
  try {
    storage.setItem(key, JSON.stringify(sanitizeProgress(data)));
    return true;
  } catch {
    return false;
  }
}

export function entryKey(track, id) {
  return `${track}:${id}`;
}

export function recordAttempt(entry, grade, nowISO) {
  const previous = sanitizeEntry(entry) || {};
  const score = sanitizeScore(grade) || { correct: 0, total: 0, percentage: 0 };
  return {
    ...previous,
    firstScore: previous.firstScore || { ...score },
    lastScore: { ...score },
    lastAnswers: { ...previous.answers },
    attempts: (previous.attempts || 0) + 1,
    ...(validISO(nowISO) ? { attemptedAt: nowISO } : {}),
  };
}

export function getDueReviews(progress, nowISO) {
  const now = Date.parse(nowISO);
  if (!Number.isFinite(now)) return [];
  return Object.entries(sanitizeProgress(progress).entries)
    .filter(([, entry]) => entry.completedAt && entry.nextReviewAt && Date.parse(entry.nextReviewAt) <= now)
    .sort(([, first], [, second]) => Date.parse(first.nextReviewAt) - Date.parse(second.nextReviewAt))
    .map(([key, entry]) => ({ key, ...entry }));
}
