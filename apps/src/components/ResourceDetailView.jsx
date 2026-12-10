import "../pages/Details.css";
import { Stars, modName } from '../ui'
import { Icon } from '../ui'

const asList = (value) => Array.isArray(value) ? value : String(value || '').split(/[\n,;]/).map(x => x.trim()).filter(Boolean)
const safe = (value, fallback = 'Not provided') => value === undefined || value === null || value === '' ? fallback : value

/** Shared presentation used by both the upload preview and the published details page. */
export default function ResourceDetailView({
  resource,
  preview = false,
  saved = false,
  onToggleBookmark,
  onDownload,
  ratings = [],
  onRate,
  onSubmitRating,
  currentRating = 0,
  canDownload = true,
}) {
  const objectives = asList(resource.objectives)
  const competencies = asList(resource.competencies)
  const audience = Array.isArray(resource.audience) ? resource.audience.join(', ') : resource.audience
  const average = ratings.length
    ? ratings.reduce((sum, item) => sum + Number(item.rating || 0), 0) / ratings.length
    : Number(resource.rating || 0)
  const ratingCount = Number(resource.reviews || 0) + ratings.length
  const origin = safe(resource.origin, 'Human-created')
  const fileLabel = resource.fileName || resource.link || resource.fileUrl || (resource.contribution ? 'Contributor upload' : 'No file attached')
  const facts = [
    ['Related research', resource.researchTitle || 'Not specified'],
    ['Intended audience', audience],
    ['Topic / category', resource.topic || resource.category || modName(resource.module)],
    ['Competencies developed', competencies.join(' · ')],
    ['Last updated', resource.updated || resource.lastUpdated],
    ['Resource type / format', `${safe(resource.type)} · ${safe(resource.format)}`],
    ['Estimated completion', resource.duration],
    ['Created by', [resource.author, resource.institution].filter(Boolean).join(' · ')],
    ['Prerequisites', resource.prerequisites],
    ['Copyright / license', resource.license],
  ].filter(([, value]) => value && value !== 'Not provided')

  return <>
    <header className="details-heading">
      <div className="details-tags">
        <span>{resource.topic || resource.category || modName(resource.module)}</span>
        <span>{competencies[0] || 'AI literacy'}</span>
      </div>
      <h1>{safe(resource.title, 'Untitled resource')}</h1>
      <p>{safe(resource.description, 'A teaching resource for AI literacy.')}</p>
      <div className="details-byline">
        <span>By {safe(resource.author, resource.authorName || 'ALIGN educator')} · ALIGN Resource Collection</span>
        <span><Stars v={average} n={ratingCount}/></span>
      </div>
    </header>

    <div className="details-grid">
      <div className="details-left">
        <section className="details-panel details-preview-panel">
          <h2>Resource preview</h2>
          <div className="preview-frame">
            <div className="preview-frame-meta"><span>{String(safe(resource.type, 'MATERIAL')).toUpperCase()} · {String(safe(resource.format, 'FILE')).toUpperCase()}</span><span>{preview ? 'Preview' : 'Resource overview'}</span></div>
            <article className="preview-paper">
              <span className="preview-lesson">RESOURCE OVERVIEW</span>
              <h3>{safe(resource.title, 'Untitled resource')}</h3>
              <span className="preview-module">{String(resource.topic || resource.category || modName(resource.module)).toUpperCase()}</span>
              <p className="preview-duration">A {safe(resource.duration, 'flexible')} learning resource for {safe(audience, 'educators').toLowerCase()}.</p>
              <b className="preview-objectives-title">Learning objectives</b>
              {objectives.length ? <ol>{objectives.map((objective, index) => <li key={`${index}-${objective}`}>{index + 1}. {objective}</li>)}</ol> : <p className="preview-duration">Learning objectives will be added by the contributor.</p>}
              {resource.teachingNotes && <div className="preview-activity"><b>Teaching notes</b><p>{resource.teachingNotes}</p></div>}
              <span className="preview-human">{origin}</span>
            </article>
          </div>
        </section>

        <section className="details-panel details-reviews">
          <h2>Educator ratings</h2>
          <div className="details-rating">
            <strong>★ {average.toFixed(1)} / 5</strong>
            <span>{ratingCount} {ratingCount === 1 ? 'rating' : 'ratings'}</span>
          </div>
          {preview ? <p className="rating-preview-note">Ratings from educators will appear here after the resource is published.</p> : <>
            {ratings.slice(0, 5).map((item, index) => <article className="details-review rating-only" key={`${item.date || 'rating'}-${index}`}>
              <div><b>{item.user || 'Educator'}</b><time>{item.date || ''}</time></div>
              <span className="review-stars" aria-label={`${item.rating} out of 5 stars`}>{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</span>
            </article>)}
            <div className="details-review-form">
              <b>Rate this resource</b>
              <div className="review-star-picker" role="group" aria-label="Choose a rating">
                {[1, 2, 3, 4, 5].map(number => <button type="button" key={number} aria-label={`${number} stars`} aria-pressed={number <= currentRating} onClick={() => onRate?.(number)} className={number <= currentRating ? 'selected' : ''}>★</button>)}
              </div>
              {currentRating > 0 && <><p className="rating-preview-note">Your rating: {currentRating} out of 5</p><button type="button" className="details-outline-btn rating-submit" onClick={onSubmitRating}>Submit rating</button></>}
            </div>
          </>}
        </section>
      </div>

      <aside className="details-right">
        <section className="details-panel ready-panel">
          <h2>Ready to teach</h2>
          {(resource.link || resource.fileUrl) && !preview ? <a className="details-primary-btn" href={resource.link || resource.fileUrl} target="_blank" rel="noreferrer">Open resource <Icon name="ArrowRight" size={15}/></a> : <button className="details-primary-btn" type="button" disabled={preview || !canDownload} onClick={onDownload}>{canDownload ? 'Download material' : 'No file attached'} <Icon name="ArrowRight" size={15}/></button>}
          <button className="details-outline-btn" type="button" disabled={preview} aria-pressed={saved} onClick={onToggleBookmark}>{saved ? 'Saved to Bookmarks' : 'Save to Bookmarks'}</button>
          <p className="details-file-meta">{fileLabel}</p>
          <dl className="details-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </section>
        <aside className="details-tip"><b>Make it your own</b><p>Use this material as a starting point, then adapt the examples and activities to your subject area and learners.</p></aside>
      </aside>
    </div>
    {preview && <p className="details-preview-footnote">This is a live preview of the resource page. It will use this same layout when it appears in the Materials Repository.</p>}
  </>
}
