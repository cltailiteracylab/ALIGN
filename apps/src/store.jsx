import {saveResourceFile} from './fileStorage'
import { isSupabaseConfigured, supabase } from './supabaseClient'
import { mapMaterialRow } from './materials'
import {createContext,useContext,useState,useEffect} from 'react'

// Published materials are read from Supabase when the professor-provided
// NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are configured.
// The published collection is sourced only from Supabase. No local sample resources are substituted when credentials are missing or a request fails.
// Sign-in, bookmarks, ratings and contributions remain local in this version.

const Ctx=createContext(null)
export const useApp=()=>useContext(Ctx)

export function AppProvider({children}){
 useEffect(()=>{try{localStorage.removeItem('align.users');localStorage.removeItem('align.user')}catch{}},[])
 const [user,setUser]=useState(null)
 const [bookmarks,setBookmarks]=useState([])
 const [reviews,setReviews]=useState({})
 const [contributions,setContributions]=useState(()=>{try{return JSON.parse(localStorage.getItem('align-contributions')||'[]')}catch{return []}})
 const [score,setScore]=useState(null)
 const [materials,setMaterials]=useState([])
 const [materialsLoading,setMaterialsLoading]=useState(true)
 const [materialsError,setMaterialsError]=useState('')
 const refreshMaterials=async()=>{
  if(!isSupabaseConfigured || !supabase){setMaterials([]);setMaterialsLoading(false);setMaterialsError('Supabase credentials are missing or still contain placeholders. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart the development server.');return}
  setMaterialsLoading(true);setMaterialsError('')
  try {
   const {data,error}=await supabase.from('materials').select('*').eq('status','published').order('updated_at',{ascending:false})
   if(error) throw error
   setMaterials((data||[]).map(mapMaterialRow))
  } catch(error) {
   console.error('SUPABASE MATERIALS ERROR:', error)
   console.error('ERROR DETAILS:', {
     message: error?.message,
     name: error?.name,
     stack: error?.stack,
     details: error?.details,
     hint: error?.hint,
     code: error?.code
   })

   setMaterialsError(error?.message || 'Could not load published materials.')
   // Never substitute local sample records for a failed live database request.
   setMaterials([])
  } finally { setMaterialsLoading(false) }
 }
 useEffect(()=>{refreshMaterials()},[])
 const [msg,setMsg]=useState('')
 const say=(m)=>{setMsg(m);window.setTimeout(()=>setMsg(''),2800)}
 const signup=(name,email,_password,role='learner')=>{
  const accountRole=role==='educator'?'educator':'learner'
  setUser({name:name.trim(),email:email.trim(),role:accountRole});say('Demo account session started');return ''
 }
 const login=(email,_password,role='learner')=>{
  const clean=email.trim()
  const guessedName=clean.split('@')[0].replace(/[._-]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase())||'Guest'
  const accountRole=role==='educator'?'educator':'learner'
  setUser({name:guessedName,email:clean,role:accountRole});say(`Signed in as a ${accountRole}`);return ''
 }
 const logout=()=>{setUser(null);say('Session ended')}
 const toggleBookmark=(id)=>{const on=bookmarks.includes(id);setBookmarks(on?bookmarks.filter(b=>b!==id):[...bookmarks,id]);say(on?'Bookmark removed':'Resource saved')}
 const addReview=(id,r)=>{setReviews({...reviews,[id]:[r,...(reviews[id]||[])]});say('Review submitted')}
 const saveContribution=(c)=>setContributions(current=>{const next=current.some(x=>x.id===c.id)?current.map(x=>x.id===c.id?c:x):[c,...current];if(c.data?.file instanceof Blob)saveResourceFile(c.id,c.data.file).catch(()=>say('File could not be saved in this browser. Please keep a copy of the original.'));try{const safe=next.map(item=>({...item,data:{...item.data,file:null,researchFile:null}}));localStorage.setItem('align-contributions',JSON.stringify(safe));window.dispatchEvent(new Event('align-contributions-updated'))}catch{}return next})
 const setStatus=(id,status)=>setContributions(current=>{const next=current.map(c=>c.id===id?{...c,status}:c);try{localStorage.setItem('align-contributions',JSON.stringify(next.map(item=>({...item,data:{...item.data,file:null,researchFile:null}}))))}catch{}return next})
 return <Ctx.Provider value={{user,signup,login,logout,bookmarks,toggleBookmark,reviews,addReview,contributions,saveContribution,setStatus,score,setScore,say,materials,materialsLoading,materialsError,refreshMaterials}}>
  {children}<div role="status" aria-live="polite" className={msg?'toast-message':'sr-only'}>{msg}</div></Ctx.Provider>
}
