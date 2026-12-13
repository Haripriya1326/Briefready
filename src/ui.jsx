import {motion,useReducedMotion,useScroll,useTransform} from 'framer-motion'
import {FileText,ListChecks,Network,LayoutPanelTop} from 'lucide-react'
export const cx=(...a)=>a.filter(Boolean).join(' ')
export const STATUS={confirmed:{label:'Confirmed',c:'#3F7D5B',bg:'#E7F0EA'},unclear:{label:'Unclear',c:'#B9832F',bg:'#F7EEDB'},missing:{label:'Missing',c:'#A24B4B',bg:'#F4E4E4'}}
export const Pill=({s})=>{const t=STATUS[s];return <span style={{color:t.c,background:t.bg,borderColor:t.c+'55'}} className="inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs font-medium"><i style={{background:t.c}} className="h-1.5 w-1.5 rounded-full"/>{t.label}</span>}
export const IconBox=({icon:I,size=18,className=''})=><span className={cx('inline-flex h-10 w-10 shrink-0 items-center justify-center border border-gold/70 bg-navy text-beige shadow-[inset_0_0_0_2px_#152840,inset_0_0_0_3px_rgba(197,205,213,.45)]',className)}><I size={size} strokeWidth={1.6}/></span>
export const Logo=({light})=><span className="flex items-center gap-2.5"><svg width="30" height="30" viewBox="0 0 32 32" aria-hidden><rect x=".75" y=".75" width="30.5" height="30.5" fill="#F0D5AF" stroke="#D6B36A" strokeWidth="1.5"/><path d="M10 23V9h6.2a3.6 3.6 0 010 7.2H10m6.2 0a3.6 3.6 0 010 6.8H10" fill="none" stroke="#152840" strokeWidth="2"/><circle cx="24" cy="9" r="2" fill="#B8923F"/></svg><span className={cx('font-head text-lg font-bold',light?'text-beige':'text-navy')}>BriefReady</span></span>
export function Bg() {
  const r = useReducedMotion()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 1500], [0, -45])

  const icons = [
    [FileText, '5%', '14%', 90, 13],
    [ListChecks, '88%', '22%', 74, 16],
    [Network, '8%', '60%', 100, 12],
    [LayoutPanelTop, '82%', '68%', 84, 15],
    [FileText, '50%', '90%', 64, 18]
  ]

  return (
    <motion.div
      style={r ? undefined : { y }}
      aria-hidden="true"
      className="briefready-global-bg pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Soft ambient gold light */}
      <div className="br-orb br-orb-one" />
      <div className="br-orb br-orb-two" />
      <div className="br-orb br-orb-three" />

      {/* Large orbit rings */}
      <motion.div
        className="br-ring br-ring-one"
        animate={r ? undefined : { rotate: 360 }}
        transition={{ duration: 75, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="br-ring br-ring-two"
        animate={r ? undefined : { rotate: -360 }}
        transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="br-ring br-ring-three"
        animate={r ? undefined : { rotate: 360 }}
        transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
      />

      {/* Floating outline shapes */}
      <motion.span
        className="br-diamond br-diamond-one"
        animate={r ? undefined : { y: [0, -22, 0], rotate: [45, 90, 45] }}
        transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.span
        className="br-diamond br-diamond-two"
        animate={r ? undefined : { y: [0, 18, 0], rotate: [0, 45, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Floating document / workflow icons */}
      {icons.map(([I, left, top, size, duration], i) => (
        <motion.div
          key={`br-icon-${i}`}
          className="br-floating-icon absolute"
          style={{ left, top }}
          animate={r ? undefined : {
            y: [0, -30, 0],
            x: [0, 13, 0],
            rotate: [0, i % 2 ? -9 : 9, 0],
            scale: [1, 1.12, 1]
          }}
          transition={{
            duration,
            repeat: Infinity,
            delay: i * 0.7,
            ease: 'easeInOut'
          }}
        >
          <I size={size} strokeWidth={1} />
        </motion.div>
      ))}

      {/* Visible floating particles */}
      {Array.from({ length: 34 }).map((_, i) => (
        <motion.span
          key={`br-particle-${i}`}
          className={`br-particle ${i % 4 === 0 ? 'br-particle-large' : ''}`}
          style={{
            left: `${(i * 37 + 7) % 98}%`,
            top: `${(i * 53 + 11) % 96}%`
          }}
          animate={r ? undefined : {
            y: [0, -24 - (i % 4) * 7, 0],
            x: [0, (i % 2 ? 12 : -12), 0],
            opacity: [0.28, 0.95, 0.28],
            scale: [0.75, 1.35, 0.75]
          }}
          transition={{
            duration: 4.5 + (i % 6),
            repeat: Infinity,
            delay: (i % 12) * 0.35,
            ease: 'easeInOut'
          }}
        />
      ))}

      {/* Subtle light beams */}
      <div className="br-light-beam br-light-beam-one" />
      <div className="br-light-beam br-light-beam-two" />
    </motion.div>
  )
}
export function Confirm({open,title,body,yes='Delete',onYes,onNo}){if(!open)return null
 return <motion.div role="dialog" aria-modal="true" initial={{opacity:0}} animate={{opacity:1}} className="fixed inset-0 z-[90] flex items-center justify-center bg-navy/50 p-4"><motion.div initial={{opacity:0,scale:.9,y:12}} animate={{opacity:1,scale:1,y:0}} transition={{type:'spring',stiffness:300,damping:22}} className="metal w-full max-w-sm p-6"><h3 className="text-lg font-bold">{title}</h3><p className="mt-2 text-sm text-slate2">{body}</p><div className="mt-5 flex justify-end gap-2"><button className="btn btn-o" onClick={onNo}>Cancel</button><button className="btn" style={{background:'#A24B4B',borderColor:'#A24B4B',color:'#fff'}} onClick={onYes}>{yes}</button></div></motion.div></motion.div>}
