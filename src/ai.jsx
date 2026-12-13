import {useEffect,useState} from 'react'
import {Sparkles,Download} from 'lucide-react'
import {api,blob} from './api'
import {useApp} from './store'

const LABEL={'clarity-lens':'AI clarity lens','scope-boundary':'AI scope boundary','client-questions':'AI client questions','project-grief':'AI risk review'}
const words=k=>k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase())
const HIDE=['id','start','end','index']

// Shows any saved AI result without hard-coding each feature's fields.
function View({v}){
 if(Array.isArray(v))return <ul className="space-y-3">{v.map((x,i)=><li key={i} className="border-l-2 border-gold pl-3"><View v={x}/></li>)}</ul>
 if(v&&typeof v==='object')return <dl className="space-y-1">{Object.entries(v).filter(([k,x])=>!HIDE.includes(k)&&x!==null&&x!=='').map(([k,x])=><div key={k}><dt className="inline font-semibold">{words(k)}: </dt><dd className="inline text-slate2"><View v={x}/></dd></div>)}</dl>
 return <span>{String(v)}</span>
}
export function AiPanel({id,feature}){
 const {say}=useApp();const [res,setRes]=useState(null);const [busy,setBusy]=useState(false)
 useEffect(()=>{api(`/projects/${id}/ai`).then(r=>setRes(r.results[feature])).catch(()=>{})},[id])
 const run=async()=>{setBusy(true);try{setRes((await api(`/projects/${id}/ai/${feature}`,{method:'POST',body:{}})).result)}catch(e){say(e.message)}setBusy(false)}
 return <section className="card noprint mt-6 p-5 text-sm"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">{LABEL[feature]}</h2><button className="btn" disabled={busy} onClick={run}><Sparkles size={15}/>{busy?'Working…':res?'Run again':'Run AI'}</button></div>
  {res?.stale&&<p className="mt-2 text-warn">The project changed after this was generated. Run it again.</p>}{res&&<div className="mt-4"><View v={res.data}/></div>}</section>
}
export function Analyse({id}){
 const {analyse,say}=useApp();const [busy,setBusy]=useState(false)
 return <button className="gold-btn px-4 py-2" disabled={busy} onClick={async()=>{setBusy(true);try{await analyse(id)}catch(e){say(e.message)}setBusy(false)}}>{busy?'Analysing…':'Run AI analysis'}</button>
}
export function PdfButton({p}){
 const {say}=useApp()
 const go=async()=>{try{const url=URL.createObjectURL(await blob(`/projects/${p.id}/report.pdf`));const a=document.createElement('a');a.href=url;a.download=p.name.replace(/[^\w-]+/g,'-')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){say(e.message)}}
 return <button className="btn btn-o" onClick={go}><Download size={15}/>PDF report</button>
}
