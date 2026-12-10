import {useState} from 'react'
import {Link,NavLink,useNavigate,useLocation} from 'react-router-dom'
import * as Icons from 'lucide-react'
import {MODULES} from './data'
import {useApp} from './store'
import './ui.css'
export const Icon=({name,...p})=>{const C=Icons[name]||Icons.Circle;return <C aria-hidden="true" {...p}/>}
export const modName=(id)=>MODULES.find(m=>m.id===id)?.name||id
export const Logo=({light=false})=><span className={`font-head text-xl font-extrabold tracking-wide ${light?'text-white':'text-navy'}`}>ALIGN</span>
export function Nav(){
 const {user,logout}=useApp();const [open,setOpen]=useState(false)
 const L=user?.role==='educator'?[['/repository','Materials Repository'],['/contribute','Contribute Material'],['/my-contributions','My Contributions'],['/about','About Us']]:[['/','Home'],['/repository','Repository'],['/ai-agent','AI Agent'],['/community','Community of Practice'],['/about','About Us']]
 const cls=({isActive})=>`rounded-md px-3 py-2 text-sm font-semibold ${isActive?'bg-soft text-blue':'text-ink hover:bg-soft'}`
 return <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
  <a href="#main" className="sr-only focus:not-sr-only">Skip to content</a>
  <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
   <Link to="/" aria-label="ALIGN home" className="nav-brand-lockup"><img className="nav-brand-image" src="/align-educator-logo.jpe" alt=""/><Logo/></Link>
   <nav aria-label="Main" className="hidden items-center gap-1 md:flex">{L.map(([t,l])=><NavLink key={t} to={t} end={t==='/'} className={cls}>{l}</NavLink>)}</nav>
   <div className="hidden items-center gap-2 md:flex">{user?<><span className="user-pill"><span className="user-dot"/>{user.name.split(' ')[0]}</span><button className="btn-s" onClick={logout}>Sign out</button></>:<Link to="/login" state={{requiredRole:"educator"}} className="btn-s">Sign In</Link>}</div>
   <button className="btn-s md:hidden" aria-expanded={open} aria-controls="mnav" aria-label="Toggle menu" onClick={()=>setOpen(!open)}>{open?<Icons.X size={18}/>:<Icons.Menu size={18}/>}</button></div>
  {open&&<nav id="mnav" aria-label="Mobile" className="flex flex-col gap-1 border-t border-line p-3 md:hidden" onClick={()=>setOpen(false)}>
   {L.map(([t,l])=><NavLink key={t} to={t} end={t==='/'} className={cls}>{l}</NavLink>)}
   {user?<><span className="user-pill mx-2"><span className="user-dot"/>{user.name.split(' ')[0]}</span><button className="btn-s mx-2" onClick={logout}>Sign out</button></>:<NavLink to="/login" state={{requiredRole:"educator"}} className={cls}>Sign In</NavLink>}</nav>}
 </header>}
export function Footer(){
 const {user}=useApp()
 const links=user?.role==='educator'?[['/repository','Materials Repository'],['/contribute','Contribute Material'],['/my-contributions','My Contributions'],['/about','About Us']]:[['/','Home'],['/repository','Repository'],['/community','Community of Practice'],['/about','About Us'],['/ai-agent','AI Agent']]
 return <footer className="mt-16 bg-midnight text-white"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 md:flex-row md:justify-between">
  <div><span className="font-head text-xl font-extrabold tracking-wide text-white">ALIGN</span><p className="mt-2 max-w-sm text-sm text-white/70">AI literacy, together. A place to understand, explore, and responsibly bring AI into learning and teaching.</p></div>
  <div className="flex flex-wrap gap-6 text-sm">{links.map(([to,label])=><Link key={to} to={to}>{label}</Link>)}</div></div>
 </footer>
}
export const Stars=({v,n})=><span className="inline-flex items-center gap-1 text-sm font-semibold" aria-label={`Rated ${v} out of 5${n!==undefined?`, ${n} reviews`:''}`}><Icons.Star size={15} className="fill-gold text-gold"/>{v.toFixed(1)}{n!==undefined&&<span className="font-normal text-mute">({n})</span>}</span>
export const Layout=({children})=><><Nav/><main id="main">{children}</main><Footer/></>
export const Heading=({t,s,children})=><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-bold">{t}</h2>{s&&<p className="mt-1 text-mute">{s}</p>}</div>{children}</div>
export function ResourceCard({r}){
 const {user,bookmarks,toggleBookmark}=useApp()
 const on=bookmarks.includes(r.id)
 const navigate=useNavigate()
 const location=useLocation()
 const competencies=Array.isArray(r.competencies)?r.competencies:[]
 const duration=r.duration || 'Duration not specified'
 const format=r.format || r.type || 'Material'
 const rating=Number(r.rating)||0
 const reviews=Number(r.reviews)||0
 const topic=r.topic || modName(r.module) || 'AI literacy'
 const level=r.difficulty || r.level
 const used=Number(r.used ?? r.uses)||0
 const openDetails=()=>navigate(`/resources/${r.id}`)
 return <article className="resource-card group" role="link" tabIndex={0} aria-label={`View ${r.title}`} onClick={openDetails} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetails()}}}>
  <div className="resource-card-topline">
   <div className="flex flex-wrap gap-1.5"><span className="chip">{topic}</span>{level&&<span className="resource-level-chip">{level}</span>}</div>
   <button type="button" onClick={e=>{e.stopPropagation();if(!user){navigate('/login',{state:{from:location.pathname}});return}toggleBookmark(r.id)}} aria-pressed={on} aria-label={on?`Remove bookmark: ${r.title}`:`Bookmark: ${r.title}`} className="resource-bookmark">
    <Icons.Bookmark size={17} className={on?'fill-teal text-teal':''}/>
   </button>
  </div>
  <h3>{r.title}</h3>
  <p className="resource-description">{r.description}</p>
  <div className="resource-card-competencies">{competencies.slice(0,3).map(c=><span key={c}>{c}</span>)}</div>
  <p className="resource-card-author">By {r.author || 'ALIGN contributor'}</p>
  <div className="resource-card-meta"><span><Icons.Clock3 size={13}/>{duration}</span><span><Icons.FileText size={13}/>{format}</span></div>
  <div className="resource-card-footer"><Stars v={rating} n={reviews}/><span>{used.toLocaleString()} uses</span></div>
  <button type="button" className="resource-card-details" onClick={e=>{e.stopPropagation();openDetails()}}>View resource details <Icons.ArrowRight size={14}/></button>
 </article>}

export const Field=({label,error,children,id})=><div><label htmlFor={id} className="lbl">{label}</label>{children}{error&&<p className="err" role="alert">{error}</p>}</div>
