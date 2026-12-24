const ANILIBERTY_API_BASE = 'https://anilibria.top/api/v1'

export async function fetchAniLiberty(path, { signal } = {}) {
  const response = await fetch(`${ANILIBERTY_API_BASE}${path}`, { signal })
  if (!response.ok) throw new Error(`AniLiberty API: ${response.status}`)
  return response.json()
}

export async function findAniLibertyRelease(malId, titles, { signal } = {}) {
  const queries = [...new Set(titles.map((title) => title?.trim()).filter(Boolean))]

  for (const query of queries) {
    const params = new URLSearchParams({ query })
    const matches = await fetchAniLiberty(`/app/search/releases?${params}`, { signal })
    const release = (Array.isArray(matches) ? matches : []).find((item) => (
      String(item.mal?.id || item.shikimori?.id || '') === String(malId)
    ))

    if (!release) continue

    const detailParams = new URLSearchParams({ include: 'episodes' })
    const detail = await fetchAniLiberty(`/anime/releases/${encodeURIComponent(release.id)}?${detailParams}`, { signal })
    const fullRelease = detail.data || detail
    return {
      release: fullRelease,
      episodes: [...(fullRelease.episodes || [])].sort((a, b) => Number(a.ordinal) - Number(b.ordinal)),
    }
  }

  return { release: null, episodes: [] }
}
