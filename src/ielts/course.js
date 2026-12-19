import { speakingLessons, listeningLessons } from './speakingListening.js';
import { readingLessons, writingLessons } from './readingWriting.js';

export const modules = [
  { id: 'speaking', title: 'Speaking', short: 'Speak with clarity', description: 'Find your voice. Develop ideas, tell stories, and discuss unfamiliar questions.', exam: '11–14 minutes · 3 parts', color: 'mint', lessons: speakingLessons },
  { id: 'listening', title: 'Listening', short: 'Hear the detail', description: 'Follow conversations and lectures, notice corrections, and catch the evidence.', exam: 'About 30 minutes · 40 questions', color: 'blue', lessons: listeningLessons },
  { id: 'reading', title: 'Reading', short: 'Read with purpose', description: 'Navigate complex texts, separate claims from facts, and manage your time.', exam: '60 minutes · 40 questions', color: 'gold', lessons: readingLessons },
  { id: 'writing', title: 'Writing', short: 'Make every idea count', description: 'Explain visual information and build clear, developed academic arguments.', exam: '60 minutes · 2 tasks', color: 'rose', lessons: writingLessons },
];

export const lessons = Array.from({ length: 15 }, (_, i) => modules.map(module => module.lessons[i])).flat();
export const findLesson = id => lessons.find(lesson => lesson.id === id);
export const lessonUrl = lesson => `/learn/ielts/${lesson.module}/${String(lesson.number).padStart(2, '0')}`;
export const weeks = Array.from({ length: 8 }, (_, i) => ({
  number: i + 1,
  title: ['Build your baseline', 'Find the evidence', 'Control the task', 'Develop your ideas', 'Handle complexity', 'Work under pressure', 'Repair and rehearse', 'Bring it together'][i],
  focus: ['Learn the format, make a first attempt, and start your error log.', 'Notice paraphrases, organise responses, and practise with intention.', 'Build reliable methods for different question and task types.', 'Support your answers with precise evidence and well-chosen examples.', 'Tackle longer language, nuanced claims, and unfamiliar topics.', 'Keep your method while working against the clock.', 'Revisit recurring errors and compare a fresh attempt with your baseline.', 'Complete each capstone, then use official full-length practice to benchmark.'][i],
  lessons: lessons.filter(lesson => Math.ceil(lesson.number / 2) === i + 1),
}));

export const resources = [
  { title: 'Official Academic sample tests', description: 'Use full-length official materials to benchmark after weeks 1, 4, and 8.', url: 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test' },
  { title: 'How IELTS is scored', description: 'Read the official criteria and understand the difference between practice accuracy and a band score.', url: 'https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail' },
  { title: 'Academic Listening format', description: 'Four recordings, 40 questions. Practise with authentic audio as well as our synthetic drills.', url: 'https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-listening' },
  { title: 'Academic Reading format', description: 'Three sections and 40 questions in 60 minutes, including answer transfer.', url: 'https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-reading' },
  { title: 'Academic Writing format', description: 'At least 150 words for Task 1 and 250 for Task 2. Task 2 carries twice the weight.', url: 'https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing' },
  { title: 'Speaking format and criteria', description: 'Understand all three parts and the four equally weighted assessment criteria.', url: 'https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-speaking' },
];

export function resourcesFor(track) {
  if (track !== 'general') return resources;
  return resources.map((resource, i) => ({
    ...resource,
    title: resource.title.replace('Academic', 'General Training'),
    description: i === 3 ? 'Everyday, workplace and longer general-interest texts: 40 questions in 60 minutes.' : i === 4 ? 'A letter of at least 150 words and an essay of at least 250 words. Task 2 carries twice the weight.' : resource.description,
    url: i === 0 ? 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions/general-training-test' : resource.url.replace('/ielts-academic-test/ielts-academic-format-reading', '/ielts-general-training-test/ielts-general-training-format-reading').replace('/ielts-academic-test/ielts-academic-format-writing', '/ielts-general-training-test/ielts-general-training-format-writing'),
  }));
}
