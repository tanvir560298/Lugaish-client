import { Link } from 'react-router-dom';
import { BookOpen, Clock3, Headphones, Mic, PenLine } from 'lucide-react';
import '../components/course-showcase.css';

export function IeltsMasteryCourse() {
  return <article className="web-course-card" data-course="ielts-mastery">
    <div className="web-course-visual" style={{ background: 'linear-gradient(135deg, #122e2b, #193b35 60%, #10282b)' }}>
      <span className="web-course-visual-label" style={{ color: '#b6dfc9', fontSize: '.8rem' }}>LUGAISH IELTS STUDIO</span>
      <div style={{ margin: 'auto 0', position: 'relative', zIndex: 1 }}><span style={{ display: 'block', fontSize: 'clamp(2.5rem, 4vw, 4rem)', fontWeight: 750, lineHeight: 1.05, letterSpacing: '-.04em', color: '#edf3ef' }}>Four skills.<br />One clear plan.</span><span style={{ display: 'block', color: '#b6dfc9', marginTop: '20px', fontSize: '1rem' }}>60 classes · 8 weeks · your pace</span></div>
      <div className="web-course-visual-bottom" style={{ fontSize: '.8rem', color: '#b6dfc9' }}><span>ACADEMIC IELTS</span><span>START TODAY</span></div>
      <span className="web-course-orbit" aria-hidden="true" />
    </div>
    <div className="web-course-copy"><div className="web-course-topline"><span className="web-open-label" style={{ fontSize: '.8rem' }}>ALL 60 CLASSES AVAILABLE</span><span className="web-course-free">Free course</span></div><h3>IELTS Studio: your complete practice course</h3><p>Build your confidence in Speaking, Listening, Reading and Writing with 15 focused classes in each skill. Study clear methods, try original exercises, review your evidence, and follow an eight-week plan.</p><div className="web-course-meta" style={{ fontSize: '.875rem' }}><span><Mic size={16} />Speaking recording</span><span><Headphones size={16} />Listening audio</span><span><BookOpen size={16} />Reading with explanations</span><span><PenLine size={16} />Timed writing & models</span><span><Clock3 size={16} />Saved drafts & progress</span></div><div className="web-course-bottom"><Link className="lx-primary" to="/learn/ielts" style={{ background: '#246c59', color: '#fff', borderColor: '#246c59', fontSize: '.95rem' }}>Explore IELTS Studio</Link><span style={{ fontSize: '.875rem' }}>Original practice · all four skills</span></div></div>
  </article>;
}
