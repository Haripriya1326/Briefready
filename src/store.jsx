import {createContext,useContext,useEffect,useState} from 'react'
import {Navigate} from 'react-router-dom'
import {api,getToken,signOut} from './api'
const Ctx=createContext();export const useApp=()=>useContext(Ctx)
const empty={projects:[],active:undefined,activity:[],user:{name:'',email:'',role:''},notif:{email:true,digest:false,reminders:true}}
export function AppProvider({children}){
 const [s,setS]=useState(empty);const [ready,setReady]=useState(false);const [error,setError]=useState('')
 const [toast,setToast]=useState(null)
 const say=m=>{setToast(m);clearTimeout(window.__t);window.__t=setTimeout(()=>setToast(null),3500)}
 const fail=e=>{say(e.message);load()} // reload so the screen matches the database again
 const activity=()=>api('/users/me/activity').then(r=>setS(p=>({...p,activity:r.activity}))).catch(()=>{})
 async function load(){if(!getToken())return;setError('')
  try{const [me,pr,ac,st]=await Promise.all(['/auth/me','/projects','/users/me/activity','/settings'].map(u=>api(u)))
   setS(p=>({user:me.user,projects:pr.projects,activity:ac.activity,notif:st.settings.notif,active:p.active||pr.projects[0]?.id}));setReady(true)}
  catch(e){setError(e.message)}}
 useEffect(()=>{load()},[])
 const up=f=>{const v=typeof f==='function'?f(s):f;setS(p=>({...p,...v}));if(v.notif)api('/settings',{method:'PATCH',body:{notif:v.notif}}).catch(fail)}
 const project=s.projects.find(p=>p.id===s.active)||s.projects[0]
 const put=pr=>setS(p=>({...p,projects:p.projects.map(x=>x.id===pr.id?pr:x)}))
 const patch=async fn=>{const old=project,next=fn(old);put(next)
  try{if(next.brief!==old.brief){const {saved,...body}=next.brief;await api(`/projects/${old.id}/brief`,{method:'PUT',body})}
   for(const [k,v] of Object.entries(next.resolved||{}))if(!!old.resolved?.[k]!==v)await api(`/projects/${old.id}/questions/${k}`,{method:'PATCH',body:{resolved:v}})
   activity()}catch(e){fail(e)}}
 const analyse=async id=>{await api(`/projects/${id}/ai/clarity-map`,{method:'POST',body:{applyToProject:true}})
  put((await api('/projects/'+id)).project);activity()}
 // Creates the project, then runs the AI. If only the AI fails, the project is still saved and can be re-run.
 const add=async data=>{const {project:pr}=await api('/projects',{method:'POST',body:data})
  setS(p=>({...p,projects:[pr,...p.projects],active:pr.id}))
  try{await analyse(pr.id);return 'Clarity map generated'}catch(e){return 'Project saved. AI analysis failed: '+e.message}}
 const del=id=>api('/projects/'+id,{method:'DELETE'}).then(()=>{setS(p=>{const l=p.projects.filter(x=>x.id!==id);return {...p,projects:l,active:l[0]?.id}});activity()}).catch(fail)
 const removeAll=()=>api('/projects',{method:'DELETE'}).then(()=>{setS(p=>({...p,projects:[],active:undefined}));say('All projects deleted');activity()}).catch(fail)
 const copy=async t=>{try{await navigator.clipboard.writeText(t);say('Copied to clipboard')}catch{say('Copy blocked by this browser')}}
 const log=()=>{} // the server records activity
 return <Ctx.Provider value={{s,up,say,project,patch,add,del,removeAll,analyse,copy,log,load,ready,error}}>{children}
 {toast&&<div role="status" className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 border border-gold bg-navy px-4 py-2.5 text-sm text-beige shadow-xl">{toast}</div>}</Ctx.Provider>}
export function Guard({children}){const {ready,error,load}=useApp()
 if(!getToken())return <Navigate to="/signin" replace/>
 if(ready)return children
 return <div className="grid min-h-screen place-content-center gap-3 p-6 text-center" role="status"><p>{error||'Loading your workspace…'}</p>{error&&<><button className="btn" onClick={load}>Try again</button><button className="btn btn-o" onClick={signOut}>Sign out</button></>}</div>}
export const stats=p=>{const q=p.items.filter(i=>i.q);const open=q.filter(i=>!p.resolved?.[i.id]).length;const c=k=>p.items.filter(i=>i.s===k).length
 return {open,total:q.length,confirmed:c('confirmed'),unclear:c('unclear'),missing:c('missing'),progress:q.length?Math.round(100*(q.length-open)/q.length):p.items.length?100:0,status:!p.items.length?'Not analysed':open===0?'Clear':'Needs clarification'}}
