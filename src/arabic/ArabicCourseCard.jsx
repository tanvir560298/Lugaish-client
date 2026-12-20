import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, Languages, Mic } from 'lucide-react';
import '../components/course-showcase.css';

export function ArabicCourseCard() {
  return <article className="web-course-card" data-course="arabic-year">
    <div className="web-course-visual" style={{background:'linear-gradient(135deg,#142c2b,#1b3932 60%,#132b31)'}}>
      <span className="web-course-visual-label" style={{color:'#b8dfc9',fontSize:'.8rem'}}>LUGAISH · ARABIC YEAR</span>
      <div style={{margin:'auto 0',position:'relative',zIndex:1}}><span lang="ar" dir="rtl" style={{display:'block',fontFamily:'var(--campus-font-arabic, serif)',fontSize:'clamp(3rem,6vw,5rem)',color:'#edf3ef',lineHeight:1.6}}>نَفْهَمُ وَنَتَكَلَّمُ</span><span lang="bn" style={{display:'block',color:'#b8dfc9',fontSize:'1.05rem',marginTop:'15px'}}>৫২ সপ্তাহ · ১৫৬ ক্লাস · চার স্তর</span></div>
      <div className="web-course-visual-bottom" style={{fontSize:'.8rem',color:'#b8dfc9'}}><span>READ · SPEAK · UNDERSTAND</span><span>FREE TO STUDY</span></div><span className="web-course-orbit" aria-hidden="true"/>
    </div>
    <div className="web-course-copy" lang="bn"><div className="web-course-topline"><span className="web-open-label" style={{fontSize:'.8rem'}}>সম্পূর্ণ এক বছরের পথ</span><span className="web-course-free">বিনা মূল্যে</span></div><h3>আরবির এক বছরের পথ: বর্ণ থেকে পাঠ বোঝা</h3><p>বাংলায় দিকনির্দেশ নিয়ে মানক আরবি শিখুন। মদিনা সিরিজের বিষয়ভিত্তিক ভিত্তি, নিজের কথায় বলা, লেখা পড়ে প্রশ্ন বোঝা এবং প্রমাণ দিয়ে উত্তর তৈরি—প্রতি সপ্তাহে তিনটি ক্লাস ও পুনরাবৃত্তির জায়গা।</p><div className="web-course-meta" style={{fontSize:'.875rem'}}><span><CalendarDays size={16}/>৫২ সপ্তাহের পাঠপরিকল্পনা</span><span><Mic size={16}/>সংলাপ ও বলার অনুশীলন</span><span><BookOpen size={16}/>পড়া, লেখা ও প্রশ্ন বোঝা</span><span><Languages size={16}/>বাংলা সহায়তা · মানক আরবি</span></div><div className="web-course-bottom"><Link className="lx-primary" to="/learn/arabic" style={{background:'#246c59',borderColor:'#246c59',color:'#fff',fontSize:'.95rem'}}>আরবি শেখা শুরু করি</Link><span style={{fontSize:'.875rem'}}>বর্ণ থেকে বিশ্ববিদ্যালয়ের পাঠের প্রস্তুতি</span></div></div>
  </article>;
}
