import {createContext,useContext,useState,useEffect} from 'react'

// DEMO MODE: session and sample interactions live only in React memory.
// No email, password, account, bookmark, review, or contribution data is written to storage.

const Ctx=createContext(null)
export const useApp=()=>useContext(Ctx)

export function AppProvider({children}){
 useEffect(()=>{try{localStorage.removeItem('align.users');localStorage.removeItem('align.user')}catch{}},[])
 const [user,setUser]=useState(null)
 const [bookmarks,setBookmarks]=useState([])
 const [reviews,setReviews]=useState({})
 const [contributions,setContributions]=useState([])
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
 const saveContribution=(c)=>setContributions(contributions.some(x=>x.id===c.id)?contributions.map(x=>x.id===c.id?c:x):[c,...contributions])
 const setStatus=(id,status)=>setContributions(contributions.map(c=>c.id===id?{...c,status}:c))
 return <Ctx.Provider value={{user,signup,login,logout,bookmarks,toggleBookmark,reviews,addReview,contributions,saveContribution,setStatus,score,setScore,say}}>
  {children}<div role="status" aria-live="polite" className={msg?'toast-message':'sr-only'}>{msg}</div></Ctx.Provider>
}
