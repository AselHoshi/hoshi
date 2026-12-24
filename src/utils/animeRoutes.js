export function getAnimeDetailsPath(release) {
  const malId = release?.mal?.id || release?.shikimori?.id || release?.mal_id
  if (malId) return `/anime/${encodeURIComponent(malId)}`

  const releaseId = release?.id || release?.alias
  return releaseId ? `/watch/${encodeURIComponent(releaseId)}` : null
}
