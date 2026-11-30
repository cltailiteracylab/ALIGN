import {useState} from 'react'
import {Link,NavLink,useNavigate} from 'react-router-dom'
import * as Icons from 'lucide-react'
import {MODULES} from './data'
import {useApp} from './store'
import './ui.css'
export const Icon=({name,...p})=>{const C=Icons[name]||Icons.Circle;return <C aria-hidden="true" {...p}/>}
export const modName=(id)=>MODULES.find(m=>m.id===id)?.name||id
export const Logo=({light=false})=><span className={`font-head text-xl font-extrabold tracking-wide ${light?'text-white':'text-navy'}`}>ALIGN</span>
export function Nav(){
 const {user}=useApp();const [open,setOpen]=useState(false)
 const L=[['/','Home'],['/repository','Repository'],['/ai-agent','AI Agent'],['/community','Community of Practice'],['/about','About Us'],...(user?.role==='educator'?[['/contribute','Contribute'],['/my-contributions','My Contributions']]:[])]
 const cls=({isActive})=>`rounded-md px-3 py-2 text-sm font-semibold ${isActive?'bg-soft text-blue':'text-ink hover:bg-soft'}`
 return <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
  <a href="#main" className="sr-only focus:not-sr-only">Skip to content</a>
  <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
   <Link to="/" aria-label="ALIGN home"><Logo/></Link>
   <nav aria-label="Main" className="hidden items-center gap-1 md:flex">{L.map(([t,l])=><NavLink key={t} to={t} end={t==='/'} className={cls}>{l}</NavLink>)}</nav>
   <div className="hidden items-center gap-2 md:flex">{user?<span className="user-pill"><span className="user-dot"/>{user.name.split(' ')[0]}</span>:<Link to="/login" className="btn-s">Sign In</Link>}</div>
   <button className="btn-s md:hidden" aria-expanded={open} aria-controls="mnav" aria-label="Toggle menu" onClick={()=>setOpen(!open)}>{open?<Icons.X size={18}/>:<Icons.Menu size={18}/>}</button></div>
  {open&&<nav id="mnav" aria-label="Mobile" className="flex flex-col gap-1 border-t border-line p-3 md:hidden" onClick={()=>setOpen(false)}>
   {L.map(([t,l])=><NavLink key={t} to={t} end={t==='/'} className={cls}>{l}</NavLink>)}
   {user?<span className="user-pill mx-2"><span className="user-dot"/>{user.name.split(' ')[0]}</span>:<NavLink to="/login" className={cls}>Sign In</NavLink>}</nav>}
 </header>}
export const Footer=()=><footer className="mt-16 bg-midnight text-white"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 md:flex-row md:justify-between">
 <div><span className="font-head text-xl font-extrabold tracking-wide text-white">ALIGN</span><p className="mt-2 max-w-sm text-sm text-white/70">AI literacy, together. A place to understand, explore, and responsibly bring AI into learning and teaching.</p></div>
 <div className="flex flex-wrap gap-6 text-sm"><Link to="/">Home</Link><Link to="/repository">Repository</Link><Link to="/community">Community of Practice</Link><Link to="/about">About Us</Link><Link to="/ai-agent">AI Agent</Link></div></div>
</footer>
export const Stars=({v,n})=><span className="inline-flex items-center gap-1 text-sm font-semibold" aria-label={`Rated ${v} out of 5${n!==undefined?`, ${n} reviews`:''}`}><Icons.Star size={15} className="fill-gold text-gold"/>{v.toFixed(1)}{n!==undefined&&<span className="font-normal text-mute">({n})</span>}</span>
export const Layout=({children})=><><Nav/><main id="main">{children}</main><Footer/></>
export const Heading=({t,s,children})=><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-bold">{t}</h2>{s&&<p className="mt-1 text-mute">{s}</p>}</div>{children}</div>
export function ResourceCard({r}){
 const {bookmarks,toggleBookmark}=useApp();const on=bookmarks.includes(r.id);const navigate=useNavigate()
 return <article className="resource-card group" role="link" tabIndex={0} aria-label={`View ${r.title}`} onClick={()=>navigate(`/resources/${r.id}`)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();navigate(`/resources/${r.id}`)}}}>
  <div className="flex items-start justify-between gap-2"><div className="flex flex-wrap gap-1.5"><span className="chip">{modName(r.module)}</span></div>
   <button onClick={e=>{e.stopPropagation();toggleBookmark(r.id)}} aria-pressed={on} aria-label={on?`Remove bookmark: ${r.title}`:`Bookmark: ${r.title}`} className="rounded-md p-1 text-mute hover:bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal"><Icons.Bookmark size={18} className={on?'fill-teal text-teal':''}/></button></div>
  <h3 className="text-[17px] font-extrabold leading-snug transition group-hover:text-clay">{r.title}</h3>
  <p className="resource-description">{r.description}</p>
  <div className="flex min-h-6 flex-wrap gap-1.5">{r.competencies.slice(0,2).map(c=><span key={c} className="topic-chip">{c}</span>)}</div>
  <p className="mt-auto text-xs font-semibold text-navy">{r.author}</p>
  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-mute"><span><Icons.Clock3 size={12}/>{r.duration}</span><span><Icons.FileText size={12}/>{r.format}</span></div>
  <div className="flex items-center justify-between border-t border-line pt-2"><Stars v={r.rating} n={r.reviews}/><span className="text-[10px] text-mute">{r.used.toLocaleString()} uses</span></div>
  <span className="resource-card-link">View resource <Icons.ArrowRight size={13}/></span>
 </article>}
export const Field=({label,error,children,id})=><div><label htmlFor={id} className="lbl">{label}</label>{children}{error&&<p className="err" role="alert">{error}</p>}</div>
