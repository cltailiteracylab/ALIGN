import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { REPOSITORY_RESOURCES } from '../repositoryData'
import { RESOURCES as LANDING_RESOURCES } from '../data'
import { resourceFromContribution } from '../resourceFromContribution'
import { ResourceCard } from '../ui'
import { useApp } from '../store'
import ResourceDetailView from '../components/ResourceDetailView'
import { getResourceFile } from '../fileStorage'
import './Details.css'

export default function Details() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, contributions, bookmarks, toggleBookmark, reviews, addReview, say } = useApp()
  const [currentRating, setCurrentRating] = useState(0)

  const r = useMemo(() => {
    const builtIn = REPOSITORY_RESOURCES.find((item) => item.id === id) || LANDING_RESOURCES.find((item) => item.id === id)
    if (builtIn) return builtIn
    return contributions
      .filter((item) => item.status === 'Approved')
      .map(resourceFromContribution)
      .find((item) => item.id === id)
  }, [id, contributions])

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
  const canDownload = Boolean(r.link || r.fileUrl || r.fileName)

  const download = async () => {
    const uploadedFile = r.contribution ? await getResourceFile(r.id).catch(() => null) : null
    if (uploadedFile instanceof Blob) {
      const href = URL.createObjectURL(uploadedFile)
      const anchor = document.createElement('a')
      anchor.href = href
      anchor.download = r.fileName || r.title
      anchor.click()
      URL.revokeObjectURL(href)
      say('Original material downloaded')
      return
    }
    if (r.link || r.fileUrl) {
      window.open(r.link || r.fileUrl, '_blank', 'noopener,noreferrer')
      return
    }
    say('There is no file attached to this resource yet.')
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

  const related = REPOSITORY_RESOURCES
    .filter((item) => item.id !== r.id && item.topic === r.topic)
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
