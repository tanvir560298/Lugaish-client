import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, Check, CheckCircle2, Clock3, Download, Headphones, Mic, PenLine, Play, RotateCcw, Target } from 'lucide-react';
import { createVoiceRecorder } from '../speaking/recording.js';
import { modules, lessons, weeks, findLesson, lessonUrl, resourcesFor } from './course.js';
import { countWords, entryKey, getDueReviews, gradeQuestions, recordAttempt } from './engine.js';
import { useCourseProgress, downloadProgress } from './useCourseProgress.js';
import { TaskVisual } from './TaskVisual.jsx';
import './ielts.css';

const icons = { speaking: Mic, listening: Headphones, reading: BookOpen, writing: PenLine };
const weekOf = lesson => Math.ceil(lesson.number / 2);
const entryFor = (progress, lesson) => progress.entries[entryKey(progress.track, lesson.id)] || {};
const timeLabel = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function Text({ children, className = '' }) {
  return <div className={`im-text ${className}`}>{String(children || '').split(/\n\s*\n/).filter(Boolean).map((part, i) => <p key={i}>{part}</p>)}</div>;
}

function Timer({ seconds, label = 'Practice timer', active = true }) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(false);
  const deadline = useRef(0);
  useEffect(() => { if (!active) setRunning(false); }, [active]);
  useEffect(() => {
    if (!running) return undefined;
    const tick = () => {
      const next = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0) setRunning(false);
    };
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [running]);
  const toggle = () => {
    if (running) { setRemaining(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))); setRunning(false); }
    else if (remaining > 0) { deadline.current = Date.now() + remaining * 1000; setRunning(true); }
  };
  return <div className={`im-timer ${remaining === 0 ? 'im-timer-done' : ''}`}>
    <div><span className="im-meta">{label}</span><strong aria-label={`${Math.floor(remaining / 60)} minutes ${remaining % 60} seconds remaining`}>{timeLabel(remaining)}</strong></div>
    <button type="button" className="im-button im-button-small" onClick={toggle} disabled={!remaining}>{running ? 'Pause' : 'Start'}</button>
    <button type="button" className="im-icon-button" aria-label={`Reset ${label.toLowerCase()}`} onClick={() => { setRunning(false); setRemaining(seconds); }}><RotateCcw size={17} /></button>
    {remaining === 0 && <span role="status">Time is up. Finish your attempt, then review.</span>}
  </div>;
}

function ListeningAudio({ lesson, transcript, active }) {
  const audio = useRef(null);
  const speech = useRef(null);
  const [failed, setFailed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [audioError, setAudioError] = useState('');
  useEffect(() => () => { speech.current = null; window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { if (!active) { audio.current?.pause(); speech.current = null; window.speechSynthesis?.cancel(); setSpeaking(false); } }, [active]);
  const browserVoice = () => {
    if (speaking) { speech.current = null; window.speechSynthesis?.cancel(); setSpeaking(false); return; }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { setAudioError('Browser speech is unavailable. You can read the transcript below and use the official recordings in Resources.'); return; }
    const chunks = transcript.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [transcript];
    setSpeaking(true); setAudioError('');
    let index = 0;
    const play = () => {
      if (index >= chunks.length) { setSpeaking(false); speech.current = null; return; }
      const utterance = new window.SpeechSynthesisUtterance(chunks[index++]);
      utterance.lang = 'en-GB'; utterance.rate = 0.95;
      const voice = window.speechSynthesis.getVoices().find(v => v.lang === 'en-GB');
      if (voice) utterance.voice = voice;
      speech.current = utterance;
      utterance.onend = () => { if (speech.current === utterance) play(); };
      utterance.onerror = () => { if (speech.current !== utterance) return; setSpeaking(false); setAudioError('Speech playback stopped. Try again or open the transcript.'); };
      window.speechSynthesis.speak(utterance);
    };
    play();
  };
  return <div className="im-audio">
    <div className="im-inline"><Headphones size={22} /><div><strong>Listen for the evidence</strong><p>Original practice script · synthetic voice</p></div></div>
    <p>Read the questions first. Listen once for your first attempt; replay and open the transcript when you review. These focused drills are shorter than the real test.</p>
    {!failed && <audio ref={audio} controls preload="none" src={`/audio/ielts/${lesson.id}.mp3`} onError={() => setFailed(true)} aria-label={`${lesson.title} listening audio`} />}
    {!failed && <label className="im-speed">Playback speed <select defaultValue="1" onChange={event => { if (audio.current) audio.current.playbackRate = Number(event.target.value); }}><option value="0.85">0.85×</option><option value="1">1× · first attempt</option><option value="1.15">1.15×</option></select></label>}
    {failed && <><p>The audio file could not load. Use the browser voice or reveal the transcript.</p><button type="button" className="im-button" onClick={browserVoice}>{speaking ? 'Stop browser voice' : 'Play browser voice'}</button></>}
    {audioError && <p role="status">{audioError}</p>}
    <details><summary>Reveal transcript for review</summary><Text>{transcript}</Text></details>
  </div>;
}

function Recorder({ onRecorded, active }) {
  const recorder = useRef(null);
  const playback = useRef(null);
  const [state, setState] = useState({ status: 'idle', url: '', duration: 0, error: '' });
  useEffect(() => {
    recorder.current = createVoiceRecorder({ onChange: setState, onRecorded, maxDurationSeconds: 900, maxBytes: 32 * 1024 * 1024 });
    return () => recorder.current?.dispose();
  }, [onRecorded]);
  useEffect(() => { if (!active) { recorder.current?.stop(); playback.current?.pause(); } }, [active]);
  const busy = ['requesting', 'recording', 'stopping'].includes(state.status);
  return <section className="im-recording" aria-label="Speaking recorder">
    <div className="im-inline"><Mic size={22} /><div><strong>Your speaking studio</strong><p>Record, listen back, and choose one thing to improve.</p></div></div>
    <div className="im-actions">
      <button type="button" className="im-button im-primary" disabled={state.status === 'stopping'} onClick={() => busy ? recorder.current.stop() : recorder.current.start()}>{state.status === 'requesting' ? 'Cancel microphone request' : state.status === 'recording' ? 'Stop recording' : state.status === 'stopping' ? 'Finishing recording…' : state.url ? 'Record a new attempt' : 'Record my response'}</button>
      <span role="status">{state.status === 'recording' ? 'Recording · 15-minute limit' : state.url ? `${Math.round(state.duration)} seconds recorded` : 'Microphone starts only when you choose Record.'}</span>
    </div>
    {state.error && <p className="im-error" role="alert">{state.error}</p>}
    {state.url && <><audio ref={playback} controls src={state.url} aria-label="Your recorded speaking response" /><a className="im-text-link" href={state.url} download="lugaish-speaking-attempt">Download this recording</a></>}
    <p className="im-fine">Audio stays in this tab and is never uploaded. Download it before leaving this class. If recording is unavailable, practise aloud and write notes about your response below.</p>
  </section>;
}

function TrackSelector({ progress, updateSettings }) {
  return <label className="im-track">Your test <select value={progress.track} onChange={event => updateSettings({ track: event.target.value })}><option value="academic">IELTS Academic</option><option value="general">IELTS General Training</option></select></label>;
}

function CourseCard({ module, progress }) {
  const Icon = icons[module.id];
  const complete = module.lessons.filter(lesson => entryFor(progress, lesson).completedAt).length;
  const next = module.lessons.find(lesson => !entryFor(progress, lesson).completedAt) || module.lessons[0];
  return <article className={`im-module im-${module.color}`}>
    <div className="im-module-top"><span className="im-module-icon"><Icon size={23} /></span><span>15 classes</span></div>
    <h3>{module.title}</h3><p>{module.description}</p><p className="im-meta">{module.exam}</p>
    <div className="im-progress-label"><span>{complete} of 15 complete</span><span>{Math.round(complete / 15 * 100)}%</span></div>
    <progress max="15" value={complete} aria-label={`${module.title} progress`} />
    <Link to={lessonUrl(next)} className="im-module-link">{complete === 15 ? 'Revisit classes' : complete ? 'Continue module' : 'Explore classes'}<BookOpen size={17} /></Link>
  </article>;
}

function LessonRow({ lesson, progress }) {
  const entry = entryFor(progress, lesson);
  const Icon = icons[lesson.module];
  return <Link className={`im-lesson-row ${entry.completedAt ? 'im-row-complete' : ''}`} to={lessonUrl(lesson)}>
    <span className={`im-row-icon im-${modules.find(m => m.id === lesson.module).color}`}>{entry.completedAt ? <Check size={19} /> : <Icon size={19} />}</span>
    <span><span className="im-meta">{lesson.module} · class {String(lesson.number).padStart(2, '0')}</span><strong>{lesson.title}</strong></span>
    <span className="im-row-time">{entry.completedAt ? 'Complete' : `${lesson.duration} min`}</span>
  </Link>;
}

function Dashboard({ progress, updateSettings, updateEntry }) {
  const [view, setView] = useState('plan');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const resources = resourcesFor(progress.track);
  const complete = lessons.filter(lesson => entryFor(progress, lesson).completedAt).length;
  const resume = findLesson(progress.lastLesson);
  const next = resume && !entryFor(progress, resume).completedAt ? resume : lessons.find(lesson => !entryFor(progress, lesson).completedAt) || lessons[0];
  const due = getDueReviews(progress, new Date().toISOString()).filter(item => item.key.startsWith(`${progress.track}:`));
  const attempted = lessons.filter(lesson => entryFor(progress, lesson).attempts);
  const mistakes = attempted.flatMap(lesson => {
    const practice = progress.track === 'general' && lesson.generalPractice ? lesson.generalPractice : lesson.practice;
    const entry = entryFor(progress, lesson);
    return practice.questions ? gradeQuestions(practice.questions, entry.lastAnswers || entry.answers || {}).results.filter(result => !result.correct).map(result => ({ lesson, result })) : [];
  });
  const scheduledDate = week => {
    if (!progress.startDate) return '';
    const date = new Date(`${progress.startDate}T12:00:00Z`);
    if (Number.isNaN(date.getTime())) return '';
    date.setUTCDate(date.getUTCDate() + (week - 1) * 7);
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date);
  };
  const filtered = lessons.filter(lesson => (filter === 'all' || lesson.module === filter) && `${lesson.title} ${lesson.skill} ${lesson.module}`.toLowerCase().includes(search.toLowerCase()));
  return <>
    <header className="im-hero">
      <div className="im-hero-copy"><span className="im-eyebrow">LUGAISH IELTS STUDIO</span><h1>A little practice.<br /><em>A stronger you.</em></h1><p>Four skills. Sixty focused classes. An eight-week path from understanding the test to practising with purpose.</p><div className="im-actions"><Link className="im-button im-primary" to={lessonUrl(next)}><Play size={17} />{complete ? 'Continue learning' : 'Start your first class'}</Link><a className="im-button" href="#course-content">Explore the course</a></div><span className="im-hero-note">Free to study · all classes open · your pace</span></div>
      <aside className="im-roadmap" aria-label="Your course progress"><div className="im-roadmap-top"><span className="im-eyebrow">YOUR NEXT CHAPTER</span><Target size={21} /></div><div className="im-big-number">{String(complete).padStart(2, '0')}<span>/ 60 classes</span></div><progress max="60" value={complete} aria-label="Overall course progress" /><p>{complete === 60 ? 'Every class complete. Revisit your error log and benchmark with official tests.' : 'Consistency builds confidence. Start with one class and one useful reflection.'}</p><div className="im-roadmap-foot"><span><Clock3 size={16} />8 weeks</span><span>15 classes per skill</span></div></aside>
    </header>
    <div className="im-course-bar"><TrackSelector progress={progress} updateSettings={updateSettings} /><span>Original lessons & exercises · Academic first</span><button type="button" className="im-text-link" onClick={() => downloadProgress(progress)}><Download size={16} />Export my progress</button></div>
    <section className="im-module-grid" aria-label="The four IELTS modules">{modules.map(module => <CourseCard key={module.id} module={module} progress={progress} />)}</section>
    <section id="course-content" className="im-content-section"><div className="im-section-heading"><div><span className="im-eyebrow">SHOW UP. PRACTISE. REFLECT.</span><h2>Your practice, with a plan.</h2></div><p>Study about 7–9 hours a week, including review. Spread classes across six days and keep one lighter day. Take longer when you need it.</p></div>
      <nav className="im-tabs" aria-label="Course views">{[['plan', 'Eight-week plan'], ['classes', 'All 60 classes'], ['review', `Review & error log${due.length ? ` (${due.length} due)` : ''}`], ['resources', 'Resources']].map(([id, label]) => <button type="button" aria-pressed={view === id} onClick={() => setView(id)} key={id}>{label}</button>)}</nav>
      {view === 'plan' && <><div className="im-plan-intro"><p>Weeks 1–7 have two classes per skill; week 8 has one capstone per skill. Pair two shorter classes on two days. Keep review and official mock tests outside the class count.</p><label>Plan start date <input type="date" value={progress.startDate} onChange={event => updateSettings({ startDate: event.target.value })} /></label></div><div className="im-weeks">{weeks.map(week => <details key={week.number} open={week.number === weekOf(next) ? true : undefined} className="im-week"><summary><span className="im-week-number">W{week.number}</span><span><strong>{week.title}</strong><span className="im-meta">{week.lessons.length} classes · {week.lessons.filter(l => entryFor(progress, l).completedAt).length} complete{scheduledDate(week.number) ? ` · from ${scheduledDate(week.number)}` : ''}</span></span></summary><p>{week.focus}</p>{week.lessons.map(lesson => <LessonRow key={lesson.id} lesson={lesson} progress={progress} />)}{[1, 4, 8].includes(week.number) && <div className="im-benchmark"><strong>Independent benchmark</strong><p>Use an <a href={resources[0].url} target="_blank" rel="noreferrer">official {progress.track === 'general' ? 'General Training' : 'Academic'} sample test</a>. Follow its full timing and compare your error patterns. Ask a qualified teacher to assess your writing and speaking.</p></div>}</details>)}</div></>}
      {view === 'classes' && <><div className="im-class-filters"><label className="im-search">Find a class<input type="search" placeholder="Try ‘headings’ or ‘opinion’" value={search} onChange={event => setSearch(event.target.value)} /></label><label>Module<select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All four skills</option>{modules.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label></div><p className="im-meta" role="status">{filtered.length} classes</p><div className="im-class-list">{filtered.map(lesson => <LessonRow key={lesson.id} lesson={lesson} progress={progress} />)}</div>{!filtered.length && <p>No classes match. Try another word or module.</p>}</>}
      {view === 'review' && <div className="im-review"><h3>Spaced review</h3><p>Completed classes return for review after three days. Revisit the task, explain an error, and choose a new target.</p>{due.length ? due.map(item => { const lesson = findLesson(item.key.split(':')[1]); return lesson && <div key={item.key} className="im-review-item"><LessonRow lesson={lesson} progress={progress} /><button type="button" className="im-button im-button-small" onClick={() => updateEntry(item.key, { reviewedAt: new Date().toISOString(), nextReviewAt: new Date(Date.now() + 7 * 86400000).toISOString() })}>Reviewed · revisit in 7 days</button></div>; }) : <p className="im-empty">No reviews due yet. Your first completed class will appear here in three days.</p>}<h3>Your answer evidence</h3><p>Incorrect or unfinished answers from your latest objective attempts appear here. Reattempt the class to update the log.</p>{mistakes.length ? mistakes.map(({ lesson, result }) => <article className="im-error-item" key={`${lesson.id}-${result.id}`}><Link to={lessonUrl(lesson)}>{lesson.title}</Link><p><strong>Your answer:</strong> {result.submitted || 'No answer'}<br /><strong>Accepted answer:</strong> {result.answer}</p><p>{result.explanation}</p></article>) : <p className="im-empty">No answer errors logged yet. Try a Listening or Reading class.</p>}<h3>Reflections & first attempts</h3>{lessons.filter(l => entryFor(progress, l).reflection || entryFor(progress, l).firstScore).map(lesson => { const entry = entryFor(progress, lesson); return <article className="im-error-item" key={lesson.id}><Link to={lessonUrl(lesson)}>{lesson.title}</Link>{entry.firstScore && <p>First attempt: {entry.firstScore.correct}/{entry.firstScore.total} · Latest: {entry.lastScore.correct}/{entry.lastScore.total} · {entry.attempts} attempt{entry.attempts === 1 ? '' : 's'}</p>}<Text>{entry.reflection}</Text></article>; })}</div>}
      {view === 'resources' && <><p className="im-resource-intro">Lugaish provides original teaching material and focused drills. Use official full-length tests for exam simulation and a qualified teacher for individual Writing and Speaking feedback. No band or admission outcome is guaranteed.</p><div className="im-resource-grid">{resources.map(resource => <a key={resource.url} href={resource.url} className="im-resource" target="_blank" rel="noreferrer"><BookOpen size={22} /><h3>{resource.title}</h3><p>{resource.description}</p><span>Open official IELTS resource</span></a>)}</div><Link className="im-foundation" to="/learn/ielts-writing"><PenLine size={24} /><span><strong>Want a gentler start with grammar?</strong><span>The original Writing Foundation lessons are still here, with Bangla explanations and sentence practice.</span></span></Link></>}
    </section>
  </>;
}

function ObjectivePractice({ lesson, practice, entry, update, active }) {
  const [message, setMessage] = useState('');
  const submitted = Boolean(entry.attemptedAt);
  const grade = gradeQuestions(practice.questions, entry.answers || {});
  const answer = (question, value) => { update({ answers: { ...entry.answers, [question.id]: value }, attemptedAt: '' }); setMessage(''); };
  const check = event => {
    event.preventDefault();
    update(current => recordAttempt(current, grade, new Date().toISOString()));
    setMessage(`Practice accuracy: ${grade.correct} out of ${grade.total}. Review the evidence for each answer below.`);
  };
  return <>
    {practice.transcript && <ListeningAudio lesson={lesson} transcript={practice.transcript} active={active} />}
    {practice.passage && <section className="im-passage" aria-label="Reading passage"><span className="im-eyebrow">ORIGINAL PRACTICE TEXT</span><Text>{practice.passage}</Text></section>}
    <form onSubmit={check} className="im-questions"><h3>Find your evidence</h3><p>Follow each word limit. Answers are checked after you submit the set. This is practice accuracy, not an IELTS band score.</p>
      {practice.questions.map((question, i) => { const result = grade.results[i]; return <fieldset key={question.id} className={`im-question ${submitted ? result.correct ? 'im-correct' : 'im-incorrect' : ''}`}><legend><span>{i + 1}.</span> {question.prompt}</legend>{question.wordLimit && <p className="im-meta">Write no more than {question.wordLimit} word{question.wordLimit === 1 ? '' : 's'}.</p>}{question.type === 'choice' ? question.options.map((option, optionIndex) => <label className="im-option" key={optionIndex}><input type="radio" name={question.id} value={option} checked={entry.answers?.[question.id] === option} onChange={event => answer(question, event.target.value)} /><span>{option}</span></label>) : <label className="im-answer-label">Your answer<input autoComplete="off" type="text" maxLength={300} value={entry.answers?.[question.id] || ''} onChange={event => answer(question, event.target.value)} /></label>}{submitted && <div className="im-feedback"><strong>{result.correct ? 'Correct' : result.overLimit ? 'Over the word limit' : 'Review this answer'} · {result.answer}</strong><p>{result.explanation}</p></div>}</fieldset>; })}
      <div className="im-actions"><button type="submit" className="im-button im-primary" disabled={submitted}>Check my answers</button>{submitted && <button type="button" className="im-button" onClick={() => { update({ answers: {}, attemptedAt: '' }); setMessage('Answers cleared for a fresh attempt. Your first score is preserved.'); }}>Try a fresh attempt</button>}</div>
      <div className="im-result" role="status">{message || (submitted ? `Practice accuracy: ${grade.correct}/${grade.total} · ${grade.percentage}%.` : '')}</div>
      {entry.firstScore && <p className="im-fine">First attempt: {entry.firstScore.correct}/{entry.firstScore.total} · Latest submitted attempt: {entry.lastScore.correct}/{entry.lastScore.total} · Attempts: {entry.attempts}</p>}
    </form>
  </>;
}

function ProductivePractice({ lesson, practice, entry, update, onRecorded, active, track }) {
  const writing = practice.type === 'writing';
  const words = countWords(entry.draft || '');
  return <>
    <section className="im-task"><span className="im-eyebrow">{writing ? 'YOUR WRITING TASK' : 'YOUR SPEAKING TASK'}</span><Text>{practice.prompt}</Text>{writing && track === 'academic' && <TaskVisual lessonId={lesson.id} />}</section>
    {!writing && <><div className="im-speaking-timers">{practice.preparationSeconds > 0 && <Timer key="prep" seconds={practice.preparationSeconds} label="Preparation timer" active={active} />}<Timer key="response" seconds={practice.responseSeconds || 120} label="Response timer" active={active} /></div><Recorder onRecorded={onRecorded} active={active} /></>}
    {writing && (practice.tasks ? practice.tasks.map((task, i) => <label className="im-draft-label" key={task.label}>{task.label} response <span>{countWords(entry[`draftTask${i + 1}`] || '')} words · aim for at least {task.minWords}</span><textarea rows={i === 0 ? 10 : 16} value={entry[`draftTask${i + 1}`] || ''} maxLength={40000} placeholder={`Write your ${task.label} response here…`} onChange={event => update({ [`draftTask${i + 1}`]: event.target.value })} /><small>Drafts save in this browser. Complete both tasks within the shared 60-minute timer.</small></label>) : <label className="im-draft-label">Your response <span>{words} words · aim for at least {practice.minWords}</span><textarea rows={18} value={entry.draft || ''} maxLength={40000} placeholder="Make a brief plan above, then write your response here…" onChange={event => update({ draft: event.target.value })} /><small>Word count is a practice guide. Hyphenated words and contractions count as one. Drafts save in this browser.</small></label>)}
    <label className="im-draft-label">{writing ? 'Plan & revision notes' : 'Speaking notes or response transcript'}<textarea rows={5} maxLength={20000} value={entry.notes || ''} placeholder={writing ? 'Identify the main features or your position. After writing, note a specific revision.' : 'After speaking aloud, note what you said, where you hesitated, and how you could improve. You can write a transcript instead of recording.'} onChange={event => update({ notes: event.target.value })} /></label>
    <details className="im-model"><summary>Study a model after your own attempt</summary><Text>{practice.modelAnswer}</Text><p className="im-fine">One possible response, written for this course. Use it to notice decisions and language; develop your own answer.</p></details>
    <fieldset className="im-checklist"><legend>Review your own work</legend><p>These are reflection criteria, not an examiner assessment. Check an item only after finding evidence in your response.</p>{practice.checklist.map((item, i) => <label className="im-option" key={item}><input type="checkbox" checked={(entry.selfChecks || []).includes(String(i))} onChange={event => update({ selfChecks: event.target.checked ? [...(entry.selfChecks || []), String(i)] : (entry.selfChecks || []).filter(value => value !== String(i)) })} /><span>{item}</span></label>)}</fieldset>
  </>;
}

function LessonView({ lesson, progress, updateEntry }) {
  const [step, setStep] = useState('learn');
  const [recorded, setRecorded] = useState(false);
  const recordedCallback = useRef(() => setRecorded(true)).current;
  const [message, setMessage] = useState('');
  const entry = entryFor(progress, lesson);
  const key = entryKey(progress.track, lesson.id);
  const update = patch => updateEntry(key, patch);
  const practice = progress.track === 'general' && lesson.generalPractice ? lesson.generalPractice : lesson.practice;
  const module = modules.find(item => item.id === lesson.module);
  const Icon = icons[lesson.module];
  const objective = practice.type === 'objective';
  const practiced = objective ? Boolean(entry.attemptedAt) && practice.questions.every(question => (entry.answers?.[question.id] || '').trim()) : practice.type === 'writing' ? (practice.tasks ? practice.tasks.every((task, i) => countWords(entry[`draftTask${i + 1}`] || '') >= task.minWords) : countWords(entry.draft || '') >= practice.minWords) : recorded || countWords(entry.notes || '') >= 20;
  const checksDone = objective || practice.checklist.every((_, i) => (entry.selfChecks || []).includes(String(i)));
  const canComplete = practiced && checksDone && (entry.reflection || '').trim().length >= 15;
  const next = lessons[lessons.indexOf(lesson) + 1];
  const finish = () => {
    if (!canComplete) return;
    const now = new Date().toISOString();
    update({ completedAt: entry.completedAt || now, nextReviewAt: new Date(Date.now() + 3 * 86400000).toISOString() });
    setMessage('Class complete. Your review is scheduled in three days.');
  };
  return <div className="im-lesson-layout">
    <aside className="im-sidebar"><Link to="/learn/ielts" className="im-text-link">Course overview</Link><div className={`im-sidebar-title im-${module.color}`}><Icon size={22} /><h2>{module.title}</h2></div><nav aria-label={`${module.title} classes`}>{module.lessons.map(item => <Link key={item.id} to={lessonUrl(item)} aria-current={item.id === lesson.id ? 'page' : undefined}><span>{entryFor(progress, item).completedAt ? <CheckCircle2 size={17} /> : String(item.number).padStart(2, '0')}</span><span>{item.title}</span></Link>)}</nav><p className="im-fine">All classes are open. Follow the sequence or revisit a skill.</p></aside>
    <article className="im-lesson-main"><header className="im-lesson-header"><div className="im-lesson-kicker"><span className={`im-pill im-${module.color}`}>{module.title}</span><span>WEEK {weekOf(lesson)} · CLASS {String(lesson.number).padStart(2, '0')} OF 15</span></div><h1>{lesson.title}</h1><p>{lesson.skill}</p><div className="im-inline im-meta"><Clock3 size={16} />{lesson.duration} minutes including study & review <span>·</span>{lesson.level}{entry.completedAt && <span className="im-completed"><CheckCircle2 size={16} />Complete</span>}</div></header>
      <nav className="im-tabs" aria-label="Class steps">{[['learn', '1. Learn'], ['practise', '2. Practise'], ['reflect', '3. Reflect']].map(([id, label]) => <button type="button" key={id} aria-pressed={step === id} onClick={() => setStep(id)}>{label}</button>)}</nav>
      <div hidden={step !== 'learn'} className="im-step"><section className="im-outcomes"><span className="im-eyebrow">BY THE END OF THIS CLASS</span><ul>{lesson.outcomes.map(outcome => <li key={outcome}><CheckCircle2 size={17} /><span>{outcome}</span></li>)}</ul></section>{lesson.lesson.map((section, i) => <section className="im-teaching" key={i}><h2>{section.title}</h2><Text>{section.body}</Text></section>)}<section className="im-worked"><span className="im-eyebrow">SEE THE THINKING</span><h2>A worked example</h2><Text>{lesson.workedExample.prompt}</Text><blockquote><Text>{lesson.workedExample.response}</Text></blockquote><Text>{lesson.workedExample.why}</Text></section><button type="button" className="im-button im-primary" onClick={() => setStep('practise')}>Put it into practice</button></div>
      <div hidden={step !== 'practise'} className="im-step"><h2>Make your own attempt.</h2><Text>{practice.instructions}</Text>{progress.track === 'general' && !lesson.generalPractice && ['reading', 'writing'].includes(lesson.module) && <p className="im-note">This class uses an Academic-style task. Its language and reading strategies transfer to General Training; use General Training official materials for a full-format benchmark.</p>}{lesson.module !== 'speaking' && <Timer seconds={(practice.timeMinutes || 20) * 60} label="Task timer" active={step === 'practise'} />}{objective ? <ObjectivePractice lesson={lesson} practice={practice} entry={entry} update={update} active={step === 'practise'} /> : <ProductivePractice lesson={lesson} practice={practice} entry={entry} update={update} onRecorded={recordedCallback} active={step === 'practise'} track={progress.track} />}<button type="button" className="im-button im-next-step" onClick={() => setStep('reflect')}>Continue to reflection</button></div>
      <div hidden={step !== 'reflect'} className="im-step"><h2>Keep the lesson. Improve the next attempt.</h2><section className="im-reflection-prompts"><h3>Think it through</h3><ul>{lesson.review.map(question => <li key={question}>{question}</li>)}</ul></section><label className="im-draft-label">Your reflection & next target<textarea rows={5} maxLength={12000} value={entry.reflection || ''} onChange={event => update({ reflection: event.target.value })} placeholder="Name one specific piece of evidence, one mistake or strength, and what you will change next time." /></label><section className="im-homework"><span className="im-eyebrow">BETWEEN CLASSES</span><Text>{lesson.homework}</Text></section><div className="im-completion"><p>{objective ? 'Answer every question, check your set, then write a specific reflection.' : practice.type === 'writing' ? practice.tasks ? 'Write at least 150 words for Task 1 and 250 for Task 2, review every criterion, and add a reflection.' : `Write at least ${practice.minWords} words, review every criterion, and add a reflection.` : 'Record your response or write at least 20 words of speaking notes, review every criterion, and add a reflection.'}</p><button type="button" className="im-button im-primary" disabled={!canComplete} onClick={finish}><CheckCircle2 size={18} />{entry.completedAt ? 'Save review & reflection' : 'Complete this class'}</button>{entry.completedAt && next && <Link className="im-button" to={lessonUrl(next)}>Next planned class</Link>}{entry.completedAt && !next && <Link className="im-button" to="/learn/ielts">Return to your course</Link>}<p role="status">{message}</p>{entry.completedAt && <p className="im-fine">Class completion records your practice and self-review. It does not certify a band score.</p>}</div></div>
    </article>
  </div>;
}

export function IeltsCoursePage() {
  const params = useParams();
  const { progress, saved, updateEntry, updateSettings } = useCourseProgress();
  const lesson = params.module && /^\d{1,2}$/.test(params.classNumber || '') ? findLesson(`${params.module}-${String(Number(params.classNumber)).padStart(2, '0')}`) : null;
  useEffect(() => { if (lesson && progress.lastLesson !== lesson.id) updateSettings({ lastLesson: lesson.id }); }, [lesson, progress.lastLesson, updateSettings]);
  const invalid = Boolean(params['*']) || ((params.module || params.classNumber) && !lesson);
  return <div className="im-shell"><div className="im-breadcrumb"><Link to="/learn">Courses</Link><span>/</span><Link to="/learn/ielts">IELTS Studio</Link>{lesson && <><span>/</span><span>{lesson.module}</span></>}</div>{lesson && <div className="im-lesson-toolbar"><TrackSelector progress={progress} updateSettings={updateSettings} /><span className="im-save-status" role="status">{saved ? 'Saved in this browser' : 'Saving is unavailable. Export your progress before leaving.'}</span><button className="im-text-link" type="button" onClick={() => downloadProgress(progress)}><Download size={16} />Export progress</button></div>}{invalid ? <section className="im-not-found"><h1>That class could not be found.</h1><p>Choose any of the 60 classes from your course plan.</p><Link className="im-button im-primary" to="/learn/ielts">Open the course</Link></section> : lesson ? <LessonView key={`${progress.track}:${lesson.id}`} lesson={lesson} progress={progress} updateEntry={updateEntry} /> : <Dashboard progress={progress} updateSettings={updateSettings} updateEntry={updateEntry} />}<footer className="im-course-footer"><span>{saved ? 'Progress, drafts & notes save in this browser. Export a copy to keep a backup.' : 'Browser storage is unavailable or full. Your current work is in memory; export a copy before leaving.'}</span><span>Independent IELTS preparation by Lugaish.</span></footer></div>;
}
