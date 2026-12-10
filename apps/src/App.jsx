import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useApp } from './store'
import { Layout } from './ui'
import Landing from './pages/LandingPage'
import Details from './pages/Details'
import Community from './pages/Community'
import About from './pages/About'
import Agent from './pages/Agent'
import Auth from './pages/Auth'
import Repository from './pages/Repository'
import ResourceUpload from './pages/ResourceUpload'
import MyContributions from './pages/MyContributions'

export function Protected({ children, requiredRole }) {
  const { user } = useApp()
  const location = useLocation()
  const redirectState = {
    from: location.pathname,
    ...(requiredRole ? { requiredRole } : {}),
  }

  if (!user) return <Navigate to="/login" state={redirectState} replace />
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/login" state={redirectState} replace />
  }
  return children
}

export default function App() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const isAuthPage = pathname === '/login' || pathname === '/signup'

  const routes = (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/repository" element={<Repository />} />
      <Route path="/resources/:id" element={<Details />} />
      <Route path="/community" element={<Community />} />
      <Route path="/about" element={<About />} />
      <Route path="/ai-agent" element={<Agent />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/signup" element={<Auth mode="signup" />} />
      <Route path="/contribute" element={<Protected requiredRole="educator"><ResourceUpload /></Protected>} />
      <Route path="/my-contributions" element={<Protected requiredRole="educator"><MyContributions /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )

  return isAuthPage
    ? <div key={pathname} className="page-enter">{routes}</div>
    : <Layout><div key={pathname} className="page-enter">{routes}</div></Layout>
}
