import {useState} from 'react'
import {useParams,Link} from 'react-router-dom'
import {RESOURCES,RESEARCH} from '../data'
import {Icon,Stars,modName,ResourceCard} from '../ui'
import {useApp} from '../store'
import './Details.css'

const SAMPLE=[
 {user:'Prof. Aisha Patel',rating:5,text:'The generation-versus-search activity made the concept click. Easy to adapt for my first-year seminar.',date:'25 Oct 2026',sample:true},
 {user:'Dr. Leo Martin',rating:4,text:'Clear learning objectives and helpful instructor notes. I paired it with a short verification exercise.',date:'23 Oct 2026',sample:true}
]

export default function Details(){
 const {id}=useParams()
 const r=RESOURCES.find(x=>x.id===id)
 const {user,bookmarks,toggleBookmark,reviews,addReview,say}=useApp()
 const [rt,setRt]=useState(0)
 const [tx,setTx]=useState('')
 const [er,setEr]=useState('')
 if(!r)return <div className="details-shell"><aside className="details-sidebar"><Link to="/" className="details-brand">ALIGN</Link><Link to="/repository">Materials Repository</Link></aside><main className="details-main"><h1>Resource not found</h1><Link to="/repository" className="details-back">Back to repository</Link></main></div>
 const all=[...(reviews[r.id]||[]),...SAMPLE]
 const related=RESOURCES.filter(x=>x.module===r.module&&x.id!==r.id).concat(RESOURCES.filter(x=>x.module!==r.module)).slice(0,2)
 const saved=bookmarks.includes(r.id)
 const download=()=>{
  const content=`${r.title}\nBy ${r.author}\n${modName(r.module)} · ${r.duration} · ${r.format}\n\n${r.description}\n\nLearning objectives:\n${r.objectives.map(x=>'- '+x).join('\n')}\n\nSample preview only. Replace with the original resource file.`
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/plain'}));a.download=`${r.id}-resource-preview.txt`;a.click();URL.revokeObjectURL(a.href);say('Sample resource preview downloaded')
 }
 const submit=(e)=>{e.preventDefault();if(!rt)return setEr('Choose a star rating.');if(tx.trim().length<5)return setEr('Write at least 5 characters.');addReview(r.id,{user:user?.name||'Guest',rating:rt,text:tx,date:new Date().toLocaleDateString()});setRt(0);setTx('');setEr('')}
 return <div className="details-shell">
  <aside className="details-sidebar">
   <Link to="/" className="details-brand">ALIGN</Link>
   <nav aria-label="Educator workspace">
    <Link to="/repository" className="details-side-link">Dashboard</Link>
    <Link to="/repository" className="details-side-link active">Materials Repository</Link>
    <Link to="/repository" className="details-side-link">Saved materials</Link>
    <Link to="/contribute" className="details-side-link">Contribute material</Link>
    <Link to="/my-contributions" className="details-side-link">My Contributions</Link>
   </nav>
   <div className="details-profile"><span className="details-avatar">{user?.name?.split(' ').map((x)=>x[0]).join('').slice(0,2)||'MC'}</span><div><b>{user?.name||'Dr. Maya Chen'}</b><small>Educator workspace</small></div></div>
   <Link to="/about" className="details-settings">Settings</Link>
  </aside>
  <main className="details-main">
   <div className="details-topline"><div><span>Educator workspace</span><span className="details-pill">AI LITERACY</span></div><div className="details-university"><Icon name="Bell" size={16}/> <span>University workspace</span></div></div>
   <div className="details-breadcrumb"><Link to="/repository"><Icon name="ArrowLeft" size={15}/> Materials Repository</Link><span>/ Resource details</span></div>
   <header className="details-heading">
    <div className="details-tags"><span>{modName(r.module)}</span><span>{r.competencies[0]||'AI literacy'}</span></div>
    <h1>{r.title}</h1><p>{r.description}</p>
    <div className="details-byline"><span>By {r.author} · ALIGN Resource Collection</span><span><Stars v={r.rating} n={r.reviews}/> · {r.used.toLocaleString()} uses · {r.downloads.toLocaleString()} downloads</span></div>
   </header>
   <div className="details-grid">
    <div className="details-left">
     <section className="details-panel details-preview-panel">
      <h2>Resource preview</h2>
      <div className="preview-frame">
       <div className="preview-frame-meta"><span>{r.type.toUpperCase()} · {r.format.toUpperCase()}</span><span>Preview</span></div>
       <article className="preview-paper">
        <span className="preview-lesson">RESOURCE OVERVIEW</span>
        <h3>{r.title}</h3>
        <span className="preview-module">{modName(r.module).toUpperCase()}</span>
        <p className="preview-duration">A {r.duration.toLowerCase()} learning resource for {r.audience.toLowerCase()}.</p>
        <b className="preview-objectives-title">Learning objectives</b>
        <ol>{r.objectives.map((o,i)=><li key={o}>{i+1}. {o}</li>)}</ol>
        <div className="preview-activity"><b>Try this in your learning context</b><p>Use the resource as a starting point. Ask learners to connect the key ideas to a real example, compare perspectives, and reflect on what they would verify.</p></div>
        <span className="preview-human">{r.origin}</span>
       </article>
      </div>
     </section>
     <section className="details-panel details-reviews">
      <h2>Educator reviews</h2><div className="details-rating"><strong>★ {r.rating.toFixed(1)} / 5</strong><span>{r.reviews} written reviews</span></div>
      {all.slice(0,3).map((v,i)=><article className="details-review" key={i}><div><b>{v.user}</b><time>{v.date}</time></div><span className="review-stars">{'★'.repeat(v.rating)}{'☆'.repeat(5-v.rating)}</span><p>{v.text}</p></article>)}
      <form className="details-review-form" onSubmit={submit}><b>Share your experience</b><div className="review-star-picker">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={`${n} stars`} onClick={()=>setRt(n)} className={n<=rt?'selected':''}>★</button>)}</div><textarea value={tx} onChange={e=>setTx(e.target.value)} placeholder="What worked well? What would you adapt?" rows={3}/>{er&&<p className="details-error">{er}</p>}<button className="details-outline-btn" type="submit">Submit review</button></form>
     </section>
    </div>
    <aside className="details-right">
     <section className="details-panel ready-panel"><h2>Ready to teach</h2><button className="details-primary-btn" onClick={download}>Download material <Icon name="ArrowRight" size={15}/></button><button className="details-outline-btn" aria-pressed={saved} onClick={()=>toggleBookmark(r.id)}>{saved?'Saved to Bookmarks':'Save to Bookmarks'}</button>
      <p className="details-file-meta">Free teaching material · Preview available</p>
      <dl className="details-facts">
       <div><dt>Related research</dt><dd>{RESEARCH[0]?.title||'Related research will be added'}</dd></div>
       <div><dt>Intended audience</dt><dd>{r.audience}</dd></div>
       <div><dt>Topic / category</dt><dd>{r.topic||modName(r.module)}</dd></div>
       <div><dt>Competencies developed</dt><dd>{r.competencies.join(' · ')}</dd></div>
       <div><dt>Last updated</dt><dd>{r.updated}</dd></div>
       <div><dt>Resource type / format</dt><dd>{r.type} · {r.format}</dd></div>
       <div><dt>Estimated completion</dt><dd>{r.duration}</dd></div>
       <div><dt>Created</dt><dd>{r.origin}</dd></div>
       <div><dt>Usage</dt><dd>{r.used.toLocaleString()} uses · {r.downloads.toLocaleString()} downloads</dd></div>
      </dl>
     </section>
     <aside className="details-tip"><b>Make it your own</b><p>Use the discussion prompts as a starting point, then adapt the examples to your subject area and learners.</p></aside>
    </aside>
   </div>
   <section className="details-related"><h2>Related teaching resources</h2><div className="details-related-grid">{related.map(x=><ResourceCard key={x.id} r={x}/>)}</div></section>
   <p className="details-sample-note">Ratings, reviews, usage figures and preview content are demonstration data until connected to the live repository.</p>
  </main>
 </div>
}
