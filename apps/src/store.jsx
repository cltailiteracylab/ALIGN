import {saveResourceFile} from './fileStorage'
import {createContext,useContext,useState,useEffect} from 'react'

// FRONTEND-ONLY STORAGE: sign-in, bookmarks, and ratings live in React memory.
// Contribution details use this browser localStorage; uploaded files use this browser IndexedDB.
// Nothing is sent to a server and no backend is configured.

const Ctx=createContext(null)
export const useApp=()=>useContext(Ctx)

export function AppProvider({children}){
 useEffect(()=>{try{localStorage.removeItem('align.users');localStorage.removeItem('align.user')}catch{}},[])
 const [user,setUser]=useState(null)
 const [bookmarks,setBookmarks]=useState([])
 const [reviews,setReviews]=useState({})
 const [contributions,setContributions]=useState(()=>{try{return JSON.parse(localStorage.getItem('align-contributions')||'[]')}catch{return []}})
 const [score,setScore]=useState(null)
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
 return <Ctx.Provider value={{user,signup,login,logout,bookmarks,toggleBookmark,reviews,addReview,contributions,saveContribution,setStatus,score,setScore,say}}>
  {children}<div role="status" aria-live="polite" className={msg?'toast-message':'sr-only'}>{msg}</div></Ctx.Provider>
}
