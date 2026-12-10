import {useState} from 'react'
import {Link} from 'react-router-dom'
import {useApp} from '../store'
import {modName} from '../ui'
import './MyContributions.css'
const TABS=['All','Draft','Pending Review','Approved','Changes Requested']
export default function MyContributions(){
 const {contributions,setStatus,say}=useApp();const [tab,setTab]=useState('All')
 const list=contributions.filter((c)=>tab==='All'||c.status===tab)
 return <div className="my-contributions-page"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">My Contributions</h1><Link to="/contribute" className="btn-g">New contribution</Link></div>
  <div role="tablist" aria-label="Status" className="mb-5 flex flex-wrap gap-2">{TABS.map(t=><button key={t} role="tab" aria-selected={tab===t} onClick={()=>setTab(t)} className={`btn ${tab===t?'bg-navy text-white':'bg-white border border-line'}`}>{t==='Draft'?'Drafts':t} ({contributions.filter((c)=>t==='All'||c.status===t).length})</button>)}</div>
  {list.length?<ul className="space-y-3">{list.map((c)=><li key={c.id} className="contribution-row flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">{c.title}</h2><p className="text-sm text-mute">{modName(c.data.module)||'No module'} · {c.data.completionTime||'Duration not set'} · {c.data.resourceType||c.data.format||'Format not set'} · {c.date}</p></div>
   <div className="flex flex-wrap items-center gap-2"><span className={`chip ${c.status==='Approved'?'bg-teal/15 text-teal':c.status==='Changes Requested'?'bg-gold/30 text-midnight':''}`}>{c.status}</span>
    {c.status==='Draft'&&<Link className="btn-s" to={`/contribute?edit=${c.id}`}>Edit draft</Link>}
    {c.status==='Changes Requested'&&<Link className="btn-p" to={`/contribute?edit=${c.id}`}>Revise</Link>}
    {c.status==='Pending Review'&&<>
      <button className="btn-s" title="Local demo action: marks this contribution approved" onClick={()=>{setStatus(c.id,'Approved');say('Demo review: contribution approved and added to the repository')}}>Approve (demo)</button>
      <button className="btn-s" title="Local demo action: requests changes" onClick={()=>{setStatus(c.id,'Changes Requested');say('Demo review: changes requested')}}>Request changes</button>
    </>}</div></li>)}</ul>
  :<div className="card text-center text-mute">Nothing here yet.</div>}</div>}
