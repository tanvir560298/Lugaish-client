import { useEffect, useState } from 'react';
import { API_BASE_URL, api } from '../api/client.js';
export function VisitorTracker() {
  useEffect(()=>{
    if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
    let visitorId;
    try {visitorId=localStorage.getItem('lugaish_visitor_id');if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem('lugaish_visitor_id',visitorId);}}catch{return;}
    const ping=()=>{if(document.visibilityState==='hidden')return;fetch(`${API_BASE_URL}/site-visitors`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitorId}),keepalive:true}).catch(()=>{});};
    ping();const timer=setInterval(ping,300000);document.addEventListener('visibilitychange',ping);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',ping);};
  },[]);
  return null;
}
export function SiteVisitorsCard() {
  const [result,setResult]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  async function load(){setLoading(true);setError('');try{setResult(await api.getSiteVisitors());}catch(e){setError(e.message || 'আজকের হিসাব পাওয়া যাচ্ছে না।');}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  return <section className="section-card p-6" aria-label="Developer website analytics"><h2 className="text-xl font-bold">আজ ওয়েবসাইট খুলেছেন</h2><p className="mt-3 text-4xl font-bold" role="status">{loading?'Loading…':error?'Unavailable':result?.visitors?.toLocaleString()}</p><p className="mt-3 text-sm text-slate-400">আজ রাত ১২টা থেকে এখন পর্যন্ত পুরোনো ও নতুন সবাই মিলিয়ে। একই ব্রাউজার একবার গণনা হয়; আলাদা ডিভাইস আলাদাভাবে গণনা হবে। গণনা চালু হওয়ার আগের ভিজিটের তথ্য নেই।</p>{error&&<p role="alert">{error}</p>}<button type="button" className="glow-button glow-button-muted mt-4" onClick={load} disabled={loading}>Refresh</button>{result&&<p className="mt-2 text-sm text-slate-400">{result.date} · {result.zone} · Updated {new Date(result.asOf).toLocaleTimeString()}</p>}</section>;
}
