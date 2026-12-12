import {Link,useNavigate} from 'react-router-dom'
import {useState} from 'react'
import {useApp} from '../store'
import {useMemo} from 'react'
import {Icon,ResourceCard} from '../ui'
import AIAssistant from '../components/AIAssistant'
import './LandingPage.css'

const heroImage='https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1400&q=85'
const classroomImage='https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=85'
const modules=[
 ['01','AI Foundations','Get comfortable with core ideas and the language of AI.'],
 ['02','Understanding AI','Explore how AI learns, what it creates, and where it falls short.'],
 ['03','Prompting with purpose','Practice asking clear questions and refining your approach.'],
 ['04','Responsible AI','Consider accuracy, bias, privacy, and the choices that matter.']
]
export default function Landing(){
 const navigate=useNavigate()
 const [search,setSearch]=useState('')
 const {materials,materialsLoading,materialsError}=useApp()
 // Featured resources come from the same published Supabase collection as the Repository.
 const resourceCollection=materials
 const featured=useMemo(()=>{
  const explicitlyFeatured=resourceCollection.filter(resource=>resource.isFeatured)
  const ranked=[...resourceCollection].sort((a,b)=>(Number(b.used ?? b.uses)||0)-(Number(a.used ?? a.uses)||0) || String(b.updated||'').localeCompare(String(a.updated||'')))
  return (explicitlyFeatured.length>=4 ? explicitlyFeatured : [...explicitlyFeatured,...ranked.filter(item=>!explicitlyFeatured.some(featuredItem=>featuredItem.id===item.id))]).slice(0,4)
 },[resourceCollection])
 return <div className="landing-page">
  <section className="hero-band">
   <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 md:grid-cols-[1.05fr_.95fr] md:py-16">
    <div className="relative z-10">
     <span className="eyebrow-pill">AI LITERACY, TOGETHER</span>
     <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight md:text-[3.35rem]">Understand AI.<br/>Learn with purpose.<br/>Think for yourself.</h1>
     <p className="mt-4 max-w-xl text-base leading-7 text-mute">ALIGN is an AI literacy platform for students and educators to understand, explore, and responsibly integrate AI into learning and teaching.</p>
     <div className="mt-7 flex flex-wrap gap-3"><Link to="/repository" className="btn-p">Explore the repository <Icon name="ArrowRight" size={16}/></Link><Link to="/ai-agent" className="btn-s">Explore AI Agent <Icon name="ArrowRight" size={16}/></Link></div>
    </div>
    <div className="hero-photo-wrap"><img src={heroImage} alt="University students collaborating around a laptop" className="hero-photo"/><div className="hero-note"><span className="hero-note-icon"><Icon name="BookOpen" size={19}/></span><div><b>Curiosity is a good place to start.</b><small>Learn the concepts. Ask better questions.</small></div></div></div>
   </div>
  </section>

  <section className="mx-auto max-w-7xl px-5 py-12 md:py-14">
   <p className="eyebrow">BUILT AROUND PEOPLE</p><h2 className="section-title">Different starting points. A shared way forward.</h2>
   <div className="mt-8 grid gap-8 md:grid-cols-2">
    <article className="intro-point"><Icon name="GraduationCap"/><h3>For students</h3><b>Build understanding, not dependence.</b><p>Learn how AI works, question its outputs, and make informed choices in your studies.</p><a href="#learning-path">Explore learning <Icon name="ArrowRight" size={13}/></a></article>
    <article className="intro-point"><Icon name="BookOpen"/><h3>For educators</h3><b>Bring AI literacy into your classroom.</b><p>Find teaching materials, adapt activities, and share approaches with fellow educators.</p><Link to="/community">Join the community <Icon name="ArrowRight" size={13}/></Link></article>
   </div>
  </section>

  <section className="soft-band py-12 md:py-16">
   <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 md:grid-cols-[.72fr_1.28fr]">
    <div><p className="eyebrow">THE RESOURCE COLLECTION</p><h2 className="section-title max-w-sm">Good teaching starts with a useful resource.</h2><p className="mt-3 max-w-md text-sm leading-6 text-mute">Explore curated AI literacy teaching materials. Find a starting point by module, topic, or competency, and adapt it to your learning context.</p><Link to="/repository" className="btn-p mt-5">Explore the repository <Icon name="ArrowRight" size={15}/></Link><p className="mt-3 text-xs text-mute">A growing collection. Practical ideas. Your context comes first.</p></div>
    <div className="repository-preview"><div className="flex items-center justify-between"><b>Find your next teaching idea</b><span className="text-xs text-mute">Collection preview</span></div><form className="preview-search" onSubmit={e=>{e.preventDefault();navigate(`/repository?q=${encodeURIComponent(search.trim())}`)}}><Icon name="Search" size={15}/><input aria-label="Search the repository" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search the repository" /><button type="submit" aria-label="Submit search"><Icon name="ArrowRight" size={15}/></button></form><div className="mt-4"/><div className="flex flex-wrap gap-3" ><span className="chip">AI literacy</span><span className="chip">Understanding AI</span><span className="chip">Responsible AI</span></div><div className="mt-4 border-t  pt-4"><div className="flex items-start gap-3"><span className="preview-file"><Icon name="FileText"/></span><div><span className="chip">Understanding AI</span><b className="mt-1 block text-sm">Introduction to Generative AI</b><p className="mt-1 text-xs text-mute">Dr. Elena Rivera · 30-60 minutes</p><a href="#featured-resources" className="mt-2 inline-block text-xs font-bold text-blue">View the repository <Icon name="ArrowRight" size={12}/></a></div></div></div></div>
   </div>
  </section>

  <section id="featured-resources" className="soft-band scroll-mt-20 px-5 pb-14">
   <div className="mx-auto max-w-7xl"><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">A USEFUL PLACE TO BEGIN</p><h2 className="section-title">Featured Resources</h2><p className="mt-2 text-sm text-mute">Thoughtful starting points for your next lesson or learning session.</p></div><Link to="/repository" className="text-xs font-semibold text-blue hover:underline">Explore a few community picks <Icon name="ArrowRight" size={12}/></Link></div>
    {featured.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{featured.map(r=><ResourceCard key={r.id} r={r}/>)}</div> : <p className="rounded-xl border border-line bg-white p-6 text-sm text-mute">{materialsLoading ? 'Loading featured resources from Supabase…' : materialsError ? `Featured resources could not be loaded: ${materialsError}` : 'Published resources will appear here as they become available.'}</p>}
   </div>
  </section>


<section id="learning-path" className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 md:grid-cols-[.8fr_1.2fr] md:py-16">
  <div>
    <p className="eyebrow">YOUR LEARNING PATH</p>
    <h2 className="section-title">AI Literacy Essentials</h2>
    <p className="mt-3 max-w-md text-sm leading-6 text-mute">
      Build the confidence to understand, use, and evaluate AI. Four connected modules turn curiosity into practical, everyday skills.
    </p>
    <div className="mt-5 flex items-center gap-5 text-xs text-mute">
      <span><Icon name="Layers" size={14}/> 4 modules</span>
      <span><Icon name="Sparkles" size={14}/> No technical background needed</span>
    </div>
    <Link to="/community" className="btn-p mt-5">
      Explore learning together <Icon name="ArrowRight" size={15}/>
    </Link>
  </div>

  <div className="learning-modules-list">
    {modules.map(([n, t, d]) => (
      <article key={n} className="module-row">
        <div className="module-number">{n}</div>
        <div className="module-content">
          <b>{t}</b>
          <p>{d}</p>
        </div>
      </article>
    ))}
  </div>
</section>


  <section className="soft-band py-14 md:py-16"><div className="mx-auto grid max-w-7xl items-center gap-8 px-5 md:grid-cols-2">
   <AIAssistant onOpenAssistant={(prompt) => navigate('/ai-agent', { state: prompt ? { prompt } : null })} />
   <div><p className="eyebrow">EXPLORE WITH THE AI AGENT</p><h2 className="section-title max-w-md">A learning companion for thoughtful exploration.</h2><p className="mt-3 text-sm leading-6 text-mute">Make space for questions as you explore AI literacy. Approach the AI Agent as a thinking partner, while keeping your own reasoning and learning goals in focus.</p><p className="mt-4 text-sm font-bold text-navy">Ask. Reflect. Verify. Then decide.</p><Link to="/ai-agent" className="btn-p mt-5">Explore AI Agent <Icon name="ArrowRight" size={15}/></Link></div>
  </div></section>

  <section className="mx-auto max-w-7xl px-5 py-14 md:py-16"><div className="grid items-center gap-7 md:grid-cols-[.65fr_1.35fr]"><img src={classroomImage} alt="Educators sharing ideas in a collaborative learning space" className="contribute-photo"/><div><p className="eyebrow">CREATED BY EDUCATORS, SHARED FOR LEARNING</p><h2 className="section-title">Your classroom experience can help others.</h2><p className="mt-3 text-sm leading-6 text-mute">Contribute a lesson plan, activity, or discussion guide. Share the ideas that worked in your classroom and useful to a wider learning community.</p><Link to="/community" className="btn-p mt-5">Explore the Community <Icon name="ArrowRight" size={15}/></Link><span className="ml-3 text-xs text-mute">Share ideas and learn alongside other educators.</span></div></div>
   <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[['01','Upload + Basic Information','Add your material, a clear title, and the learning context.'],['02','Classroom Usage + Research','Share how you use it and the research that informs it.'],['03','Preview','Check the resource and details before sharing.'],['04','Submit for Review','Send your contribution for review before publication.']].map(([n,t,d])=><div className="step-card" key={n}><span>{n}</span><b>{t}</b><p>{d}</p></div>)}</div>
  </section>


 </div>
}
