import {useMemo, useState} from 'react'
import {useSearchParams,Link} from 'react-router-dom'
import {RESOURCES,MODULES} from '../data'
import {Icon,ResourceCard} from '../ui'
import './Repository.css'

export default function Repository(){
 const [params,setParams]=useSearchParams()
 const [query,setQuery]=useState(params.get('q')||'')
 const [module,setModule]=useState('all')
 const results=useMemo(()=>{
  const q=query.trim().toLowerCase()
  return RESOURCES.filter(r=>(module==='all'||r.module===module)&&(!q||[r.title,r.description,r.author,r.topic,r.format,r.module,...r.competencies].join(' ').toLowerCase().includes(q)))
 },[query,module])
 const submit=(e)=>{e.preventDefault();setParams(query.trim()?{q:query.trim()}: {})}
 return <div className="repository-page mx-auto max-w-7xl space-y-8 px-5 py-12">
  <header className="max-w-3xl"><p className="eyebrow">EXPLORE THE COLLECTION</p><h1 className="section-title">The Repository</h1><p className="mt-3 text-sm leading-7 text-mute">Find practical AI literacy materials by topic, module, format, or competency. Explore the collection and choose what fits your learning context.</p></header>
  <section className="repository-filter-panel">
   <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row"><label className="sr-only" htmlFor="repository-search">Search the repository</label><div className="preview-search flex-1"><Icon name="Search" size={16}/><input id="repository-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search titles, topics, formats, or competencies"/>{query&&<button type="button" onClick={()=>{setQuery('');setParams({})}} aria-label="Clear search"><Icon name="X" size={15}/></button>}</div><button className="btn-p" type="submit">Search repository <Icon name="ArrowRight" size={15}/></button></form>
   <div className="mt-4 flex flex-wrap gap-2"><button className={module==='all'?'chip bg-navy text-white':'chip'} onClick={()=>setModule('all')}>All modules</button>{MODULES.map(m=><button key={m.id} className={module===m.id?'chip bg-navy text-white':'chip'} onClick={()=>setModule(m.id)}>{m.name}</button>)}</div>
  </section>
  <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold"> {query||module!=='all'?'Search results':'All repository materials'}</h2><span className="text-sm text-mute">{results.length} {results.length===1?'item':'items'}</span></div>
  {results.length?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{results.map(r=><ResourceCard key={r.id} r={r}/>)}</div>:<div className="rounded-2xl border border-line bg-white px-6 py-14 text-center"><Icon name="SearchX" size={28} className="mx-auto text-mute"/><h3 className="mt-3 text-lg font-bold">No matching materials</h3><p className="mt-2 text-sm text-mute">Try a different search term or choose another module.</p><button className="btn-s mt-4" onClick={()=>{setQuery('');setModule('all');setParams({})}}>Clear filters</button></div>}
  <p className="text-sm text-mute"><Link to="/about" className="font-semibold text-blue hover:underline">About ALIGN</Link> · Explore how the repository supports thoughtful AI literacy practice.</p>
 </div>
}
