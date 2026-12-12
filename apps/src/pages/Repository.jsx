import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CURRICULUM_PILLARS } from '../repositoryData'
import { useApp } from '../store'
import { Icon, ResourceCard } from '../ui'
import './Repository.css'

const PAGE_SIZE = 12
const PAGE_BUTTON_COUNT = 10

const getDurationMinutes = (resource) => {
  const value = resource.duration
  if (typeof value === 'number') return value
  const match = String(value || '').match(/\d+/)
  return match ? Number(match[0]) : null
}

export default function Repository() {
  const { contributions, user, bookmarks, materials, materialsLoading, materialsError } = useApp()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [topic, setTopic] = useState('All')
  const [type, setType] = useState('All')
  const [updated, setUpdated] = useState('All')
  const [duration, setDuration] = useState('All')
  const [sort, setSort] = useState('highest-rated')
  const [difficulty, setDifficulty] = useState('All')
  const [savedOnly, setSavedOnly] = useState(false)
  const [page, setPage] = useState(1)

  // The public Repository displays only published records returned by Supabase.
  // Local educator contributions remain in the educator workflow until they are
  // actually published to the shared materials table.
  const allResources = materials

  const topics = [...new Set(allResources.map((item) => item.topic).filter(Boolean))].sort()
  const types = [...new Set(allResources.map((item) => item.type || item.format).filter(Boolean))].sort()
  const difficultyOptions = ['Beginner', 'Intermediate', 'Advanced']

  const filteredResources = useMemo(() => {
    const q = query.trim().toLowerCase()
    const now = Date.now()
    const result = allResources.filter((resource) => {
      const searchable = [
        resource.title, resource.description, resource.author, resource.topic,
        resource.type, resource.format, resource.module, resource.curriculumModule,
        resource.difficulty || resource.level,
        ...(resource.competencies || resource.tags || []), ...(resource.objectives || []),
        ...(resource.learning_supported || []),
      ].filter(Boolean).join(' ').toLowerCase()

      const matchesSearch = !q || searchable.includes(q)
      const matchesTopic = topic === 'All' || resource.topic === topic
      const resourceType = resource.type || resource.format || ''
      const matchesType = type === 'All' || resourceType === type
      const matchesDate = updated === 'All' || (
        resource.updated && !Number.isNaN(new Date(resource.updated).getTime()) &&
        new Date(resource.updated).getTime() >= now - Number(updated) * 86400000
      )
      const minutes = getDurationMinutes(resource)
      const matchesDuration = duration === 'All' ||
        (minutes !== null && duration === 'under15' && minutes < 15) ||
        (minutes !== null && duration === '15to30' && minutes >= 15 && minutes <= 30) ||
        (minutes !== null && duration === '31to60' && minutes > 30 && minutes <= 60) ||
        (minutes !== null && duration === 'over60' && minutes > 60)
      const resourceDifficulty = String(resource.difficulty || resource.level || '').trim().toLowerCase()
      const matchesDifficulty = difficulty === 'All' || resourceDifficulty === difficulty.toLowerCase()
      const matchesSaved = !savedOnly || bookmarks.includes(resource.id)

      return matchesSearch && matchesTopic && matchesType &&
        matchesDate && matchesDuration && matchesDifficulty && matchesSaved
    })

    const sorters = {
      'highest-rated': (a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0),
      'lowest-rated': (a, b) => (Number(a.rating) || 0) - (Number(b.rating) || 0),
      'most-reviewed': (a, b) => (Number(b.reviews) || 0) - (Number(a.reviews) || 0),
      'least-reviewed': (a, b) => (Number(a.reviews) || 0) - (Number(b.reviews) || 0),
      newest: (a, b) => String(b.updated || '').localeCompare(String(a.updated || '')),
      popular: (a, b) => (Number(b.used) || Number(b.uses) || 0) - (Number(a.used) || Number(a.uses) || 0),
      alphabetical: (a, b) => a.title.localeCompare(b.title),
    }
    return [...result].sort(sorters[sort] || sorters['highest-rated'])
  }, [allResources, query, topic, type, updated, duration, difficulty, sort, savedOnly, bookmarks])

  const totalPages = Math.max(1, Math.ceil(filteredResources.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)

  const visibleResources = filteredResources.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  const first = filteredResources.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0

  const last = Math.min(currentPage * PAGE_SIZE, filteredResources.length)

  // Display at most 10 page numbers, keeping the current page in view.
  const pageWindowStart = Math.max(
    1,
    Math.min(
      currentPage - Math.floor(PAGE_BUTTON_COUNT / 2),
      totalPages - PAGE_BUTTON_COUNT + 1
    )
  )

  const pageWindowEnd = Math.min(
    totalPages,
    pageWindowStart + PAGE_BUTTON_COUNT - 1
  )

  const pageNumbers = Array.from(
    { length: pageWindowEnd - pageWindowStart + 1 },
    (_, index) => pageWindowStart + index
  )

  const ownContributions = user?.role === 'educator'
    ? contributions.filter((item) => item.data?.authorEmail === user.email || item.data?.email === user.email || item.data?.authorName === user.name || item.userEmail === user.email)
    : []
  const pendingCount = ownContributions.filter((item) => item.status === 'Pending Review').length

  function updateFilter(setter, value) {
    setter(value)
    setPage(1)
  }


  function clearFilters() {
    setQuery('')
    setTopic('All')
    setType('All')
    setUpdated('All')
    setDuration('All')
    setSort('highest-rated')
    setDifficulty('All')
    setSavedOnly(false)
    setPage(1)
    setParams({})
  }

  function submitSearch(event) {
    event.preventDefault()
    setPage(1)
    setParams(query.trim() ? { q: query.trim() } : {})
  }

  return (
    <div className="repository-page">
      <div className="repository-layout">
        <aside className="repository-curriculum" aria-label="Learning modules">
          <div className="curriculum-heading">
            <span className="repository-kicker">ALIGN CURRICULUM</span>
            <h2>Learning modules</h2>
            <p>Explore the curriculum pillars, topics, and learning objectives.</p>
          </div>
          <div className="curriculum-list">
            {CURRICULUM_PILLARS.map((pillar) => (
              <details className="curriculum-pillar" key={pillar.id}>
                <summary>
                  <span className="curriculum-pillar-number">PILLAR {pillar.id}</span>
                  <strong>{pillar.title}</strong>
                  <small>{pillar.modules.length} modules</small>
                </summary>
                <div className="curriculum-modules">
                  {pillar.modules.map((module) => (
                    <details className="curriculum-module" key={module.id}>
                      <summary>
                        <span>{module.id}</span>
                        <strong>{module.title}</strong>
                      </summary>
                      <div className="curriculum-module-content">
                        <h4>Topics</h4>
                        <ul>{module.topics.map((item) => <li key={item}>{item}</li>)}</ul>
                        <h4>Learning objectives</h4>
                        <ul>{module.objectives.map((item) => <li key={item}>{item}</li>)}</ul>
                      </div>
                    </details>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </aside>

        <main className="repository-main">
          {user?.role === 'educator' && (
            <section className="educator-welcome">
              <div className="educator-welcome-copy">
                <span className="repository-kicker">YOUR EDUCATOR WORKSPACE</span>
                <h1>Welcome back{user.name ? `, ${user.name.split(' ')[0]}` : ''}.</h1>
                <p>Your teaching materials, contributions, and saved resources in one place.</p>
              </div>
              <div className="educator-welcome-actions">
                <Link to="/contribute" className="repository-primary-action"><Icon name="Plus" size={16} /> Add a material</Link>
                <Link to="/my-contributions" className="repository-secondary-action"><Icon name="FolderOpen" size={16} /> My Contributions</Link>
              </div>
              <div className="educator-welcome-stats">
                <div><strong>{allResources.length}</strong><span>Materials available</span></div>
                <div><strong>{ownContributions.length}</strong><span>Your contributions</span></div>
                <div><strong>{pendingCount}</strong><span>Awaiting review</span></div>
                <div><strong>{bookmarks.length}</strong><span>Saved materials</span></div>
              </div>
            </section>
          )}

          <header className="repository-intro">
            <div>
              <span className="repository-kicker">EXPLORE THE COLLECTION</span>
              <h1>Materials Repository</h1>
              <p>Find practical AI literacy materials, explore the course curriculum, and discover resources for teaching and learning.</p>
            </div>
            {user?.role === 'educator' && <Link to="/my-contributions" className="repository-inline-link">View your contributions <Icon name="ArrowRight" size={15} /></Link>}
          </header>

          <section className="repository-filter-panel" aria-label="Search and filter resources">
            <form className="repository-search-form" onSubmit={submitSearch}>
              <label className="sr-only" htmlFor="repository-search">Search repository materials</label>
              <div className="repository-search">
                <Icon name="Search" size={18} />
                <input id="repository-search" type="search" value={query} onChange={(event) => updateFilter(setQuery, event.target.value)} placeholder="Search resources, topics, authors, or learning objectives" />
                {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); setParams({}); setPage(1) }}><Icon name="X" size={16} /></button>}
              </div>
              <button type="submit" className="repository-search-button">Search <Icon name="ArrowRight" size={16} /></button>
            </form>

            <div className="repository-filter-grid">
              <label><span>Topic</span><select value={topic} onChange={(event) => updateFilter(setTopic, event.target.value)}><option value="All">All topics</option>{topics.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
              <label><span>Resource type</span><select value={type} onChange={(event) => updateFilter(setType, event.target.value)}><option value="All">All types</option>{types.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
              <label><span>Difficulty</span><select value={difficulty} onChange={(event) => updateFilter(setDifficulty, event.target.value)}><option value="All">All levels</option>{difficultyOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
              <label><span>Updated</span><select value={updated} onChange={(event) => updateFilter(setUpdated, event.target.value)}><option value="All">Any time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label>
              <label><span>Potential duration</span><select value={duration} onChange={(event) => updateFilter(setDuration, event.target.value)}><option value="All">Any duration</option><option value="under15">Under 15 min</option><option value="15to30">15-30 min</option><option value="31to60">31-60 min</option><option value="over60">Over 60 min</option></select></label>
              <label><span>Sort by</span><select value={sort} onChange={(event) => updateFilter(setSort, event.target.value)}><option value="highest-rated">Highest rated</option><option value="lowest-rated">Lowest rated</option><option value="most-reviewed">Most reviews</option><option value="least-reviewed">Fewest reviews</option><option value="newest">Recently updated</option><option value="popular">Most used</option><option value="alphabetical">A-Z</option></select></label>
            </div>

            <div className="repository-filter-footer">

              <div className="repository-filter-actions">
                {user && <button type="button" className={savedOnly ? 'saved-filter active' : 'saved-filter'} onClick={() => updateFilter(setSavedOnly, !savedOnly)}><Icon name="Bookmark" size={15} /> Saved resources</button>}
                <button type="button" className="repository-clear-button" onClick={clearFilters}>Clear filters</button>
              </div>
            </div>
          </section>

          {materialsError && <p className="repository-data-notice" role="status">Published materials could not be loaded from Supabase. No sample resources are being substituted. Details: {materialsError}</p>}
          {materialsLoading && <p className="repository-data-notice" role="status">Loading published materials…</p>}
          <section id="repository-results" className="repository-results">
            <div className="repository-results-heading">
              <div><span className="repository-kicker">{savedOnly ? 'YOUR COLLECTION' : 'BROWSE MATERIALS'}</span><h2>{savedOnly ? 'Saved resources' : 'Teaching resources'}</h2></div>
              <span className="repository-result-count">Showing {first}-{last} of {filteredResources.length}</span>
            </div>

            <div className="repository-tabs" role="tablist" aria-label="Resource collection">
              <button type="button" role="tab" aria-selected={!savedOnly} className={!savedOnly ? 'active' : ''} onClick={() => updateFilter(setSavedOnly, false)}>All resources <span>{allResources.length}</span></button>
              {user && <button type="button" role="tab" aria-selected={savedOnly} className={savedOnly ? 'active' : ''} onClick={() => updateFilter(setSavedOnly, true)}>Saved resources <span>{bookmarks.length}</span></button>}
            </div>

            {visibleResources.length > 0 ? (
              <div className="repository-resource-grid">{visibleResources.map((resource) => <ResourceCard key={resource.id} r={resource} />)}</div>
            ) : (
              <div className="repository-empty-state">
                <span><Icon name="SearchX" size={25} /></span>
                <h3>No matching materials</h3>
                <p>{materialsError ? 'The published materials collection is currently unavailable. Check the Supabase connection and try again.' : materialsLoading ? 'Published materials are loading from Supabase.' : allResources.length === 0 ? 'No published materials are available yet.' : 'Try changing your search or filters. If you are looking for a specific module, search using a topic or keyword from its learning objectives.'}</p>
                <button type="button" onClick={clearFilters}>Clear all filters</button>
              </div>
            )}

            {totalPages > 1 && (
              <nav className="repository-pagination" aria-label="Resource pages">

                <div className="repository-pagination-info">
                  <span>
                    Showing <strong>{first}-{last}</strong> of{' '}
                    <strong>{filteredResources.length}</strong> materials
                  </span>
                  <small>Page {currentPage} of {totalPages}</small>
                </div>

                <div className="repository-pagination-controls">

                  <button
                    type="button"
                    className="pagination-edge-button"
                    aria-label="Go to first page"
                    title="First page"
                    disabled={currentPage === 1}
                    onClick={() => setPage(1)}
                  >
                    <Icon name="ChevronsLeft" size={15} />
                  </button>

                  <button
                    type="button"
                    aria-label="Previous page"
                    title="Previous page"
                    disabled={currentPage === 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    <Icon name="ChevronLeft" size={15} />
                  </button>

                  {pageNumbers.map((number) => (
                    <button
                      type="button"
                      key={number}
                      className={currentPage === number ? 'current' : ''}
                      aria-current={currentPage === number ? 'page' : undefined}
                      onClick={() => setPage(number)}
                    >
                      {number}
                    </button>
                  ))}

                  <button
                    type="button"
                    aria-label="Next page"
                    title="Next page"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  >
                    <Icon name="ChevronRight" size={15} />
                  </button>

                  <button
                    type="button"
                    className="pagination-edge-button"
                    aria-label="Go to last page"
                    title="Last page"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(totalPages)}
                  >
                    <Icon name="ChevronsRight" size={15} />
                  </button>

                </div>
              </nav>
            )}
          </section>
          <p className="repository-about-link"><Link to="/about">About ALIGN</Link> · Explore how the repository supports thoughtful AI literacy practice.</p>
        </main>
      </div>
    </div>
  )
}
