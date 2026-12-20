import { useEffect, useRef, useState } from 'react';
import { Download, Mic, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { createVoiceRecorder } from '../speaking/recording.js';
import { alphabet, vowelSigns } from './toolkit.js';
import { stripVowels } from './engine.js';

export function ArabicText({ children, vowels = true, as: Tag = 'p', className = '' }) {
  return <Tag dir="rtl" lang="ar" className={`ay-arabic ${className}`}>{vowels ? children : stripVowels(children)}</Tag>;
}
export function BnText({ children }) { return <div className="ay-prose">{String(children || '').split(/\n\s*\n/).filter(Boolean).map((part,i)=><p key={i}>{part}</p>)}</div>; }

export function SpeakButton({ text, label = 'আরবি শুনুন' }) {
  const [speaking,setSpeaking]=useState(false),[error,setError]=useState('');
  const current=useRef(null);
  useEffect(()=>()=>{if(current.current){current.current=null;window.speechSynthesis?.cancel();}},[]);
  const play=()=>{
    if(speaking){current.current=null;window.speechSynthesis?.cancel();setSpeaking(false);return;}
    const synthesis=window.speechSynthesis;
    const voice=synthesis?.getVoices().find(item=>/^ar(?:-|_)/i.test(item.lang));
    if(!synthesis||!window.SpeechSynthesisUtterance||!voice){setError('এই ব্রাউজারে আরবি কণ্ঠ পাওয়া যাচ্ছে না। নিচের সাপ্তাহিক অডিও ব্যবহার করুন।');return;}
    synthesis.cancel();setError('');setSpeaking(true);
    const chunks=String(text||'').match(/[^.!?؟\n]+[.!?؟\n]*|[^.!?؟\n]+$/gu)||[text];let index=0;
    const next=()=>{
      if(index>=chunks.length){current.current=null;setSpeaking(false);return;}
      const utterance=new window.SpeechSynthesisUtterance(chunks[index++]);
      utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.85;current.current=utterance;
      utterance.onend=()=>{if(current.current===utterance)next();};
      utterance.onerror=event=>{if(current.current!==utterance)return;current.current=null;setSpeaking(false);if(!['canceled','interrupted'].includes(event.error))setError('কণ্ঠ চালানো যায়নি। সাপ্তাহিক অডিও চেষ্টা করুন।');};
      synthesis.speak(utterance);
    };next();
  };
  return <span className="ay-speak-control"><button type="button" className="ay-speak" aria-label={speaking?'শোনা বন্ধ করুন':label} onClick={play}>{speaking?<Pause size={17}/>:<Volume2 size={17}/>}<span>{speaking?'বন্ধ':'শুনুন'}</span></button>{error&&<span className="ay-fine ay-error" role="status">{error}</span>}</span>;
}

export function WeeklyAudio({ week, kind = 'dialogue', text, active = true }) {
  const ref=useRef(null),[failed,setFailed]=useState(false);
  useEffect(()=>{if(!active)ref.current?.pause();},[active]);
  return <section className="ay-audio"><div className="ay-section-title"><Volume2 size={20}/><strong>{kind==='dialogue'?'সাপ্তাহিক সংলাপ শুনুন':'পাঠটি শুনুন'}</strong></div><p>মূল শিক্ষামূলক লেখার কৃত্রিম কণ্ঠ। আগে শুনে অর্থ ধরুন, পরে ছোট অংশ শুনে সঙ্গে বলুন। উচ্চারণের মানবিক মূল্যায়নের জন্য শিক্ষক বা দক্ষ বক্তার সাহায্য নিন।</p>{!failed?<audio ref={ref} controls preload="none" onError={()=>setFailed(true)} src={`/audio/arabic/week-${String(week).padStart(2,'0')}-${kind}.mp3`} aria-label={`${week} সপ্তাহের ${kind==='dialogue'?'সংলাপ':'পাঠ'} অডিও`}/>:<><p>অডিও লোড হয়নি। ব্রাউজারের আরবি কণ্ঠ চেষ্টা করুন।</p><SpeakButton text={text}/></>}<a className="ay-text-link" href={`/audio/arabic/week-${String(week).padStart(2,'0')}-${kind}.mp3`} download>অডিও ডাউনলোড</a></section>;
}

export function ArabicInput({ label, value, onChange, rows = 5, placeholder = 'اُكْتُبْ هُنَا', maxLength = 30000, short = false, answerLanguage = 'ar' }) {
  const ref=useRef(null);
  const insert=(text,erase=false)=>{
    const input=ref.current;if(!input)return;
    let start=input.selectionStart??value.length,end=input.selectionEnd??value.length;
    if(erase&&start===end&&start>0){
      const before=value.slice(0,start);
      if(typeof Intl.Segmenter==='function'){const segments=[...new Intl.Segmenter('ar',{granularity:'grapheme'}).segment(before)];start=segments.at(-1)?.index??start-1;}
      else start--;
    }
    const next=value.slice(0,start)+text+value.slice(end);
    if(next.length>maxLength)return;
    onChange(next);
    requestAnimationFrame(()=>{ref.current?.focus();ref.current?.setSelectionRange(start+text.length,start+text.length);});
  };
  return <div className="ay-input"><label><span>{label}</span>{short?<input ref={ref} dir={answerLanguage==='ar'?'rtl':'auto'} lang={answerLanguage} autoComplete="off" type="text" value={value} maxLength={maxLength} onChange={event=>onChange(event.target.value)} placeholder={placeholder}/>:<textarea ref={ref} dir="rtl" lang="ar" rows={rows} value={value} maxLength={maxLength} onChange={event=>onChange(event.target.value)} placeholder={placeholder}/>}</label><details className="ay-keyboard"><summary>আরবি কীবোর্ড খুলুন</summary><div className="ay-keys" dir="rtl">{[...alphabet.map(item=>item.ar),'أ','إ','آ','ء','ؤ','ئ','ة','ى','َ','ِ','ُ','ْ','ّ','ً','ٍ','ٌ'].map(letter=><button type="button" key={letter} lang="ar" aria-label={`লিখুন ${letter}`} onClick={()=>insert(letter)}>{letter}</button>)}</div><div className="ay-actions"><button type="button" className="ay-button ay-small" onClick={()=>insert(' ')}>ফাঁক</button><button type="button" className="ay-button ay-small" onClick={()=>insert('',true)}>পেছনের অক্ষর মুছুন</button></div></details></div>;
}

export function PracticeTimer({ seconds = 120, label = 'অনুশীলনের সময়', active = true }) {
  const [remaining,setRemaining]=useState(seconds),[running,setRunning]=useState(false),deadline=useRef(0);
  useEffect(()=>{if(!active)setRunning(false);},[active]);
  useEffect(()=>{if(!running)return;const tick=()=>{const value=Math.max(0,Math.ceil((deadline.current-Date.now())/1000));setRemaining(value);if(!value)setRunning(false);};tick();const timer=setInterval(tick,250);return()=>clearInterval(timer);},[running]);
  return <div className="ay-timer"><div><span className="ay-meta">{label}</span><strong>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</strong></div><button type="button" className="ay-button ay-small" disabled={!remaining} onClick={()=>{if(!running)deadline.current=Date.now()+remaining*1000;setRunning(!running);}}>{running?'থামান':'শুরু'}</button><button type="button" className="ay-icon-button" aria-label={`${label} আবার শুরু করুন`} onClick={()=>{setRunning(false);setRemaining(seconds);}}><RotateCcw size={17}/></button>{remaining===0&&<span role="status">সময় শেষ। উত্তর শেষ করে পর্যালোচনা করুন।</span>}</div>;
}

export function ArabicRecorder({ active, onRecorded }) {
  const recorder=useRef(null),playback=useRef(null),[state,setState]=useState({status:'idle',url:'',duration:0,error:''});
  useEffect(()=>{recorder.current=createVoiceRecorder({onChange:setState,onRecorded,maxDurationSeconds:600,maxBytes:24*1024*1024});return()=>recorder.current?.dispose();},[onRecorded]);
  useEffect(()=>{if(!active){recorder.current?.stop();playback.current?.pause();}},[active]);
  const busy=['requesting','recording','stopping'].includes(state.status);
  return <section className="ay-recorder"><div className="ay-section-title"><Mic size={21}/><strong>নিজের বলা শুনে দেখুন</strong></div><p>মডেল পড়ে মুখস্থ বলার আগে নিজের উত্তর দিন। এরপর রেকর্ড শুনে একটি নির্দিষ্ট উন্নতি বাছুন।</p><div className="ay-actions"><button type="button" className="ay-button ay-primary" disabled={state.status==='stopping'} onClick={()=>busy?recorder.current.stop():recorder.current.start()}>{state.status==='requesting'?'অনুমতির অনুরোধ বাতিল':state.status==='recording'?'রেকর্ড থামান':state.status==='stopping'?'রেকর্ড তৈরি হচ্ছে…':state.url?'নতুন রেকর্ড করুন':'আরবি বলা রেকর্ড করুন'}</button><span className="ay-meta" role="status">{state.status==='recording'?'রেকর্ড হচ্ছে · সর্বোচ্চ ১০ মিনিট':state.url?`${Math.round(state.duration)} সেকেন্ড রেকর্ড হয়েছে`:'শুধু বোতাম চাপলে মাইক্রোফোন চালু হবে।'}</span></div>{state.error&&<p className="ay-error" role="alert">{state.error}</p>}{state.url&&<><audio ref={playback} controls src={state.url} aria-label="আপনার আরবি বলা"/><a className="ay-text-link" href={state.url} download="lugaish-arabic-speaking"><Download size={16}/>রেকর্ড ডাউনলোড করুন</a></>}<p className="ay-fine">অডিও আপলোড হয় না; শুধু এই ক্লাসের খোলা ট্যাবে থাকে। বের হওয়ার আগে ডাউনলোড করুন। রেকর্ড করা সম্ভব না হলে জোরে বলুন এবং কী বললেন তা নোট করুন।</p></section>;
}

export function ScriptLab() {
  const [selected,setSelected]=useState(alphabet[0]),[sample,setSample]=useState('');
  return <div className="ay-script-lab"><h2>বর্ণ ও ধ্বনির কর্মশালা</h2><p>একই বর্ণের রূপ অবস্থানভেদে বদলায়। ا د ذ ر ز و পরের বর্ণের সঙ্গে যুক্ত হয় না; মাঝের রূপের নমুনা তাই আগের বর্ণের সঙ্গে সংযুক্ত রূপ দেখায়। বাংলা নাম উচ্চারণের আনুমানিক সাহায্য; আরবি শুনে মিলিয়ে নিন।</p><div className="ay-alphabet" dir="rtl">{alphabet.map(letter=><button type="button" key={letter.ar} onClick={()=>setSelected(letter)} aria-pressed={letter.ar===selected.ar}><span lang="ar">{letter.ar}</span><small lang="bn">{letter.nameBn}</small></button>)}</div><section className="ay-letter-card"><div><ArabicText>{selected.ar}</ArabicText><h3>{selected.nameBn}</h3><p>{selected.soundBn}</p></div><div className="ay-letter-forms">{[['আলাদা',selected.ar],['শুরু',selected.initial],['মাঝে',selected.medial],['শেষ',selected.final]].map(([label,form])=><div key={label}><span>{label}</span><ArabicText>{form}</ArabicText></div>)}</div><p className="ay-fine">{selected.joinsNext?'এই বর্ণ পরের সংযোগযোগ্য বর্ণের সঙ্গে যুক্ত হতে পারে।':'এই বর্ণের পরে সংযোগ ভেঙে যায়।'}</p><audio key={selected.audioId} controls preload="none" src={`/audio/arabic/${selected.audioId}.mp3`} aria-label={`${selected.nameBn} বর্ণের নাম`}/><SpeakButton text={selected.nameAr} label="বর্ণের নাম শুনুন"/></section><h3>ছোট স্বর, দীর্ঘ স্বর ও চিহ্ন</h3><div className="ay-vowel-grid">{vowelSigns.map(sign=><article key={sign.nameBn}><ArabicText>{sign.ar}</ArabicText><strong>{sign.nameBn}</strong><p>{sign.explanationBn}</p><SpeakButton text={sign.ar}/></article>)}</div><ArabicInput label="দেখে লিখুন, তারপর না দেখে আবার লিখুন" value={sample} onChange={setSample}/><p className="ay-fine">এই খাতায় টাইপ করা লেখার উচ্চারণ স্বয়ংক্রিয়ভাবে মূল্যায়ন করা হচ্ছে না।</p></div>;
}
