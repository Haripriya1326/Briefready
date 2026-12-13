import {useState,useEffect,useRef} from 'react'
import {NavLink,Outlet,Link,useNavigate,useLocation} from 'react-router-dom'
import {motion,AnimatePresence,useReducedMotion,animate} from 'framer-motion'
import {LayoutDashboard,FilePlus2,Network,Highlighter,BoxSelect,FileText,MessageCircleQuestion,FolderKanban,UserRound,Settings as Cog,Menu,X,Plus,Search,Eraser,ClipboardPaste,FileInput,Trash2,ArrowRight,Check,LogOut,Sparkles,Loader2} from 'lucide-react'
import {Bg,IconBox,Logo,Confirm,cx} from './ui'
import {useApp,stats} from './store'
import {SAMPLE,OPTS,mkProject} from './data'
import {api,signOut,setToken} from './api'
const NAV=[['/app','Overview',LayoutDashboard],['/app/new','New Project',FilePlus2],['/app/map','Project Clarity Map',Network],['/app/lens','Clarity Lens',Highlighter],['/app/scope','Scope Boundary',BoxSelect],['/app/brief','Project Brief',FileText],['/app/questions','Client Questions',MessageCircleQuestion],['/app/projects','My Projects',FolderKanban],['/app/account','My Account',UserRound],['/app/settings','Settings',Cog]]
const pop={hidden:{opacity:0,y:22,scale:.97},show:{opacity:1,y:0,scale:1,transition:{type:'spring',stiffness:200,damping:20}}}
const stag=(g=.08)=>({hidden:{},show:{transition:{staggerChildren:g,delayChildren:.05}}})
function Count({to}){const r=useReducedMotion();const [v,setV]=useState(r?to:0);useEffect(()=>{if(r){setV(to);return}const c=animate(0,to,{duration:1.1,ease:'easeOut',onUpdate:x=>setV(Math.round(x))});return()=>c.stop()},[to,r]);return <>{v}</>}
function Bar({pct,delay=0,className='h-1.5'}){const r=useReducedMotion();return <div className={'overflow-hidden rounded-full bg-silver/50 '+className}><motion.div className="h-full rounded-full bg-gradient-to-r from-gold to-[#F6E7BE]" initial={r?false:{width:0}} animate={{width:pct+'%'}} transition={{duration:1,delay,ease:[.2,.8,.2,1]}}/></div>}
export default function Shell(){const [o,setO]=useState(false);const loc=useLocation();const rm=useReducedMotion()
 return <div className="flex min-h-screen"><aside className={cx('fixed inset-y-0 left-0 z-40 w-64 shrink-0 overflow-y-auto bg-navy p-4 transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0',o?'translate-x-0':'-translate-x-full')}>
 <div className="mb-6 flex items-center justify-between"><Link to="/"><Logo light/></Link><button className="text-beige md:hidden" aria-label="Close menu" onClick={()=>setO(false)}><X/></button></div>
 <motion.nav className="space-y-1" initial={rm?false:"hidden"} animate="show" variants={stag(.05)}>{NAV.map(([to,l,I])=><motion.div key={to} variants={{hidden:{opacity:0,x:-18},show:{opacity:1,x:0}}} whileHover={{x:4}} whileTap={{scale:.97}}><NavLink to={to} end={to==='/app'} onClick={()=>setO(false)} className={({isActive})=>cx('group relative flex items-center gap-3 px-3 py-2.5 text-sm transition-colors',isActive?'font-semibold text-navy':'text-silver hover:text-beige')}>{({isActive})=><>{isActive&&<motion.span layoutId="navpill" className="absolute inset-0 rounded-sm bg-beige shadow-lg" transition={{type:'spring',stiffness:380,damping:30}}/>}<motion.span className="relative z-10" whileHover={{rotate:-8,scale:1.15}}><I size={17} strokeWidth={1.7}/></motion.span><span className="relative z-10">{l}</span>{isActive&&<motion.i layoutId="navdot" className="relative z-10 ml-auto h-1.5 w-1.5 rounded-full bg-gold"/>}</>}</NavLink></motion.div>)}</motion.nav></aside>
 {o&&<div className="fixed inset-0 z-30 bg-navy/50 md:hidden" onClick={()=>setO(false)}/>}
 <div className="relative min-w-0 flex-1"><Bg/><header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur md:hidden"><button aria-label="Open menu" onClick={()=>setO(true)}><Menu/></button><Logo/></header>
 <main className="relative z-10 mx-auto max-w-6xl p-5 md:p-8"><AnimatePresence mode="wait"><motion.div key={loc.pathname} initial={rm?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={rm?undefined:{opacity:0,y:-8}} transition={{duration:.25}}><Outlet/></motion.div></AnimatePresence></main></div></div>}
const Chips=({v,set,opts,label})=><fieldset><legend className="mb-1.5 text-sm font-medium">{label}</legend><div className="flex flex-wrap gap-2">{opts.map(o=><motion.button type="button" key={o} aria-pressed={v===o} whileHover={{y:-2}} whileTap={{scale:.92}} animate={{scale:v===o?1.04:1}} transition={{type:'spring',stiffness:420,damping:18}} onClick={()=>set(v===o?'':o)} className={cx('inline-flex items-center gap-1 border px-3 py-1.5 text-sm transition-colors',v===o?'border-gold bg-navy text-beige shadow-[0_6px_16px_-6px_rgba(214,179,106,.7)]':'border-line bg-white hover:border-gold')}>{v===o&&<motion.span initial={{scale:0,width:0}} animate={{scale:1,width:'auto'}}><Check size={13}/></motion.span>}{o}</motion.button>)}</div></fieldset>
export function Overview(){const {s}=useApp();const L=s.projects.map(stats)
 const T=s.projects.length,B=s.projects.filter(p=>p.brief.saved).length,P=L.reduce((a,x)=>a+x.open,0),Q=L.reduce((a,x)=>a+x.total,0)
 const cards=[['Total Projects',T,FolderKanban,T?100:0],['Projects Analysed',T,Network,T?100:0],['Briefs Generated',B,FileText,T?Math.round(100*B/T):0],['Pending Clarifications',P,MessageCircleQuestion,Q?Math.round(100*P/Q):0]]
 return <div><div className="mb-8 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold">Welcome back, {s.user.name.split(' ')[0]}</h1><p className="mt-1 text-slate2">Here is where your projects stand.</p></div><Link to="/app/new" className="gold-btn inline-flex items-center gap-2 px-5 py-2.5"><Plus size={16}/>Create New Project</Link></div>
 <motion.div variants={stag()} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([t,n,I,pc],i)=><motion.div key={t} variants={pop} whileHover={{y:-6,rotate:-.6}} whileTap={{scale:.97}} className="card group cursor-default p-5 transition-shadow hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,.6),0_0_0_1px_#D6B36A]"><div className="flex items-center gap-4"><motion.span whileHover={{rotate:12,scale:1.1}}><IconBox icon={I}/></motion.span><div><div className="font-head text-3xl font-bold"><Count to={n}/></div><div className="text-sm text-slate2">{t}</div></div></div><Bar pct={pc} delay={.3+i*.1} className="mt-4 h-1"/></motion.div>)}</motion.div>
 <motion.div variants={stag(.12)} initial="hidden" animate="show" className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]"><motion.section variants={pop} className="card p-5"><h2 className="mb-3 text-lg font-bold">Recent projects</h2>{s.projects.length?s.projects.slice(0,4).map(p=><ProjectRow key={p.id} p={p}/>):<p className="text-sm text-slate2">No projects yet. Create one to see its clarity map.</p>}</motion.section>
 <motion.section variants={pop} className="card p-5"><h2 className="mb-3 text-lg font-bold">Activity</h2><ol className="space-y-4 border-l border-gold/60 pl-4">{s.activity.slice(0,6).map((a,i)=><motion.li key={i} initial={{opacity:0,x:-12}} animate={{opacity:1,x:0}} transition={{delay:.5+i*.08}} whileHover={{x:4}} className="relative text-sm"><motion.i animate={{scale:[1,1.5,1]}} transition={{duration:2,repeat:Infinity,delay:i*.3}} className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-gold"/>{a.x}<div className="text-xs text-slate2">{a.t}</div></motion.li>)}</ol></motion.section></motion.div></div>}
function ProjectRow({p}){const {up}=useApp();const nav=useNavigate();const st=stats(p)
 return <motion.button whileHover={{x:6,backgroundColor:'rgba(240,213,175,.08)'}} whileTap={{scale:.98}} onClick={()=>{up({active:p.id});nav('/app/map')}} className="group block w-full rounded-sm border-b border-line/60 px-2 py-3 text-left last:border-0"><div className="flex items-center justify-between gap-3"><div><div className="font-semibold">{p.name}</div><div className="text-xs text-slate2">{p.type} · {p.date}</div></div><div className="flex items-center gap-3 text-xs"><span className="text-slate2">{st.open} open</span><span className={cx('rounded-full px-2 py-0.5',st.open?'bg-[#F7EEDB] text-warn':'bg-[#E7F0EA] text-ok')}>{st.status}</span><ArrowRight size={14} className="-ml-1 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100"/></div></div><Bar pct={st.progress} delay={.4} className="mt-2 h-1"/></motion.button>}
import {Loading} from './results'
export function NewProject(){const {add,say,s}=useApp();const job=useRef(null);const nav=useNavigate()
 const rm=useReducedMotion();const tw=useRef(null);const [typing,setTyping]=useState(false);useEffect(()=>()=>clearInterval(tw.current),[]);const [step,setStep]=useState(0);const [f,setF]=useState({name:'',type:'',aud:'',users:'',goal:'',role:'',tech:'',deadline:'',undecided:false,ctx:''});const [text,setText]=useState('');const [err,setErr]=useState('')
 const set=k=>v=>setF({...f,[k]:v});const inp=k=>e=>set(k)(e.target.value)
 const sample=()=>{setErr('');clearInterval(tw.current);if(rm){setText(SAMPLE);return}let i=0;setText('');setTyping(true);tw.current=setInterval(()=>{i+=6;setText(SAMPLE.slice(0,i));if(i>=SAMPLE.length){clearInterval(tw.current);setTyping(false)}},16)}
 const filled=Object.entries(f).filter(([k,v])=>k!=='undecided'&&k!=='ctx'&&v).length
 const start=()=>{const {items,resolved,brief,id,date,...pr}=mkProject({name:f.name.trim()||'Untitled project',type:f.type||'Other',form:{...f,deadline:f.undecided?'Not decided':f.deadline},text,date:''});const {saved,...b}=brief;b.overview=`${pr.name}: a ${pr.type.toLowerCase()} project, based on the client's original request.`;if(!f.aud)b.audience='To be confirmed with the client.';if(!f.deadline||f.undecided)b.timeline='Not decided.'
  job.current=add({name:pr.name,type:pr.type,text,form:pr.form,brief:b});setStep(2)}
 if(step===2)return <Loading onDone={async()=>{try{const msg=await job.current;say(msg);nav('/app/map')}catch(e){say(e.message);setStep(1)}}}/>
 const STP=[['Context',FilePlus2],['Request',ClipboardPaste],['Analyse',Sparkles]]
 return <div className="np mx-auto max-w-3xl"><h1 className="text-3xl font-bold">New project</h1>
 <ol className="mb-5 mt-4 flex items-center" aria-label="Progress">{STP.map(([l,I],i)=><li key={l} className={'flex items-center '+(i<2?'flex-1':'')} aria-current={step===i?'step':undefined}><motion.span animate={{scale:step===i?1.12:1,backgroundColor:i<=step?'#D6B36A':'rgba(240,213,175,.12)',color:i<=step?'#152840':'#F0D5AF'}} className="grid h-9 w-9 shrink-0 place-items-center rounded-full font-head text-sm font-bold">{i<step?<Check size={16}/>:<I size={16}/>}</motion.span><span className={'ml-2 text-sm '+(i<=step?'font-semibold':'text-slate2')}>{l}</span>{i<2&&<span className="mx-3 h-0.5 flex-1 overflow-hidden rounded-full bg-white/10"><motion.span className="block h-full bg-gold" initial={false} animate={{width:i<step?'100%':'0%'}} transition={{duration:.5}}/></span>}</li>)}</ol><p className="mb-6 mt-1 text-slate2">{step?'Paste the client request exactly as you received it.':'A little context helps. Every field is optional, so skip what you do not know.'}</p>
 <AnimatePresence mode="wait" initial={false}>{!step?<motion.div key="s0" initial={rm?false:{opacity:0,x:-40}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-40}} transition={{duration:.25}} className="card space-y-5 p-6"><div className="-mb-2"><div className="mb-1 flex justify-between text-xs text-slate2"><span>Profile completeness</span><span>{filled}/7</span></div><Bar pct={Math.round(filled/7*100)} className="h-1"/></div><div><label className="mb-1 block text-sm font-medium" htmlFor="pn">Project name (optional)</label><input id="pn" className="field" value={f.name} onChange={inp('name')} placeholder="e.g. Threadhouse Online Store"/></div>
 <Chips label="Project type" v={f.type} set={set('type')} opts={OPTS.type}/><Chips label="Target audience" v={f.aud} set={set('aud')} opts={OPTS.aud}/><Chips label="Intended users" v={f.users} set={set('users')} opts={OPTS.users}/><Chips label="Main goal" v={f.goal} set={set('goal')} opts={OPTS.goal}/><Chips label="Your role" v={f.role} set={set('role')} opts={OPTS.role}/>
 <div className="grid gap-4 sm:grid-cols-2"><div><label className="mb-1 block text-sm font-medium" htmlFor="te">Preferred technology (optional)</label><input id="te" className="field" value={f.tech} onChange={inp('tech')}/></div><div><label className="mb-1 block text-sm font-medium" htmlFor="dl">Expected deadline (optional)</label><input id="dl" type="date" disabled={f.undecided} className="field disabled:opacity-50" value={f.deadline} onChange={inp('deadline')}/><label className="mt-1 flex items-center gap-2 text-xs"><input type="checkbox" checked={f.undecided} onChange={e=>setF({...f,undecided:e.target.checked})}/>Not decided</label></div></div>
 <div><label className="mb-1 block text-sm font-medium" htmlFor="cx">Additional context (optional)</label><textarea id="cx" rows="3" className="field" value={f.ctx} onChange={inp('ctx')}/></div>
 <div className="flex justify-end"><motion.button whileHover={{scale:1.04}} whileTap={{scale:.95}} className="btn group" onClick={()=>setStep(1)}>Continue <ArrowRight size={16} className="transition-transform group-hover:translate-x-1"/></motion.button></div></motion.div>
 :<motion.div key="s1" initial={rm?false:{opacity:0,x:40}} animate={{opacity:1,x:0}} exit={{opacity:0,x:40}} transition={{duration:.25}} className="card space-y-3 p-6"><div className="flex flex-wrap gap-2"><button className="btn btn-o" onClick={async()=>{try{setText(await navigator.clipboard.readText());setErr('')}catch{say('Clipboard access blocked. Paste with Ctrl+V instead.')}}}><ClipboardPaste size={15}/>Paste</button><button className="btn btn-o" onClick={()=>setText('')}><Eraser size={15}/>Clear</button><motion.button whileHover={{scale:1.05,rotate:-1}} whileTap={{scale:.92}} className="btn btn-o border-dashed !border-gold" onClick={sample}><motion.span animate={typing?{rotate:360}:{rotate:0}} transition={{repeat:typing?Infinity:0,duration:.8,ease:'linear'}}><FileInput size={15}/></motion.span>{typing?'Typing…':'Load Sample'}</motion.button></div>
 <textarea aria-label="Client request" rows="10" className="field font-mono !text-[.85rem] leading-relaxed" value={text} onChange={e=>{setText(e.target.value);setErr('')}} placeholder="Paste the client's message here…"/>
 <div className="flex justify-between text-xs"><span className="text-bad">{err}</span><span className="text-slate2">{text.length} characters</span></div>
 <div className="-mt-1 overflow-hidden rounded-full bg-white/10"><motion.div className="h-1" animate={{width:Math.min(100,text.length/20*100)+'%',backgroundColor:text.trim().length>=20?'#3F7D5B':'#D6B36A'}}/></div>
 <p className="border-l-2 border-gold bg-soft/25 p-3 text-xs text-slate2">Your original request is the source of truth. Findings quote it directly, and anything it does not mention is marked Missing, never invented. Your text is saved to your account and sent to Google Gemini for analysis.</p>
 <div className="flex flex-wrap justify-between gap-3"><button className="btn btn-o" onClick={()=>setStep(0)}>Back</button><motion.button whileHover={{scale:1.05}} whileTap={{scale:.95}} className="gold-btn inline-flex items-center gap-2 px-6 py-3" onClick={()=>text.trim().length<20?setErr('Paste a client request of at least a sentence before generating.'):start()}><motion.span animate={{rotate:[0,15,-15,0]}} transition={{repeat:Infinity,duration:2.5}}><Sparkles size={16}/></motion.span>Generate Project Clarity</motion.button></div></motion.div>}</AnimatePresence></div>}
export function Projects(){const {s,up,del,say}=useApp();const nav=useNavigate();const [q,setQ]=useState('');const [fl,setFl]=useState('all');const [so,setSo]=useState('new');const [d,setD]=useState(null)
 let L=s.projects.filter(p=>p.name.toLowerCase().includes(q.toLowerCase())||p.type.toLowerCase().includes(q.toLowerCase())).filter(p=>fl==='all'||(fl==='clear')===(stats(p).open===0))
 L=[...L].sort((a,b)=>so==='name'?a.name.localeCompare(b.name):so==='open'?stats(b).open-stats(a).open:so==='old'?a.date.localeCompare(b.date):b.date.localeCompare(a.date))
 return <div><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><h1 className="text-3xl font-bold">My projects</h1><Link to="/app/new" className="btn"><Plus size={16}/>New project</Link></div>
 <div className="mb-5 flex flex-wrap gap-3"><div className="group relative min-w-[200px] flex-1"><Search size={16} className="absolute left-3 top-3 text-slate2 transition-colors group-focus-within:text-gold"/><input aria-label="Search projects" className="field !pl-9" placeholder="Search by name or type" value={q} onChange={e=>setQ(e.target.value)}/></div>
 <select aria-label="Filter" className="field !w-auto" value={fl} onChange={e=>setFl(e.target.value)}><option value="all">All statuses</option><option value="open">Needs clarification</option><option value="clear">Clear</option></select>
 <select aria-label="Sort" className="field !w-auto" value={so} onChange={e=>setSo(e.target.value)}><option value="new">Newest</option><option value="old">Oldest</option><option value="name">Name</option><option value="open">Most open questions</option></select></div>
 <p className="mb-3 text-xs text-slate2" aria-live="polite">Showing <Count to={L.length}/> of {s.projects.length} projects</p>
 {!L.length?<motion.div initial={{opacity:0,scale:.95}} animate={{opacity:1,scale:1}} className="card p-10 text-center text-slate2">No projects match. Clear the search or create a new project.</motion.div>:<motion.div layout className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><AnimatePresence mode="popLayout">{L.map(p=>{const t=stats(p);return <motion.div layout key={p.id} initial={{opacity:0,y:20,scale:.96}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,scale:.9}} whileHover={{y:-6,rotate:-.5}} whileTap={{scale:.98}} transition={{type:'spring',stiffness:240,damping:22}} className="card flex flex-col p-5 hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,.6),0_0_0_1px_#D6B36A]"><div className="flex justify-between gap-2"><h3 className="font-bold">{p.name}</h3><span className={cx('h-fit shrink-0 px-2 py-0.5 text-xs',t.open?'bg-[#F7EEDB] text-warn':'bg-[#E7F0EA] text-ok')}>{t.status}</span></div>
 <p className="text-xs text-slate2">{p.type} · {p.date}</p><p className="mt-3 text-sm"><b className="text-ok">{t.confirmed}</b> confirmed · <b className="text-warn">{t.unclear}</b> unclear · <b className="text-bad">{t.missing}</b> missing</p><p className="mt-1 text-sm text-slate2">{t.open} pending questions</p>
 <div className="mt-3"><Bar pct={t.progress} delay={.2}/></div><p className="mt-1 text-xs text-slate2">{t.progress}% clarified</p>
 <div className="mt-4 flex gap-2"><button className="btn flex-1" onClick={()=>{up({active:p.id});nav('/app/map')}}>Open</button><button className="btn btn-o" aria-label={'Delete '+p.name} onClick={()=>setD(p)}><Trash2 size={15}/></button></div></motion.div>})}</AnimatePresence></motion.div>}
 <Confirm open={!!d} title="Delete this project?" body={d?`"${d.name}" and its brief will be permanently deleted.`:''} onNo={()=>setD(null)} onYes={()=>{del(d.id);setD(null);say('Project deleted')}}/></div>}
export function Account(){
  const {s,up,say}=useApp()
  const nav=useNavigate()
  const user=s.user||{name:'Alex Demo',email:'alex@example.com',role:'Freelancer'}
  const [e,setE]=useState(false)
  const [u,setU]=useState(()=>({...user}))

  useEffect(()=>{
    setU({...user})
  },[s.user])

  const ini=(user.name||'Alex Demo').split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase()
  const open=(s.projects||[]).reduce((a,p)=>a+stats(p).open,0)

  return (
    <div className="account-page space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My account</h1>
        <p className="mt-1 text-sm text-slate2">Your profile and project statistics.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <motion.section
          initial={false}
          animate={{opacity:1,y:0}}
          className="card p-6"
        >
          <div className="mb-5 flex items-center gap-4">
            <motion.span
              whileHover={{rotate:[0,-8,8,0],scale:1.08}}
              transition={{duration:.5}}
              className="flex h-16 w-16 cursor-default items-center justify-center rounded-full border border-gold bg-navy font-head text-xl font-bold text-beige"
            >
              {ini}
            </motion.span>
            <div>
              <div className="text-lg font-bold">{user.name||'Alex Demo'}</div>
              <div className="text-sm text-slate2">{user.role||'Freelancer'}</div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['name','Name'],
              ['email','Email'],
              ['role','Role']
            ].map(([k,l])=>(
              <div key={k}>
                <label className="text-xs text-slate2" htmlFor={'a'+k}>{l}</label>
                <input
                  id={'a'+k}
                  disabled={!e}
                  className="field transition-opacity disabled:opacity-70"
                  value={u[k]||''}
                  onChange={ev=>setU({...u,[k]:ev.target.value})}
                />
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {e ? (
              <>
                <button
                  className="btn"
                  onClick={()=>{
                    if(!u.name?.trim()||!/^\S+@\S+\.\S+$/.test(u.email||'')){
                      return say('Enter a name and a valid email.')
                    }
                    api('/users/me',{method:'PATCH',body:{name:u.name,email:u.email,role:u.role||''}}).then(r=>{up({user:r.user});setE(false);say('Profile saved')}).catch(x=>say(x.message))
                  }}
                >Save changes</button>
                <button className="btn btn-o" onClick={()=>{
                  setU({...user})
                  setE(false)
                }}>Cancel</button>
              </>
            ) : (
              <button className="btn" onClick={()=>setE(true)}>Edit profile</button>
            )}
            <button className="btn btn-o ml-auto" onClick={()=>{
              signOut()
            }}>
              <LogOut size={15}/>Sign out
            </button>
          </div>
        </motion.section>

        <motion.section
          initial={false}
          animate={{opacity:1,y:0}}
          className="card p-6"
        >
          <h2 className="mb-3 font-bold">Statistics</h2>
          <dl className="grid grid-cols-3 gap-3 text-center">
            {[
              ['Projects',(s.projects||[]).length],
              ['Briefs',(s.projects||[]).filter(p=>p.brief?.saved).length],
              ['Open questions',open]
            ].map(([l,n])=>(
              <motion.div
                key={l}
                whileHover={{y:-4,borderColor:'#D6B36A'}}
                className="border border-line p-3"
              >
                <dd className="font-head text-2xl font-bold">{n}</dd>
                <dt className="text-xs text-slate2">{l}</dt>
              </motion.div>
            ))}
          </dl>

          <h2 className="mb-2 mt-5 font-bold">Recent activity</h2>
          <ul className="space-y-1 text-sm text-slate2">
            {(s.activity||[]).slice(0,4).map((a,i)=>(
              <li key={i}>{a.t}: {a.x}</li>
            ))}
          </ul>
        </motion.section>
      </div>

      <Notif/>
    </div>
  )
}
function Notif(){const {s,up}=useApp();return <section className="card p-6"><h2 className="mb-3 font-bold">Notification preferences</h2><div className="grid gap-3 sm:grid-cols-3">{[['email','Email on new analysis'],['digest','Weekly digest'],['reminders','Reminders for open questions']].map(([k,l])=><motion.label whileTap={{scale:.97}} whileHover={{x:2}} key={k} className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="peer sr-only" checked={s.notif[k]} onChange={e=>up({notif:{...s.notif,[k]:e.target.checked}})}/><span aria-hidden className="relative h-5 w-9 shrink-0 rounded-full bg-white/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition-transform after:content-[''] peer-checked:bg-gold peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-gold/70"/>{l}</motion.label>)}</div></section>}
export function Settings(){const {removeAll,say}=useApp();const [c,setC]=useState(false);const [pw,setPw]=useState({currentPassword:'',newPassword:''})
 const change=async()=>{try{const r=await api('/auth/change-password',{method:'PATCH',body:pw});setToken(r.token);setPw({currentPassword:'',newPassword:''});say('Password changed')}catch(e){say(e.message)}}
 return <motion.div variants={stag(.1)} initial="hidden" animate="show" className="max-w-2xl space-y-6"><h1 className="text-3xl font-bold">Settings</h1><motion.div variants={pop}><Notif/></motion.div><motion.section variants={pop} className="card space-y-3 p-6"><h2 className="font-bold">Change password</h2>{[['currentPassword','Current password'],['newPassword','New password']].map(([k,l])=><input key={k} type="password" aria-label={l} placeholder={l} className="field" value={pw[k]} onChange={e=>setPw({...pw,[k]:e.target.value})}/>)}<button className="btn" onClick={change}>Change password</button></motion.section><motion.section variants={pop} className="card space-y-3 p-6"><h2 className="font-bold">Your data</h2><button className="btn btn-o hover:!border-bad" onClick={()=>setC(true)}>Delete all projects</button></motion.section>
 <Confirm open={c} title="Delete all projects?" body="This cannot be undone." onNo={()=>setC(false)} onYes={()=>{removeAll();setC(false)}}/></motion.div>}
