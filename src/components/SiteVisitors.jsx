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
  async function load(){setLoading(true);setError('');try{setResult(await api.getSiteVisitors());}catch{setError('Visitor count unavailable. Please retry.');}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  return <section className="section-card p-6" aria-label="Developer website analytics"><h2 className="text-xl font-bold">Website visitors · Last 24 hours</h2><p className="mt-3 text-4xl font-bold" role="status">{loading?'Loading…':error?'Unavailable':result?.visitors?.toLocaleString()}</p><p className="mt-3 text-sm text-slate-400">Unique browsers seen in the rolling last 24 hours. Repeat visits count once; devices and cleared browser storage count separately. Tracking starts with this update and respects browser privacy opt-outs.</p>{error&&<p role="alert">{error}</p>}<button type="button" className="glow-button glow-button-muted mt-4" onClick={load} disabled={loading}>Refresh</button>{result&&<p className="mt-2 text-sm text-slate-400">Updated {new Date(result.asOf).toLocaleString()}</p>}</section>;
}
