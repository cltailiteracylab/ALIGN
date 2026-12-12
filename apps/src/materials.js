/** Convert the 1A Supabase materials row into the shape used by existing UI components. */
export function mapMaterialRow(row) {
  const metadata = row.metadata && typeof row.metadata === 'object' ? row.metadata : {}
  const research = metadata.related_research || metadata.research || null
  const researchTitle = typeof research === 'string'
    ? research
    : research?.title || row.source_name || ''
  const researchUrl = research && typeof research === 'object'
    ? research.url || research.source_url || row.source_url || ''
    : row.source_url || ''
  const usage = metadata.usage && typeof metadata.usage === 'object' ? metadata.usage : {}
  const competencies = Array.isArray(metadata.competencies)
    ? metadata.competencies
    : Array.isArray(row.tags) ? row.tags : []

  return {
    id: row.id,
    title: (
      row.title &&
      !/^#?\s*(?:S\d+\s+)?image\s+\d+/i.test(row.title.trim()) &&
      !/^untitled(?:\s+document|\s+material)?$/i.test(row.title.trim())
    )
      ? row.title.trim()
      : 'Untitled material',
    description: row.description || '',
    topic: row.topic || '',
    category: row.topic || '',
    type: row.resource_type || '',
    format: metadata.format || row.resource_type || '',
    discipline: row.discipline || '',
    audience: row.intended_audience || '',
    intendedAudience: row.intended_audience || '',
    difficulty: row.difficulty || metadata.difficulty || row.level || metadata.level || '',
    author: row.author || '',
    researchTitle,
    researchUrl,
    competencies,
    tags: Array.isArray(row.tags) ? row.tags : [],
    duration: metadata.estimated_completion || metadata.duration || '',
    updated: row.updated_at ? String(row.updated_at).slice(0, 10) : '',
    createdAt: row.created_at || '',
    origin: metadata.origin || metadata.created || metadata.created_by_type || '',
    uses: metadata.uses ?? usage.uses ?? metadata.usage_count,
    used: metadata.uses ?? usage.uses ?? metadata.usage_count,
    downloads: metadata.downloads ?? usage.downloads ?? metadata.download_count,
    rating: Number(metadata.rating || 0),
    reviews: Number(metadata.reviews || 0),
    objectives: Array.isArray(metadata.objectives) ? metadata.objectives : [],
    prerequisites: metadata.prerequisites || '',
    teachingNotes: metadata.teaching_notes || metadata.teachingNotes || '',
    license: row.license || '',
    storagePath: row.storage_path || '',
    mimeType: row.mime_type || '',
    fileSize: row.file_size || null,
    version: row.version || '',
    isFeatured: Boolean(metadata.is_featured || metadata.featured),
    source: 'supabase',
  }
}
