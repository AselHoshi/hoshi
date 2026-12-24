import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchAniLiberty } from '../../api/aniliberty'
import { getAnimeDetailsPath } from '../../utils/animeRoutes'
import styles from './CatalogPage.module.css'

const FORMATS = [['Все форматы', ''], ['Сериал', 'TV'], ['Фильм', 'MOVIE'], ['OVA', 'OVA'], ['ONA', 'ONA'], ['WEB', 'WEB'], ['Спецвыпуск', 'SPECIAL']]
const SEASONS = [['Любой сезон', ''], ['Зима', 'winter'], ['Весна', 'spring'], ['Лето', 'summer'], ['Осень', 'autumn']]
const STATUSES = [['Любой статус', ''], ['Выходит сейчас', 'IS_ONGOING'], ['Завершён', 'IS_NOT_ONGOING']]
const SORTS = [['Сначала новые', 'FRESH_AT_DESC'], ['Сначала старые', 'FRESH_AT_ASC'], ['По рейтингу', 'RATING_DESC'], ['Год: сначала новые', 'YEAR_DESC'], ['Год: сначала старые', 'YEAR_ASC']]
const POSTER_BASE = 'https://anilibria.top'

function posterFor(release) {
  const poster = release.poster || {}
  const candidate = poster.optimized?.preview || poster.optimized?.thumbnail || poster.optimized?.src || poster.preview || poster.thumbnail || poster.src || poster.url
  const source = typeof candidate === 'string' ? candidate : candidate?.url || candidate?.src
  if (!source) return ''
  return source.startsWith('http') ? source : `${POSTER_BASE}${source.startsWith('/') ? '' : '/'}${source}`
}

function mapRelease(release) {
  const mainTitle = release.name?.main || release.name?.english || release.alias || 'Без названия'
  const genres = release.genres || []
  const ordinal = release.latest_episode?.ordinal || release.episodes_total
  return {
    id: release.id || release.alias,
    title: mainTitle,
    originalTitle: release.name?.english || release.name?.alternative || release.alias || mainTitle,
    year: release.year || '—',
    episodes: ordinal ? `${ordinal} серий` : release.type?.label || 'Аниме',
    rating: Number(release.mal?.rating || release.rating?.average || 0).toFixed(1),
    genre: genres[0]?.name || 'Аниме',
    image: posterFor(release),
    detailsPath: getAnimeDetailsPath(release),
    release,
  }
}

function Star({ className = '' }) {
  return <span className={className} aria-hidden="true">✦</span>
}

export default function CatalogPage() {
  const [genre, setGenre] = useState('')
  const [genres, setGenres] = useState([])
  const [format, setFormat] = useState('')
  const [season, setSeason] = useState('')
  const [year, setYear] = useState('')
  const [animeStatus, setAnimeStatus] = useState('')
  const [sort, setSort] = useState('FRESH_AT_DESC')
  const [search, setSearch] = useState('')
  const [favorites, setFavorites] = useState([])
  const [animeList, setAnimeList] = useState([])
  const [page, setPage] = useState(1)
  const [pageCount, setPageCount] = useState(1)
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchAniLiberty('/anime/catalog/references/genres', { signal: controller.signal })
      .then((result) => setGenres(Array.isArray(result.data) ? result.data : Array.isArray(result) ? result : []))
      .catch((error) => { if (error.name !== 'AbortError') setGenres([]) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(async () => {
      setStatus('loading')
      const params = new URLSearchParams({ page: String(page), limit: '48', 'f[sorting]': sort })
      if (genre) params.set('f[genres]', genre)
      if (format) params.set('f[types]', format)
      if (season) params.set('f[seasons]', season)
      if (year) {
        params.set('f[years][from_year]', year)
        params.set('f[years][to_year]', year)
      }
      if (animeStatus) params.set('f[publish_statuses]', animeStatus)
      if (search.trim()) params.set('f[search]', search.trim())
      try {
        const result = await fetchAniLiberty(`/anime/catalog/releases?${params}`, { signal: controller.signal })
        const rows = Array.isArray(result.data) ? result.data : []
        const pagination = result.meta?.pagination || result.pagination || {}
        setAnimeList(rows.map(mapRelease))
        setPage(Number(pagination.current_page) || page)
        setPageCount(Number(pagination.total_pages) || 1)
        setStatus('ready')
      } catch (error) {
        if (error.name !== 'AbortError') setStatus('error')
      }
    }, search.trim() ? 350 : 0)
    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [page, retry, search, genre, format, season, year, animeStatus, sort])

  const visiblePages = useMemo(() => {
    if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1)
    if (page <= 4) return [1, 2, 3, 4, 5, '…', pageCount]
    if (page >= pageCount - 3) return [1, '…', pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount]
    return [1, '…', page - 1, page, page + 1, '… ', pageCount]
  }, [page, pageCount])

  const changeFilter = (setter) => (event) => { setter(event.target.value); setPage(1) }
  const clearFilters = () => {
    setGenre(''); setFormat(''); setSeason(''); setYear(''); setAnimeStatus(''); setSort('FRESH_AT_DESC'); setSearch(''); setPage(1)
  }
  const filtersApplied = Boolean(genre || format || season || year || animeStatus || search.trim())
  const goToPage = (nextPage) => {
    if (nextPage >= 1 && nextPage <= pageCount && nextPage !== page) { setPage(nextPage); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  }
  const toggleFavorite = (id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} to="/" aria-label="Hoshi — главная"><span className={styles.brandMark}><Star /></span><span>hoshi<span className={styles.brandDot}>.</span></span></Link>
        <nav className={styles.navigation} aria-label="Основная навигация"><Link to="/">Главная</Link><Link className={styles.navActive} to="/catalog" aria-current="page">Каталог</Link></nav>
        <label className={styles.searchBox}><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Найти аниме" aria-label="Найти аниме в каталоге" />{search && <button type="button" onClick={() => { setSearch(''); setPage(1) }} aria-label="Очистить поиск">×</button>}</label>
      </header>

      <div className={styles.content}>
        <section className={styles.intro} aria-labelledby="catalog-title"><div className={styles.introRow}><div><h1 id="catalog-title">Каталог<span>.</span></h1></div></div></section>
        <section className={styles.catalog} aria-label="Аниме в каталоге">
          <div className={styles.advancedFilters} aria-label="Фильтры каталога">
            <label className={styles.selectFilter}>Жанр<select value={genre} onChange={changeFilter(setGenre)}><option value="">Все жанры</option>{genres.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className={styles.selectFilter}>Формат<select value={format} onChange={changeFilter(setFormat)}>{FORMATS.map(([label, value]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className={styles.selectFilter}>Год<select value={year} onChange={changeFilter(setYear)}><option value="">Любой год</option>{Array.from({ length: new Date().getFullYear() - 1979 }, (_, index) => new Date().getFullYear() - index).map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label className={styles.selectFilter}>Сезон<select value={season} onChange={changeFilter(setSeason)}>{SEASONS.map(([label, value]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className={styles.selectFilter}>Статус<select value={animeStatus} onChange={changeFilter(setAnimeStatus)}>{STATUSES.map(([label, value]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className={styles.selectFilter}>Сортировка<select value={sort} onChange={changeFilter(setSort)}>{SORTS.map(([label, value]) => <option key={value} value={value}>{label}</option>)}</select></label>
            {filtersApplied && <button className={styles.resetFilters} type="button" onClick={clearFilters}>Сбросить</button>}
          </div>
          <div className={styles.toolbar}><span className={styles.resultCount}>{status === 'ready' ? `Страница ${page} · ${animeList.length} аниме` : 'Подбираем истории…'}</span></div>
          {status === 'error' && <div className={styles.message} role="status"><strong>Каталог пока не загрузился</strong><p>Проверь подключение и попробуй ещё раз.</p><button type="button" onClick={() => setRetry((current) => current + 1)}>Повторить</button></div>}
          {status === 'loading' && <div className={styles.loading} role="status"><span /> Загружаем аниме…</div>}
          {status === 'ready' && animeList.length > 0 && <div className={styles.grid}>{animeList.map((anime) => <article className={styles.card} key={anime.id}>
            <Link to={anime.detailsPath} state={{ release: anime.release }} className={`${styles.poster} ${anime.image ? styles.posterHasImage : ''}`} style={anime.image ? { backgroundImage: `url("${anime.image}")`, backgroundSize: 'cover', backgroundPosition: 'center 24%' } : undefined} aria-label={`Открыть: ${anime.title}`}>
              <span className={styles.posterTexture} /><span className={styles.posterGlyph} aria-hidden="true">✦</span><span className={styles.posterEyebrow}>{anime.genre}</span><span className={styles.posterTitle}>{anime.title}</span><span className={styles.posterBottom}>{anime.year}<i /> HOSHI SELECTION</span><span className={styles.posterPlay} aria-hidden="true">▶</span>
            </Link>
            <div className={styles.cardInfo}><div className={styles.cardHeading}><Link to={anime.detailsPath} state={{ release: anime.release }} className={styles.title}>{anime.title}</Link><span className={styles.rating}><span aria-hidden="true">✦</span> {anime.rating}</span></div><span className={styles.originalTitle}>{anime.originalTitle}</span><p>{anime.year}<span />{anime.episodes}<span />{anime.genre}</p><button type="button" className={`${styles.favoriteButton} ${favorites.includes(anime.id) ? styles.favoriteActive : ''}`} onClick={() => toggleFavorite(anime.id)} aria-pressed={favorites.includes(anime.id)} aria-label={favorites.includes(anime.id) ? `Убрать ${anime.title} из избранного` : `Добавить ${anime.title} в избранное`}><span aria-hidden="true">{favorites.includes(anime.id) ? '★' : '☆'}</span>{favorites.includes(anime.id) ? 'В избранном' : 'В избранное'}</button></div>
          </article>)}</div>}
          {status === 'ready' && animeList.length === 0 && <div className={styles.message}><strong>Пока ничего не нашлось</strong><p>Попробуй другое название или выбери другой жанр.</p><button type="button" onClick={clearFilters}>Сбросить фильтры</button></div>}
          {status === 'ready' && pageCount > 1 && <nav className={styles.pagination} aria-label="Страницы каталога"><button type="button" aria-label="Предыдущая страница" disabled={page <= 1} onClick={() => goToPage(page - 1)}>←</button>{visiblePages.map((item, index) => typeof item === 'number' ? <button type="button" key={`${item}-${index}`} className={item === page ? styles.pageActive : ''} aria-current={item === page ? 'page' : undefined} onClick={() => goToPage(item)}>{item}</button> : <span key={`${item}-${index}`} aria-hidden="true">…</span>)}<button type="button" aria-label="Следующая страница" disabled={page >= pageCount} onClick={() => goToPage(page + 1)}>→</button></nav>}
        </section>
        <footer className={styles.footer}><Link to="/">← На главную</Link><span>Собрано с любовью к историям <Star /></span><a href="#catalog-title">Наверх ↑</a></footer>
      </div>
    </main>
  )
}
