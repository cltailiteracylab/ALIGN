import {useState,useEffect} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {MODULES,COMPETENCIES,DURATIONS,FORMATS,AUDIENCES} from '../data'
import {Field,Icon,modName} from '../ui'
import {useApp} from '../store'
import './Contribute.css'
const EMPTY={file:'',title:'',description:'',author:'',module:'',competencies:[],duration:'',format:'',audience:'',objectives:'',classroom:'',students:'',paperFile:'',paperUrl:'',origin:''}
const STEPS=['Resource & Basics','Usage & Research','Preview','Submit']
export default function Contribute(){
 const {user,contributions,saveContribution}=useApp();const [sp]=useSearchParams()
 const key='align.draft'
 const [f,setF]=useState(()=>{const eid=sp.get('edit');const c=contributions.find((x)=>x.id===eid);if(c)return c.data;try{return {...EMPTY,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return EMPTY}})
 const [step,setStep]=useState(()=>Number(localStorage.getItem(key+'.step')||1));const [e,setE]=useState({});const [ok,setOk]=useState(false);const [agree,setAgree]=useState(false);const [done,setDone]=useState(null)
 const [id]=useState(()=>sp.get('edit')||'c'+Date.now())
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(f));localStorage.setItem(key+'.step',String(step))}catch{}},[f,step])
 const set=(k)=>(x)=>setF({...f,[k]:x.target.value})
 const val=(s)=>{const er={}
  if(s===1){if(!f.file)er.file='Upload a resource file.';if(f.title.trim().length<5)er.title='Title needs at least 5 characters.';if(f.description.trim().length<20)er.description='Description needs at least 20 characters.';if(!f.author.trim())er.author='Author is required.';if(!f.module)er.module='Choose a module.';if(!f.competencies?.length)er.competencies='Choose at least one competency.';if(!f.duration)er.duration='Choose an estimated duration.';if(!f.format)er.format='Choose a format.';if(!f.audience)er.audience='Choose an audience.';if(!f.objectives.trim())er.objectives='Add at least one learning objective.'}
  if(s===2){if(!f.classroom)er.classroom='Select Yes or No.';if(f.classroom==='yes'&&!(Number(f.students)>0))er.students='Enter the number of students.';if(f.paperUrl&&!/^https?:\/\//.test(f.paperUrl))er.paperUrl='Enter a URL starting with http(s)://';if(!f.origin)er.origin='Select how the resource was created.'}
  setE(er);return !Object.keys(er).length}
 const next=()=>{if(step>2||val(step))setStep(step+1)}
 const finish=(status)=>{saveContribution({id,title:f.title||'Untitled draft',data:f,status,date:new Date().toISOString().slice(0,10)});try{localStorage.removeItem(key);localStorage.removeItem(key+'.step')}catch{}setDone(status)}
 const file=(k)=>(x)=>setF({...f,[k]:x.target.files?.[0]?.name||''})
 if(done)return <div className="contribute-page"><div className="card space-y-3 text-center" role="status"><Icon name={done==='Draft'?'Save':'Clock'} size={40} className="mx-auto text-teal"/><h1 className="text-2xl font-bold">{done==='Draft'?'Draft saved':'Submitted for review'}</h1>
  <span className="chip mx-auto">Status: {done}</span><p className="text-mute">Track it in My Contributions.</p><Link to="/my-contributions" className="btn-p">Go to My Contributions</Link></div></div>
 const Row=({k,v})=><div className="flex flex-col gap-0.5 border-b border-line py-2 sm:flex-row"><dt className="w-48 shrink-0 text-mute">{k}</dt><dd className="font-semibold">{v||'-'}</dd></div>
 return <div className="contribute-page"><h1 className="contribute-heading">Contribute a Resource</h1><p className="text-mute">Signed in as {user.name}. Your progress is saved automatically.</p>
  <ol className="contribute-progress my-6 grid grid-cols-4 gap-2" aria-label="Progress">{STEPS.map((s,i)=><li key={s} aria-current={step===i+1?'step':undefined} className={`rounded-lg p-2 text-center text-xs font-semibold ${step===i+1?'bg-navy text-white':step>i+1?'bg-teal/15 text-teal':'bg-white text-mute border border-line'}`}>{i+1}. {s}</li>)}</ol>
  <div className="contribute-panel space-y-4">
  {step===1&&<><h2 className="text-xl font-bold">Upload resource + basic information</h2>
   <Field id="file" label="Resource file" error={e.file}><input id="file" type="file" className="inp" onChange={file('file')}/>{f.file&&<p className="mt-1 text-xs text-mute">Selected: {f.file}</p>}</Field>
   <Field id="t" label="Title" error={e.title}><input id="t" className="inp" value={f.title} onChange={set('title')}/></Field>
   <Field id="d" label="Description" error={e.description}><textarea id="d" rows={3} className="inp" value={f.description} onChange={set('description')}/></Field>
   <Field id="a" label="Author" error={e.author}><input id="a" className="inp" value={f.author} onChange={set('author')}/></Field>
   <div className="grid gap-4 sm:grid-cols-2">
    <Field id="m" label="Module" error={e.module}><select id="m" className="inp" value={f.module} onChange={set('module')}><option value="">Select…</option>{MODULES.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
    <Field id="au" label="Intended audience" error={e.audience}><select id="au" className="inp" value={f.audience} onChange={set('audience')}><option value="">Select…</option>{AUDIENCES.map(x=><option key={x}>{x}</option>)}</select></Field></div>
   <Field id="comp" label="Competencies addressed (select all that apply)" error={e.competencies}><div className="grid gap-2 sm:grid-cols-2">{COMPETENCIES.map(x=><label key={x} className="flex items-center gap-2 rounded-lg border border-line p-2 text-sm"><input type="checkbox" checked={(f.competencies||[]).includes(x)} onChange={ev=>setF({...f,competencies:ev.target.checked?[...(f.competencies||[]),x]:(f.competencies||[]).filter((v)=>v!==x)})}/>{x}</label>)}</div></Field>
   <div className="grid gap-4 sm:grid-cols-2"><Field id="dur" label="Estimated duration" error={e.duration}><select id="dur" className="inp" value={f.duration} onChange={set('duration')}><option value="">Select…</option>{DURATIONS.map(x=><option key={x}>{x}</option>)}</select></Field><Field id="fmt" label="Format" error={e.format}><select id="fmt" className="inp" value={f.format} onChange={set('format')}><option value="">Select…</option>{FORMATS.map(x=><option key={x}>{x}</option>)}</select></Field></div>
   <Field id="o" label="Learning objectives (one per line)" error={e.objectives}><textarea id="o" rows={3} className="inp" value={f.objectives} onChange={set('objectives')}/></Field></>}
  {step===2&&<><h2 className="text-xl font-bold">Classroom usage + research</h2>
   <fieldset><legend className="lbl">Has this resource been used in a classroom?</legend><div className="flex gap-4">{['yes','no'].map(v=><label key={v} className="flex items-center gap-2"><input type="radio" name="cl" checked={f.classroom===v} onChange={()=>setF({...f,classroom:v})}/>{v==='yes'?'Yes':'No'}</label>)}</div>{e.classroom&&<p className="err" role="alert">{e.classroom}</p>}</fieldset>
   {f.classroom==='yes'&&<Field id="s" label="Number of students who used it" error={e.students}><input id="s" type="number" min={1} className="inp" value={f.students} onChange={set('students')}/></Field>}
   <Field id="pf" label="Research paper upload (optional)"><input id="pf" type="file" className="inp" onChange={file('paperFile')}/></Field>
   <Field id="pu" label="Research paper URL (optional)" error={e.paperUrl}><input id="pu" className="inp" placeholder="https://" value={f.paperUrl} onChange={set('paperUrl')}/></Field>
   <fieldset><legend className="lbl">How was it created?</legend>{['Human-created','AI-generated','Human-created with AI assistance'].map(v=><label key={v} className="mb-1 flex items-center gap-2"><input type="radio" name="or" checked={f.origin===v} onChange={()=>setF({...f,origin:v})}/>{v}</label>)}{e.origin&&<p className="err" role="alert">{e.origin}</p>}</fieldset></>}
  {step===3&&<><h2 className="text-xl font-bold">Preview submission</h2><dl><Row k="File" v={f.file}/><Row k="Title" v={f.title}/><Row k="Description" v={f.description}/><Row k="Author" v={f.author}/><Row k="Module" v={modName(f.module)}/><Row k="Competencies" v={(f.competencies||[]).join(', ')}/><Row k="Duration" v={f.duration}/><Row k="Format" v={f.format}/><Row k="Audience" v={f.audience}/><Row k="Objectives" v={f.objectives}/><Row k="Used in classroom" v={f.classroom==='yes'?`Yes (${f.students} students)`:f.classroom==='no'?'No':''}/><Row k="Research paper" v={f.paperFile||f.paperUrl}/><Row k="Creation type" v={f.origin}/></dl>
   <div className="flex gap-2"><button className="btn-s" onClick={()=>setStep(1)}>Edit basics</button><button className="btn-s" onClick={()=>setStep(2)}>Edit usage</button></div></>}
  {step===4&&<><h2 className="text-xl font-bold">Submit for review</h2><ul className="list-disc space-y-1 pl-5 text-sm text-mute"><li>Only share materials you have the right to distribute.</li><li>Remove personal or student-identifying information.</li><li>Disclose any AI assistance accurately.</li><li>A reviewer may approve or request changes.</li></ul>
   <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={agree} onChange={x=>{setAgree(x.target.checked);setOk(false)}}/>I confirm this information is accurate and I agree to the guidelines.</label>{ok&&!agree&&<p className="err" role="alert">Please confirm before submitting.</p>}
   <div className="flex flex-wrap gap-2"><button className="btn-p" onClick={()=>agree?finish('Pending Review'):setOk(true)}>Submit for Review</button><button className="btn-s" onClick={()=>finish('Draft')}>Save as Draft</button></div></>}
  <div className="flex justify-between border-t border-line pt-4"><button className="btn-s" disabled={step===1} onClick={()=>setStep(step-1)}>Back</button>{step<4&&<button className="btn-p" onClick={next}>{step===3?'Continue to submit':'Next'}</button>}</div></div></div>}
