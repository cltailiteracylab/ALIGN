import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { ResourceCard } from '../ui'
import { useApp } from '../store'
import ResourceDetailView from '../components/ResourceDetailView'
import './Details.css'

export default function Details() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, bookmarks, toggleBookmark, reviews, addReview, say, materials, materialsLoading } = useApp()
  const [currentRating, setCurrentRating] = useState(0)

  const r = useMemo(() => {
    return materials.find((item) => String(item.id) === String(id))
  }, [id, materials])

  if (!r && materialsLoading) {
    return <main className="details-main details-not-found"><div><span className="repository-kicker">LOADING RESOURCE</span><h1>Loading resource details…</h1></div></main>
  }

  if (!r) {
    return (
      <main className="details-main details-not-found">
        <div>
          <span className="repository-kicker">RESOURCE NOT AVAILABLE</span>
          <h1>We couldn't find that material.</h1>
          <p>It may have been removed, is still awaiting approval, or the link may be incorrect.</p>
          <Link to="/repository" className="details-back-link">← Back to Materials Repository</Link>
        </div>
      </main>
    )
  }

  const resourceRatings = reviews[r.id] || []
  const saved = bookmarks.includes(r.id)
  const canDownload = Boolean(r.storagePath || r.link || r.fileUrl || r.fileName)

  const download = async () => {
    if (r.storagePath && supabase) {
      const newTab = window.open('about:blank', '_blank')
      try {
        const { data, error } = await supabase.storage.from('materials').createSignedUrl(r.storagePath, 3600)
        if (error || !data?.signedUrl) throw error || new Error('Could not create a signed file link.')
        if (newTab) newTab.location.href = data.signedUrl
        else window.location.href = data.signedUrl
      } catch (error) {
        if (newTab) newTab.close()
        say(error?.message || 'The material could not be opened.')
      }
      return
    }
    say('This published material does not have a storage file attached yet.')
  }

  const submitRating = () => {
    if (!currentRating) return
    addReview(r.id, {
      user: user?.name || 'Educator',
      rating: currentRating,
      date: new Date().toLocaleDateString(),
    })
    setCurrentRating(0)
  }

  const resourceCollection = materials
  const related = resourceCollection
    .filter((item) => String(item.id) !== String(r.id) && item.topic === r.topic)
    .slice(0, 2)

  return (
    <div className="details-page">
      <div className="details-main">
        <div className="details-breadcrumb">
          <Link to="/repository">← Materials Repository</Link>
          <span>/</span>
          <span>Resource details</span>
        </div>
        <ResourceDetailView
          resource={r}
          saved={saved}
          canDownload={canDownload}
          onToggleBookmark={() => {
            if (!user) {
              navigate('/login', { state: { from: `/resources/${id}` } })
              return
            }
            toggleBookmark(r.id)
          }}
          onDownload={download}
          ratings={resourceRatings}
          currentRating={currentRating}
          onRate={setCurrentRating}
          onSubmitRating={submitRating}
        />
        {related.length > 0 && (
          <section className="details-related">
            <h2>Related teaching resources</h2>
            <div className="details-related-grid">
              {related.map((item) => <ResourceCard key={item.id} r={item} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
