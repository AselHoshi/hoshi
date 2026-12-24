const TENRAI_API_BASE = 'https://api.tenrai.org/v1'

export async function fetchTenrai(path, { signal } = {}) {
  const response = await fetch(`${TENRAI_API_BASE}${path}`, { signal })
  if (!response.ok) throw new Error(`Tenrai API: ${response.status}`)
  return response.json()
}
