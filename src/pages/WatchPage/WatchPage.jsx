import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { fetchAniLiberty } from '../../api/aniliberty'
import { useAuth } from '../../auth/AuthContext'
import { getAnimeDetailsPath } from '../../utils/animeRoutes'
import styles from './WatchPage.module.css'

function textValue(value) {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (Array.isArray(value)) return value.map(textValue).filter(Boolean).join(', ')
  if (value && typeof value === 'object') return textValue(value.name || value.label || value.description || value.value || value.main)
  return ''
}

function releaseTitle(release) {
  return release?.name?.main || release?.name?.english || release?.name || release?.alias || 'Аниме'
}

function timeValue(value) {
  if (typeof value === 'number') return value
  if (typeof value !== 'string') return NaN
  const parts = value.split(':').map(Number)
  if (parts.some((part) => !Number.isFinite(part))) return NaN
  return parts.length === 1 ? parts[0] : parts.reduce((seconds, part) => seconds * 60 + part, 0)
}

function seasonBase(value) {
  return textValue(value).toLowerCase()
    .replace(/\b\d+(?:st|nd|rd|th)?\s+season\b|\bseason\s+\d+\b|\bсезон\s*\d+\b/gi, ' ')
    .replace(/\s+(?:part|часть)\s*(?:ii|iii|iv|v|\d+).*$/i, ' ')
    .replace(/\s+(?:ii|iii|iv|v|2|3|4|5)\s*$/i, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

function seasonLabel(release) {
  const names = [release?.name?.english, release?.name?.main, release?.name].map(textValue).filter(Boolean)
  for (const name of names) {
    const number = name.match(/\b(\d+)(?:st|nd|rd|th)?\s+season\b|\bseason\s*(\d+)\b|\bсезон\s*(\d+)\b|(?:\s|№)(\d+)\s*$/i)
    const value = number?.slice(1).find(Boolean)
    if (value) return `Сезон ${value}`
  }
  return ''
}

function imageFor(release) {
  const poster = release?.poster || {}
  const candidate = poster.optimized?.preview || poster.optimized?.thumbnail || poster.optimized?.src || poster.preview || poster.thumbnail || poster.src || poster.url
  const image = typeof candidate === 'string' ? candidate : candidate?.url || candidate?.src
  return image ? (image.startsWith('http') ? image : `https://anilibria.top${image.startsWith('/') ? '' : '/'}${image}`) : ''
}

function HlsVideo({ src, poster, title, opening, ending, quality, onQualityChange, options, onSourceError, onEnded, toolbar }) {
  const videoRef = useRef(null)
  const videoFrameRef = useRef(null)
  const hlsRef = useRef(null)
  const recoveryRef = useRef({ network: false, media: false })
  const handledRef = useRef(false)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [videoReady, setVideoReady] = useState(false)
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false)
  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return undefined
    recoveryRef.current = { network: false, media: false }
    handledRef.current = false
    setVideoReady(false)
    setError('')
    const handleFatal = () => {
      if (handledRef.current) return
      handledRef.current = true
      setError('Поток не запустился в этом качестве.')
      onSourceError?.()
    }
    video.crossOrigin = 'anonymous'
    if (video.canPlayType('application/vnd.apple.mpegurl')) video.src = src
    else if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: false, xhrSetup: (xhr) => { xhr.withCredentials = false } })
      hlsRef.current = hls
      hls.loadSource(src)
      hls.attachMedia(video)
      hls.on(Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}))
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !recoveryRef.current.network) {
          recoveryRef.current.network = true
          hls.startLoad()
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recoveryRef.current.media) {
          recoveryRef.current.media = true
          hls.recoverMediaError()
        } else {
          handleFatal()
        }
      })
    } else {
      video.src = src
      setError('В этом браузере не поддерживается HLS-видео.')
      handleFatal()
    }
    video.addEventListener('error', handleFatal)
    return () => { video.removeEventListener('error', handleFatal); hlsRef.current?.destroy(); hlsRef.current = null; video.pause(); video.removeAttribute('src'); video.load() }
  }, [src, attempt, onSourceError])
  const skip = (targetTime) => {
    const video = videoRef.current
    if (Number.isFinite(targetTime) && targetTime > 0 && video) {
      video.currentTime = targetTime
      setCurrentTime(targetTime)
      video.play().catch(() => {})
    }
  }
  const toggleFullscreen = () => {
    const frame = videoFrameRef.current
    const video = videoRef.current
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {})
      return
    }
    if (pseudoFullscreen) {
      setPseudoFullscreen(false)
      return
    }
    if (frame?.requestFullscreen) {
      frame.requestFullscreen().then(() => setPseudoFullscreen(false)).catch(() => setPseudoFullscreen(true))
      return
    }
    if (video?.webkitEnterFullscreen) video.webkitEnterFullscreen()
    else setPseudoFullscreen(true)
  }
  useEffect(() => {
    const exitPseudoFullscreen = (event) => {
      if (event.key === 'Escape') setPseudoFullscreen(false)
    }
    const clearPseudoFullscreen = () => setPseudoFullscreen(false)
    document.addEventListener('keydown', exitPseudoFullscreen)
    document.addEventListener('fullscreenchange', clearPseudoFullscreen)
    return () => {
      document.removeEventListener('keydown', exitPseudoFullscreen)
      document.removeEventListener('fullscreenchange', clearPseudoFullscreen)
    }
  }, [])
  const openingStart = timeValue(opening?.start ?? opening?.from ?? opening?.start_time)
  const openingStop = timeValue(opening?.stop ?? opening?.end ?? opening?.stop_time ?? opening?.end_time)
  const hasOpeningTiming = Number.isFinite(openingStop) && openingStop > 0
  const openingStartAt = Number.isFinite(openingStart) ? openingStart : 0
  const openingEndAt = hasOpeningTiming ? openingStop : 90
  const endingStart = timeValue(ending?.start ?? ending?.from ?? ending?.start_time)
  const endingStop = timeValue(ending?.stop ?? ending?.end ?? ending?.stop_time ?? ending?.end_time)
  const inOpening = currentTime >= openingStartAt && currentTime < openingEndAt
  const inEnding = Number.isFinite(endingStop) && endingStop > 0 && currentTime >= (Number.isFinite(endingStart) ? endingStart : 0) && currentTime < endingStop
  const skipTarget = inOpening ? openingEndAt : inEnding ? endingStop : null
  const skipLabel = inOpening ? 'Пропустить опенинг' : 'Пропустить эндинг'
  return <div className={styles.player}>
    <div className={`${styles.videoFrame} ${pseudoFullscreen ? styles.pseudoFullscreen : ''}`} ref={videoFrameRef}>
      <video ref={videoRef} controls playsInline preload="metadata" poster={poster || undefined} aria-label={title} onDoubleClick={toggleFullscreen} onCanPlay={() => setVideoReady(true)} onPlaying={() => setVideoReady(true)} onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)} onSeeking={(event) => setCurrentTime(event.currentTarget.currentTime)} onEnded={onEnded} />
      {!videoReady && !error && <div className={styles.playerSplash} aria-label="Hoshi загружает серию"><span>✦</span><strong>hoshi.</strong><small>ПРИЯТНОГО ПРОСМОТРА</small></div>}
      {toolbar && <div className={styles.videoOverlayControls}>{toolbar}
        {options.length > 1 && <label className={styles.qualityControl}>Качество<select aria-label="Качество" value={quality} onChange={(event) => onQualityChange(event.target.value)}>{options.map((option) => <option key={option.value} value={option.value}>{option.value}p</option>)}</select></label>}
        {skipTarget !== null && <button type="button" className={styles.skipButton} onClick={() => skip(skipTarget)}>{skipLabel}</button>}
      </div>}
      <span className={styles.videoTitle}>{title}</span>
    </div>
    {error && <div className={styles.playerError} role="status"><span>{error}</span><button type="button" onClick={() => { setError(''); setAttempt((current) => current + 1) }}>Попробовать снова</button></div>}
  </div>
}

export default function WatchPage() {
  const { releaseId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { user, openAuth } = useAuth()
  const [state, setState] = useState({ status: 'loading', release: null, episodes: [] })
  const [related, setRelated] = useState([])
  const [seasons, setSeasons] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [quality, setQuality] = useState('720')
  const [playbackError, setPlaybackError] = useState(false)
  const [watchStatus, setWatchStatus] = useState(() => window.localStorage.getItem(`hoshi:watch:${releaseId}`) || '')
  const [isFavorite, setIsFavorite] = useState(() => window.localStorage.getItem(`hoshi:favorite:${releaseId}`) === 'true')
  const [moreStatuses, setMoreStatuses] = useState(false)
  const [showAllTrending, setShowAllTrending] = useState(false)
  const [reviewSort, setReviewSort] = useState('new')

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading', release: null, episodes: [] })
    setWatchStatus(window.localStorage.getItem(`hoshi:watch:${releaseId}`) || '')
    setIsFavorite(window.localStorage.getItem(`hoshi:favorite:${releaseId}`) === 'true')
    setSeasons([])
    const query = new URLSearchParams({ include: 'episodes' })
    fetchAniLiberty(`/anime/releases/${encodeURIComponent(releaseId)}?${query}`, { signal: controller.signal })
      .then((result) => {
        const release = { ...(location.state?.release || {}), ...(result.data || result) }
        const detailPath = getAnimeDetailsPath(release)
        if (detailPath?.startsWith('/anime/')) {
          navigate(detailPath, { replace: true, state: { release } })
          return
        }
        const episodes = [...(release.episodes || [])].sort((a, b) => Number(a.ordinal) - Number(b.ordinal))
        setState({ status: 'ready', release, episodes })
        setActiveId(episodes[0]?.id || null)
        const nameValues = [release?.name?.main, release?.name?.english].map(textValue).filter(Boolean)
        const baseNames = [...new Set(nameValues.map(seasonBase).filter((name) => name.length > 2))]
        if (baseNames.length) {
          const seasonQuery = new URLSearchParams({ query: baseNames[0] })
          fetchAniLiberty(`/app/search/releases?${seasonQuery}`, { signal: controller.signal })
            .then((matches) => {
              const list = Array.isArray(matches) ? matches : matches.data || []
              const options = list.filter((item) => item?.id && baseNames.some((base) => [item?.name?.main, item?.name?.english].map(seasonBase).includes(base)))
              const unique = new Map(options.map((item) => [String(item.id), item]))
              if (!unique.has(String(release.id))) unique.set(String(release.id), release)
              setSeasons([...unique.values()].sort((a, b) => Number(seasonLabel(a).match(/\d+/)?.[0] || 1) - Number(seasonLabel(b).match(/\d+/)?.[0] || 1)))
            })
            .catch((error) => { if (error.name !== 'AbortError') setSeasons([release]) })
        } else setSeasons([release])
      })
      .catch((error) => { if (error.name !== 'AbortError') setState({ status: 'error', release: null, episodes: [] }) })
    const catalogQuery = new URLSearchParams({ page: '1', limit: '24', 'f[sorting]': 'RATING_DESC' })
    fetchAniLiberty(`/anime/catalog/releases?${catalogQuery}`, { signal: controller.signal })
      .then((result) => setRelated((result.data || []).filter((item) => String(item.id) !== String(releaseId))))
      .catch((error) => { if (error.name !== 'AbortError') setRelated([]) })
    return () => controller.abort()
  }, [releaseId, location.state, navigate])

  const activeEpisode = state.episodes.find((episode) => episode.id === activeId) || state.episodes[0]
  const options = useMemo(() => activeEpisode ? ['1080', '720', '480'].map((value) => ({ value, url: activeEpisode[`hls_${value}`] })).filter((item) => item.url) : [], [activeEpisode])
  const activeQuality = options.some((item) => item.value === quality) ? quality : options[0]?.value || quality
  const stream = options.find((item) => item.value === activeQuality)?.url
  const handleSourceError = useCallback(() => {
    const currentIndex = options.findIndex((option) => option.value === activeQuality)
    const fallback = options.slice(currentIndex + 1).find((option) => option.value !== activeQuality)
    if (fallback) setQuality(fallback.value)
    else setPlaybackError(true)
  }, [options, activeQuality])
  const release = state.release
  const title = releaseTitle(release)
  const poster = imageFor(release)
  const episodeTitle = activeEpisode?.name || `Серия ${activeEpisode?.ordinal || 1}`
  const episodeCount = state.episodes.length
  const episodeCountLabel = episodeCount % 10 === 1 && episodeCount % 100 !== 11 ? 'серия' : episodeCount % 10 >= 2 && episodeCount % 10 <= 4 && (episodeCount % 100 < 12 || episodeCount % 100 > 14) ? 'серии' : 'серий'
  const descriptionValue = release?.description || release?.synopsis
  const description = typeof descriptionValue === 'string' ? descriptionValue : descriptionValue?.main || descriptionValue?.text || descriptionValue?.description || ''
  const genres = (release?.genres || []).map((genre) => typeof genre === 'string' ? genre : genre?.name || genre?.description || genre?.value || '').filter(Boolean).slice(0, 6)
  const releaseType = textValue(release?.type) || 'Аниме'
  const rating = textValue(release?.mal?.rating || release?.rating?.average || release?.rating)
  const ageRating = textValue(release?.age_rating || release?.age_rating_label || release?.age_restriction)
  const runtime = textValue(release?.duration || release?.episode_duration)
  const releaseStatusRaw = textValue(release?.publish_status || release?.status || release?.publish_statuses)
  const releaseStatus = /ONGOING|AIRING/i.test(releaseStatusRaw) ? 'Выходит сейчас' : /NOT_ONGOING|COMPLETED|FINISHED/i.test(releaseStatusRaw) ? 'Завершён' : releaseStatusRaw
  const source = textValue(release?.source || release?.source_material)
  const studio = textValue(release?.studio || release?.studios)
  const dubbing = textValue(release?.members || release?.teams || release?.voiceover || release?.voice_actors) || 'AniLiberty'
  const metadata = [
    ['Год выхода', textValue(release?.year)],
    ['Время', runtime],
    ['Рейтинг аниме', rating ? `${rating} / 10` : ''],
    ['Жанр', genres.join(', ')],
    ['Статус', releaseStatus],
    ['Первоисточник', source],
    ['Студия', studio],
    ['Озвучка от', dubbing],
  ].filter(([, value]) => value)
  const setListStatus = (value) => {
    const next = watchStatus === value ? '' : value
    setWatchStatus(next)
    if (next) window.localStorage.setItem(`hoshi:watch:${releaseId}`, next)
    else window.localStorage.removeItem(`hoshi:watch:${releaseId}`)
  }
  const toggleFavorite = () => {
    const next = !isFavorite
    setIsFavorite(next)
    window.localStorage.setItem(`hoshi:favorite:${releaseId}`, String(next))
  }
  const selectEpisode = (episode) => {
    setActiveId(episode.id)
    setQuality('720')
    setPlaybackError(false)
  }
  const currentIndex = state.episodes.findIndex((episode) => episode.id === activeEpisode?.id)
  const nextEpisode = state.episodes[currentIndex + 1]
  const currentSeasonId = String(release?.id || releaseId)
  const watchToolbar = <>
    {seasons.length > 1 && <label className={styles.seasonSelect}><span className={styles.srOnly}>Выбрать сезон</span><select aria-label="Выбрать сезон" value={currentSeasonId} onChange={(event) => { const selected = seasons.find((season) => String(season.id) === event.target.value); if (selected) navigate(getAnimeDetailsPath(selected), { state: { release: selected } }) }}>{seasons.map((season) => <option key={season.id} value={season.id}>{seasonLabel(season) || 'Сезон 1'}</option>)}</select></label>}
    {seasons.length <= 1 && seasonLabel(release) && <span className={styles.seasonBadge}>{seasonLabel(release)}</span>}
    <label className={styles.episodeSelect}><span className={styles.srOnly}>Выбрать серию</span><select aria-label="Выбрать серию" value={activeEpisode?.id || ''} onChange={(event) => selectEpisode(state.episodes.find((episode) => String(episode.id) === event.target.value))}>{state.episodes.map((episode) => <option key={episode.id} value={episode.id}>{episode.ordinal} серия</option>)}</select></label>
    <button type="button" onClick={() => nextEpisode && selectEpisode(nextEpisode)} disabled={!nextEpisode}>Дальше <span>›</span></button>
    <span className={styles.dubBadge}>Озвучка · {dubbing}</span>
    {activeEpisode && ageRating && <span className={styles.ageInline}>{ageRating}</span>}
  </>

  return <main className={styles.page}>
    <header className={styles.header}><Link to="/" className={styles.brand}><span>✦</span>hoshi<span>.</span></Link><Link to="/catalog" className={styles.back}>← Каталог</Link></header>
    {state.status === 'loading' && <div className={styles.message}>Загружаем аниме и серии…</div>}
    {state.status === 'error' && <div className={styles.message}><h1>Не удалось загрузить аниме</h1><p>Попробуй ещё раз или вернись в каталог.</p><Link to="/catalog">Открыть каталог</Link></div>}
    {release && <div className={styles.content}>
      <nav className={styles.breadcrumb} aria-label="Навигационная цепочка"><Link to="/">Hoshi</Link><span>›</span><Link to="/catalog">Каталог</Link><span>›</span><span>{releaseType}</span><span>›</span><span>{title}</span></nav>
      <div className={styles.detailLayout}>
        <div className={styles.detailMain}>
        <section className={styles.detailsPanel}>
          <div className={styles.posterColumn}>
            <div className={styles.posterFrame}>
              {poster ? <img src={poster} alt={`Постер аниме ${title}`} /> : <div className={styles.posterFallback}>✦<span>HOSHI</span></div>}
              {episodeCount > 0 && <span className={styles.posterEpisodeCount}>{episodeCount} {episodeCountLabel.toUpperCase()}</span>}
              {ageRating && <span className={styles.ageBadge}>{ageRating}</span>}
            </div>
            <div className={styles.listActions}>
              <button type="button" className={watchStatus === 'watching' ? styles.listActive : ''} onClick={() => setListStatus('watching')}>Смотрю</button>
              <button type="button" className={watchStatus === 'completed' ? styles.listActive : ''} onClick={() => setListStatus('completed')}>Просмотрено</button>
              <button type="button" className={moreStatuses ? styles.listActive : ''} onClick={() => setMoreStatuses((value) => !value)} aria-expanded={moreStatuses}>···</button>
            </div>
            {moreStatuses && <div className={styles.moreStatuses}>{[['planned', 'Запланировано'], ['paused', 'Отложено'], ['dropped', 'Брошено']].map(([value, label]) => <button type="button" key={value} onClick={() => { setListStatus(value); setMoreStatuses(false) }}>{label}</button>)}</div>}
            <p className={styles.listNote}>{watchStatus ? 'Добавлено в твой список Hoshi' : 'Сохрани аниме в свой список'}</p>
          </div>
          <div className={styles.detailsBody}>
            <p className={styles.eyebrow}><span className={styles.liveDot} /> HOSHI · ANILIBERTY</p>
            <h1>{title}</h1>
            {release.name?.english && <p className={styles.altTitle}>{release.name.english}</p>}
            <dl className={styles.metadata}>{metadata.map(([label, value], index) => <div className={index % 2 === 0 ? styles.metadataTint : ''} key={label}><dt>{label}:</dt><dd>{label === 'Жанр' ? genres.map((genre) => <span className={styles.genreLink} key={genre}>{genre}</span>) : label === 'Статус' ? <span className={styles.statusPill}>{value}</span> : value}</dd></div>)}</dl>
            <div className={styles.detailActions}>
              <button className={styles.primaryAction} type="button" onClick={() => document.getElementById('watch')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>▶ Смотреть онлайн</button>
              <button className={`${styles.favoriteAction} ${isFavorite ? styles.favoriteOn : ''}`} type="button" onClick={toggleFavorite}>{isFavorite ? '♥ В избранном' : '♡ Добавить в избранное'}</button>
            </div>
          </div>
        </section>
        <section className={styles.description}><p className={styles.sectionTitle}><span>Описание</span> аниме</p><p className={styles.descriptionText}>{description || 'Описание этой истории пока не добавлено.'}</p></section>
        </div>
        <aside className={styles.topPanel}>
          <p className={styles.sideTitle}>Сейчас смотрят<span>.</span></p>
          <div className={styles.topList}>{related.slice(0, showAllTrending ? 10 : 5).map((item, index) => {
            const itemTitle = releaseTitle(item)
            return <Link className={styles.topItem} key={item.id || item.alias} to={getAnimeDetailsPath(item)} state={{ release: item }}><span className={styles.topRank}>{String(index + 1).padStart(2, '0')}</span><span className={styles.topPoster}>{imageFor(item) ? <img src={imageFor(item)} alt="" /> : '✦'}</span><span className={styles.topCopy}><strong>{itemTitle}</strong><small>{textValue(item.year)} · {textValue(item.type) || 'Аниме'}</small></span></Link>
          })}</div>
          {related.length > 5 && <button type="button" className={styles.topExpand} aria-expanded={showAllTrending} onClick={() => setShowAllTrending((value) => !value)}>{showAllTrending ? 'Свернуть' : 'Показать ещё 5'}</button>}
        </aside>
      </div>
      <section className={styles.watchSection} id="watch">
        <div className={styles.watchHeader}><div><p className={styles.eyebrow}>ПРИЯТНОГО ПРОСМОТРА</p><h2>{title}<span>.</span></h2></div><button className={styles.trailerButton} type="button" disabled={!release.trailer}>Трейлер</button></div>
        {activeEpisode && stream && !playbackError ? <HlsVideo key={`${activeEpisode.id}-${activeQuality}`} src={stream} poster={activeEpisode.preview?.optimized?.thumbnail || activeEpisode.preview?.thumbnail || ''} title={episodeTitle} opening={activeEpisode.opening} ending={activeEpisode.ending} quality={activeQuality} onQualityChange={(value) => { setPlaybackError(false); setQuality(value) }} options={options} onSourceError={handleSourceError} onEnded={() => { if (nextEpisode) selectEpisode(nextEpisode) }} toolbar={watchToolbar} />
          : activeEpisode ? <><div className={styles.watchToolbar}>{watchToolbar}</div><div className={styles.noStream}><span>✧</span><strong>{playbackError ? 'Не удалось запустить поток' : 'Поток этой серии пока недоступен'}</strong><p>Выбери другую серию или повтори попытку позже.</p>{playbackError && <button type="button" onClick={() => { setPlaybackError(false); setQuality('720') }}>Повторить</button>}</div></>
            : <div className={styles.noStream}><span>✧</span><strong>Серии пока не опубликованы</strong><p>Вернись позже, когда AniLiberty добавит выпуск.</p></div>}
      </section>
      <section className={styles.episodes}>
        <div className={styles.sectionHead}><div><p className={styles.eyebrow}>ВЫБЕРИ ЭПИЗОД</p><h2>Серии<span>.</span></h2></div><span>{state.episodes.length} В СПИСКЕ</span></div>
        {state.episodes.length > 0 && <div className={styles.episodeGrid}>{state.episodes.map((episode) => <button type="button" key={episode.id} className={`${styles.episode} ${activeEpisode?.id === episode.id ? styles.episodeActive : ''}`} onClick={() => selectEpisode(episode)} aria-pressed={activeEpisode?.id === episode.id}><span>{String(episode.ordinal).padStart(2, '0')}</span><strong>{episode.name || `Серия ${episode.ordinal}`}</strong><i>{activeEpisode?.id === episode.id ? '✓' : '▶'}</i></button>)}</div>}
      </section>
      <section className={styles.relatedSection}>
        <div className={styles.sectionHead}><div><p className={styles.eyebrow}>ЕЩЁ ОДНА ИСТОРИЯ</p><h2><span>Смотрите</span> также</h2></div><Link to="/catalog">Весь каталог ↗</Link></div>
        <div className={styles.relatedGrid}>{related.slice(0, 6).map((item) => <Link className={styles.relatedCard} key={item.id || item.alias} to={getAnimeDetailsPath(item)} state={{ release: item }}><span className={styles.relatedPoster}>{imageFor(item) ? <img src={imageFor(item)} alt={`Постер ${releaseTitle(item)}`} /> : <span>✦</span>}</span><strong>{releaseTitle(item)}</strong><small>{textValue(item.year)} · {textValue(item.type) || 'Аниме'}</small></Link>)}</div>
      </section>
      <section className={styles.communitySection}>
        <div className={styles.sectionHead}><div><p className={styles.eyebrow}>МНЕНИЯ ЗРИТЕЛЕЙ</p><h2><span>Рецензии</span> и отзывы</h2></div><button type="button" className={styles.communityButton} onClick={user ? () => openAuth() : openAuth}>✎ Написать отзыв</button></div>
        <div className={styles.emptyCommunity}>Рецензий пока нет. Расскажи первым, чем зацепило это аниме — или почему не понравилось.</div>
      </section>
      <section className={styles.communitySection}>
        <div className={styles.sectionHead}><div><p className={styles.eyebrow}>ОБСУЖДЕНИЕ</p><h2><span>Комментарии</span></h2></div><span className={styles.commentCount}>0</span></div>
        <button type="button" className={styles.loginNotice} onClick={openAuth}><span>✦</span> Чтобы оставить комментарий, <u>войдите</u> или зарегистрируйтесь.</button>
        <div className={styles.commentSort}><span>Сортировать:</span>{[['new', 'Сначала новые'], ['old', 'Сначала старые'], ['rating', 'По рейтингу']].map(([value, label]) => <button type="button" className={reviewSort === value ? styles.sortActive : ''} onClick={() => setReviewSort(value)} key={value}>{label}</button>)}</div>
        <div className={styles.emptyCommunity}>Пока нет комментариев. Будь первым, кто начнёт разговор.</div>
      </section>
      <footer className={styles.footer}><Link to="/catalog">← Вернуться к каталогу</Link><span>Собрано с любовью к историям ✦</span></footer>
    </div>}
  </main>
}
