import { useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import { Link, useLocation, useParams } from 'react-router-dom'
import { findAniLibertyRelease } from '../../api/aniliberty'
import { fetchTenrai } from '../../api/tenrai'
import { useAuth } from '../../auth/AuthContext'
import styles from './AnimeDetailPage.module.css'

const RUSSIAN_TITLES = {
  28851: 'Форма голоса',
  32281: 'Твоё имя',
  33352: 'Вайолет Эвергарден',
  54492: 'Монолог фармацевта',
  58514: 'Монолог фармацевта — второй сезон',
  59978: 'Провожающая в последний путь Фрирен — второй сезон',
  61987: 'Монолог фармацевта — третий сезон',
  52991: 'Провожающая в последний путь Фрирен',
}

const RUSSIAN_GENRES = {
  Action: 'Экшен', Adventure: 'Приключения', 'Award Winning': 'Награды', Drama: 'Драма', Fantasy: 'Фэнтези',
  Romance: 'Романтика', 'Sci-Fi': 'Фантастика', Mystery: 'Детектив', Comedy: 'Комедия', 'Slice of Life': 'Повседневность',
  Supernatural: 'Сверхъестественное', Suspense: 'Триллер', Horror: 'Ужасы', Sports: 'Спорт',
}

const RUSSIAN_SYNOPSIS = {
  28851: 'Сёя когда-то травил одноклассницу Сёко, которая не слышит. Повзрослев, он пытается извиниться и заново учится находить общий язык с людьми.',
  32281: 'Школьники Таки и Мицуха неожиданно начинают меняться телами. Их странная связь превращается в поиски, которые пересекают расстояние и время.',
  33352: 'Бывшая солдатка Вайолет пишет письма, помогая людям выразить чувства. Параллельно она пытается понять последние слова человека, которого любила.',
  58514: 'Маомао продолжает работать при императорском дворе. Новые тайны дворца, придворные интриги и непростые отношения с Жэньши ждут её в продолжении истории.',
  52991: 'После победы над Королём демонов эльфийка Фрирен вновь отправляется в путь. Встречи со старыми друзьями помогают ей понять, как много значили для неё годы, проведённые вместе.',
  52299: 'Сон Джину — слабейший охотник в мире, пока таинственное задание не даёт ему возможность становиться сильнее после каждой битвы.',
  57334: 'Момо верит в призраков, а Окарун — в пришельцев. После спора о сверхъестественном оба оказываются втянуты в невероятную череду встреч.',
}

function safeExternalUrl(value) {
  try {
    const url = new URL(value?.startsWith('//') ? `https:${value}` : value)
    if (url.protocol === 'http:' && (url.hostname === 'crunchyroll.com' || url.hostname.endsWith('.crunchyroll.com'))) {
      url.protocol = 'https:'
    }
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function safeStreamUrl(value) {
  try {
    const url = new URL(value?.startsWith('//') ? `https:${value}` : value)
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function imageFor(item) {
  return item?.images?.webp?.large_image_url || item?.images?.jpg?.large_image_url || item?.images?.webp?.image_url || item?.images?.jpg?.image_url || ''
}

function titleFor(anime, id) {
  return RUSSIAN_TITLES[id] || anime?.title_english || anime?.title || anime?.name || 'Аниме'
}

function formatCount(value) {
  return Number(value || 0).toLocaleString('ru-RU')
}

function pickTrailer(anime, videos) {
  const choices = [anime?.trailer, ...(videos?.promo || []).map((item) => item.trailer)]
  return choices.find((video) => video?.youtube_id && /^[\w-]{11}$/.test(video.youtube_id) && video.embeddable !== false) || null
}

function CharacterPhoto({ src, alt, className, fallbackClassName }) {
  const [failed, setFailed] = useState(false)

  return (
    <>
      {src && !failed
        ? <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
        : <span className={fallbackClassName} aria-hidden="true">✧</span>}
    </>
  )
}

function StarIcon({ size = 17 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.45 1.08 6.28L12 17.16l-5.63 2.97 1.08-6.28L2.9 9.4l6.3-.92L12 2.8Z" /></svg>
}

function HlsPlayer({ src, poster, title, opening, ending, qualityOptions, quality, onQualityChange }) {
  const videoRef = useRef(null)
  const recoveryRef = useRef({ network: false, media: false })
  const handledRef = useRef(false)
  const [streamError, setStreamError] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return undefined
    setStreamError(false)
    recoveryRef.current = { network: false, media: false }
    handledRef.current = false
    let hls = null

    const handleFatal = () => {
      if (handledRef.current) return
      handledRef.current = true
      const fallback = qualityOptions
        .filter((option) => Number(option.value) < Number(quality))
        .sort((a, b) => Number(b.value) - Number(a.value))[0]

      if (fallback) onQualityChange(fallback.value)
      else setStreamError(true)
    }
    const handleVideoError = () => handleFatal()
    video.crossOrigin = 'anonymous'

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src
      video.play().catch(() => {})
    } else if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: false, xhrSetup: (xhr) => { xhr.withCredentials = false } })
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
      queueMicrotask(handleFatal)
    }

    video.addEventListener('error', handleVideoError)
    return () => {
      video.removeEventListener('error', handleVideoError)
      hls?.destroy()
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [src, quality, qualityOptions, onQualityChange])

  const skipTo = (time) => {
    if (Number.isFinite(Number(time))) videoRef.current.currentTime = Number(time)
  }

  return (
    <div className={styles.playerWrap}>
      <div className={styles.playerFrame}>
        <video ref={videoRef} controls playsInline autoPlay poster={poster || undefined} aria-label={title} />
      </div>
      <div className={styles.playerTools}>
        <label>Качество
          <select value={quality} onChange={(event) => onQualityChange(event.target.value)}>
            {qualityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        {opening?.stop != null && <button type="button" onClick={() => skipTo(opening.stop)}>Пропустить опенинг</button>}
        {ending?.stop != null && <button type="button" onClick={() => skipTo(ending.stop)}>Пропустить эндинг</button>}
      </div>
      {streamError && <p className={styles.streamError}>Поток не загрузился. Выбери другое качество или открой внешнюю площадку.</p>}
    </div>
  )
}

function AnimeDetailPage() {
  const { animeId } = useParams()
  const location = useLocation()
  const { user, openAuth, logout } = useAuth()
  const [state, setState] = useState({ status: 'loading', anime: null, characters: [], episodes: [], videos: [], providers: [] })
  const [aniLiberty, setAniLiberty] = useState({ status: 'loading', release: null, episodes: [] })
  const [activeEpisode, setActiveEpisode] = useState(null)
  const [activeAniEpisode, setActiveAniEpisode] = useState(null)
  const [quality, setQuality] = useState('480')
  const [episodePage, setEpisodePage] = useState(1)
  const [hasMoreEpisodes, setHasMoreEpisodes] = useState(false)
  const [isLoadingMoreEpisodes, setIsLoadingMoreEpisodes] = useState(false)
  const [episodeLoadError, setEpisodeLoadError] = useState(false)
  const episodeMoreController = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    episodeMoreController.current?.abort()
    setEpisodePage(1)
    setHasMoreEpisodes(false)
    setIsLoadingMoreEpisodes(false)
    setEpisodeLoadError(false)
    setState({ status: 'loading', anime: null, characters: [], episodes: [], videos: [], providers: [] })
    setAniLiberty({ status: 'loading', release: null, episodes: [] })
    setActiveAniEpisode(null)
    setQuality('480')

    Promise.allSettled([
      fetchTenrai(`/anime/${animeId}/full?sfw-strict=true`, { signal: controller.signal }),
      fetchTenrai(`/anime/${animeId}`, { signal: controller.signal }),
      fetchTenrai(`/anime/${animeId}/characters`, { signal: controller.signal }),
      fetchTenrai(`/anime/${animeId}/episodes?limit=100&page=1`, { signal: controller.signal }),
      fetchTenrai(`/anime/${animeId}/videos`, { signal: controller.signal }),
      fetchTenrai(`/anime/${animeId}/streaming`, { signal: controller.signal }),
    ]).then(([fullResult, basicResult, characterResult, episodeResult, videoResult, providerResult]) => {
      if (controller.signal.aborted) return
      const animeResult = fullResult.status === 'fulfilled' ? fullResult : basicResult
      if (animeResult.status !== 'fulfilled') {
        setState({ status: 'error', anime: null, characters: [], episodes: [], videos: [], providers: [] })
        return
      }
      const anime = animeResult.value.data || animeResult.value
      const characters = characterResult.status === 'fulfilled' ? characterResult.value.data || [] : []
      const episodeResponse = episodeResult.status === 'fulfilled' ? episodeResult.value : null
      const episodes = episodeResponse?.data || []
      const videos = videoResult.status === 'fulfilled' ? videoResult.value.data || [] : []
      const providers = anime.streaming?.length ? anime.streaming : providerResult.status === 'fulfilled' ? providerResult.value.data || [] : []
      const sortedEpisodes = [...episodes].sort((a, b) => (a.mal_id || 0) - (b.mal_id || 0))
      setState({ status: 'ready', anime, characters, episodes: sortedEpisodes, videos, providers })
      setEpisodePage(Number(episodeResponse?.pagination?.current_page) || 1)
      setHasMoreEpisodes(Boolean(episodeResponse?.pagination?.has_next_page))
      setActiveEpisode(sortedEpisodes[0] || null)

      findAniLibertyRelease(animeId, [RUSSIAN_TITLES[animeId], anime.title_english, anime.title], { signal: controller.signal })
        .then(({ release, episodes: aniEpisodes }) => {
          if (controller.signal.aborted) return
          setAniLiberty({ status: aniEpisodes.length ? 'ready' : 'empty', release, episodes: aniEpisodes })
          setActiveAniEpisode(aniEpisodes[0] || null)
        })
        .catch((error) => {
          if (!controller.signal.aborted && error.name !== 'AbortError') {
            setAniLiberty({ status: 'error', release: null, episodes: [] })
          }
        })
    }).catch(() => {
      if (!controller.signal.aborted) setState({ status: 'error', anime: null, characters: [], episodes: [], videos: [], providers: [] })
    })

    return () => {
      controller.abort()
      episodeMoreController.current?.abort()
    }
  }, [animeId])

  useEffect(() => {
    if (location.hash !== '#watch' || state.status !== 'ready') return
    window.requestAnimationFrame(() => document.getElementById('watch')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }, [location.hash, state.status, aniLiberty.status])

  const loadMoreEpisodes = async () => {
    if (!hasMoreEpisodes || isLoadingMoreEpisodes) return
    const controller = new AbortController()
    episodeMoreController.current?.abort()
    episodeMoreController.current = controller
    const nextPage = episodePage + 1
    setIsLoadingMoreEpisodes(true)
    setEpisodeLoadError(false)

    try {
      const result = await fetchTenrai(`/anime/${animeId}/episodes?limit=100&page=${nextPage}`, { signal: controller.signal })
      const nextEpisodes = result.data || []
      setState((current) => {
        const knownIds = new Set(current.episodes.map((episode) => episode.mal_id))
        const combined = [...current.episodes, ...nextEpisodes.filter((episode) => !knownIds.has(episode.mal_id))]
        return { ...current, episodes: combined }
      })
      setEpisodePage(Number(result.pagination?.current_page) || nextPage)
      setHasMoreEpisodes(Boolean(result.pagination?.has_next_page))
    } catch (error) {
      if (error.name !== 'AbortError') setEpisodeLoadError(true)
    } finally {
      if (episodeMoreController.current === controller) {
        episodeMoreController.current = null
        setIsLoadingMoreEpisodes(false)
      }
    }
  }

  const anime = state.anime
  const title = anime ? titleFor(anime, animeId) : 'Аниме'
  const relatedSeasons = (anime?.relations || []).flatMap((relation) => {
    if (relation.relation !== 'Prequel' && relation.relation !== 'Sequel') return []
    return (relation.entry || [])
      .filter((entry) => entry.type === 'anime' && ['TV', 'ONA'].includes(entry.media_type))
      .map((entry) => ({ ...entry, relation: relation.relation }))
  })
  const seasonEntries = [
    ...relatedSeasons.filter((entry) => entry.relation === 'Prequel'),
    { mal_id: Number(animeId), name: title, images: anime?.images, current: true },
    ...relatedSeasons.filter((entry) => entry.relation === 'Sequel'),
  ]
  const seasonNumber = Math.max(1, seasonEntries.findIndex((season) => season.current) + 1)
  const genres = (anime?.genres || []).map((genre) => ({ ...genre, name: RUSSIAN_GENRES[genre.name] || genre.name }))
  const synopsis = RUSSIAN_SYNOPSIS[animeId] || anime?.synopsis || 'Описание для этой истории пока не добавлено.'
  const image = imageFor(anime)
  const characters = useMemo(() => [...state.characters].sort((a, b) => {
    if (a.role === b.role) return 0
    return a.role === 'Main' ? -1 : 1
  }), [state.characters])
  const mainCharacters = characters.filter((item) => item.role === 'Main')
  const titleTokens = `${anime?.title || ''} ${anime?.title_english || ''} ${anime?.title_japanese || ''}`.toLocaleLowerCase()
  const featuredCharacter = mainCharacters.find((item) => titleTokens.includes(item.character?.name?.toLocaleLowerCase() || '\u0000')) || mainCharacters[0]
  const featuredCharacterImage = imageFor(featuredCharacter?.character)
  const trailer = anime ? pickTrailer(anime, state.videos) : null
  const providers = state.providers.filter((provider) => safeExternalUrl(provider.url))
  const watchProvider = providers[0]
  const activeEpisodeImage = imageFor(activeEpisode)
  const watchEpisodes = aniLiberty.episodes.length ? aniLiberty.episodes : state.episodes
  const qualityOptions = useMemo(() => activeAniEpisode
    ? ['1080', '720', '480'].map((value) => ({ value, label: `${value}p`, url: safeStreamUrl(activeAniEpisode[`hls_${value}`]) })).filter((item) => item.url)
    : [], [activeAniEpisode])
  const activeQuality = qualityOptions.some((item) => item.value === quality) ? quality : qualityOptions[0]?.value || quality
  const streamUrl = qualityOptions.find((item) => item.value === activeQuality)?.url || null
  const activeEpisodeNumber = activeAniEpisode?.ordinal ?? activeEpisode?.mal_id ?? 1
  const activeEpisodeTitle = activeAniEpisode?.name || activeEpisode?.title || activeEpisode?.episode || `Серия ${activeEpisodeNumber}`
  const episodePreview = activeAniEpisode?.preview?.thumbnail?.url || activeAniEpisode?.preview?.optimized?.thumbnail?.url || activeEpisodeImage
  const year = anime?.year || anime?.aired?.prop?.from?.year
  const episodeCount = anime?.episodes ? `${anime.episodes} серий` : anime?.type === 'Movie' ? 'Полнометражный фильм' : 'Выходит'

  return (
    <main className={styles.page}>
      <div className={styles.stars} aria-hidden="true" />
      <header className={styles.topbar}>
        <Link to="/" className={styles.brand}><span className={styles.brandStar}>✦</span>hoshi<span>.</span></Link>
        <div className={styles.topbarActions}>
          <button className={styles.accountButton} type="button" onClick={user ? logout : openAuth}>{user ? 'Выйти' : 'Войти'}</button>
          <Link to="/catalog" className={styles.backLink}><span>←</span> Назад в каталог</Link>
        </div>
      </header>

      {state.status === 'loading' && <div className={styles.stateCard}><span className={styles.loader} /><p>Собираем историю из звёзд…</p></div>}
      {state.status === 'error' && <div className={styles.stateCard}><span className={styles.stateIcon}>✧</span><h1>Не удалось загрузить аниме</h1><p>Проверь соединение и попробуй ещё раз.</p><button onClick={() => window.location.reload()}>Повторить</button><Link to="/catalog">Вернуться в каталог</Link></div>}

      {anime && (
        <>
          <section className={styles.hero}>
            {image && <div className={styles.heroImage} style={{ backgroundImage: `url("${image}")` }} />}
            <div className={styles.heroShade} />
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>ИСТОРИЯ HOSHI <span>✦</span> {year || 'МИР АНИМЕ'}</p>
              <h1>{title}</h1>
              {anime.title_english && anime.title_english !== title && <p className={styles.originalTitle}>{anime.title_english}</p>}
              <div className={styles.genres}>{genres.slice(0, 4).map((genre) => <span key={genre.mal_id || genre.name}>{genre.name}</span>)}</div>
              <p className={styles.synopsis}>{synopsis}</p>
              <div className={styles.heroActions}>
                <a className={styles.primaryAction} href="#seasons">Выбрать сезон <span>↓</span></a>
                {trailer && <a className={styles.secondaryAction} href="#trailer">Смотреть трейлер <span>▷</span></a>}
              </div>
            </div>
            <div className={styles.heroMark} lang="ja">星の旅</div>
          </section>

          <div className={styles.content}>
            <section className={styles.stats} aria-label="Оценки и информация">
              <div className={`${styles.stat} ${styles.score}`}><span className={styles.statLabel}>ОЦЕНКА ЗРИТЕЛЕЙ</span><strong><StarIcon /> {anime.score ? Number(anime.score).toFixed(2) : '—'}</strong><span className={styles.statFoot}>{formatCount(anime.scored_by)} голосов</span></div>
              <div className={styles.stat}><span className={styles.statLabel}>МЕСТО В РЕЙТИНГЕ</span><strong>#{anime.rank || '—'}</strong><span className={styles.statFoot}>по оценкам зрителей</span></div>
              <div className={styles.stat}><span className={styles.statLabel}>ПОПУЛЯРНОСТЬ</span><strong>#{anime.popularity || '—'}</strong><span className={styles.statFoot}>{formatCount(anime.members)} зрителей следят</span></div>
              <div className={styles.stat}><span className={styles.statLabel}>ФОРМАТ</span><strong>{anime.type || 'Аниме'}</strong><span className={styles.statFoot}>{episodeCount}{year ? ` · ${year}` : ''}</span></div>
            </section>

            <section className={styles.seasonsSection} id="seasons">
              <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>ПОРЯДОК ПРОСМОТРА</p><h2>Сезоны<span>.</span></h2></div><span>{seasonEntries.length} {seasonEntries.length === 1 ? 'СЕЗОН' : 'СЕЗОНА В ИСТОРИИ'}</span></div>
              <div className={styles.seasonGrid}>{seasonEntries.map((season, index) => {
                const seasonImage = imageFor(season)
                const seasonTitle = season.current ? title : titleFor(season, season.mal_id)
                const contents = <>
                  <span className={styles.seasonImage} style={seasonImage ? { backgroundImage: `linear-gradient(0deg, #061526dd, transparent 76%), url("${seasonImage}")` } : undefined} />
                  <span className={styles.seasonCopy}><span>{season.current ? 'СЕЙЧАС ОТКРЫТ' : season.relation === 'Prequel' ? 'ПРЕДЫДУЩИЙ' : 'СЛЕДУЮЩИЙ'} · СЕЗОН {index + 1}</span><strong>{seasonTitle}</strong></span>
                  <span className={styles.seasonArrow}>{season.current ? '✓' : '→'}</span>
                </>
                return season.current
                  ? <div key={season.mal_id} className={`${styles.seasonCard} ${styles.seasonActive}`} aria-current="page">{contents}</div>
                  : <Link key={season.mal_id} className={styles.seasonCard} to={`/anime/${season.mal_id}`}>{contents}</Link>
              })}</div>
            </section>

            <section className={styles.watchSection} id="watch">
              <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>ПОЛНАЯ ИСТОРИЯ · СЕЗОН {seasonNumber}</p><h2>Смотреть серию<span>.</span></h2></div><span>{watchEpisodes.length} СЕРИЙ</span></div>
              <div className={styles.watchPanel}>
                <div className={styles.watchMedia}>
                  {streamUrl
                    ? <HlsPlayer src={streamUrl} poster={episodePreview} title={activeEpisodeTitle} opening={activeAniEpisode?.opening} ending={activeAniEpisode?.ending} qualityOptions={qualityOptions} quality={activeQuality} onQualityChange={setQuality} />
                    : <div className={styles.watchScreen} style={activeEpisodeImage ? { backgroundImage: `linear-gradient(0deg, rgba(4, 14, 25, .84), rgba(4, 14, 25, .12)), url("${activeEpisodeImage}")` } : undefined}>
                      <span className={styles.watchScreenTag}>СЕЗОН {seasonNumber} · HOSHI</span>
                      <span className={styles.watchEpisodeNumber}>СЕРИЯ {String(activeEpisodeNumber).padStart(2, '0')}</span>
                      {aniLiberty.status === 'loading' ? <span className={styles.watchUnavailable}>Ищем серию для просмотра…</span>
                        : watchProvider ? <a className={styles.watchPlayButton} href={safeExternalUrl(watchProvider.url)} target="_blank" rel="noopener noreferrer"><span>▶</span> Смотреть на {watchProvider.name}</a>
                          : aniLiberty.release?.external_player ? <a className={styles.watchPlayButton} href={safeExternalUrl(aniLiberty.release.external_player)} target="_blank" rel="noopener noreferrer"><span>▶</span> Открыть внешний плеер</a>
                            : <span className={styles.watchUnavailable}>Для этого аниме пока нет потока</span>}
                    </div>}
                </div>
                <div className={styles.watchDetails}>
                  <p className={styles.eyebrow}>СЕРИЯ {String(activeEpisodeNumber).padStart(2, '0')}</p>
                  <h3>{activeEpisodeTitle}</h3>
                  <p>{aniLiberty.release?.name?.main || 'Выбери серию из списка ниже.'}</p>
                  {aniLiberty.release && <span className={styles.watchProviderLabel}>РУССКАЯ ОЗВУЧКА · ANILIBERTY</span>}
                </div>
              </div>
            </section>

            <section className={styles.section} id="episodes">
              <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>СЕЗОН {seasonNumber} · ВЫБЕРИ ЭПИЗОД</p><h2>Серии<span>.</span></h2></div><span>{watchEpisodes.length ? `${watchEpisodes.length} В СПИСКЕ` : episodeCount.toUpperCase()}</span></div>
              {activeAniEpisode && <p className={styles.activeEpisode}>Выбрана серия {activeEpisodeNumber}: {activeEpisodeTitle}</p>}
              {aniLiberty.status === 'loading' && !watchEpisodes.length ? <p className={styles.emptyNote}>Загружаем серии для просмотра…</p>
                : watchEpisodes.length ? <div className={styles.episodeGrid}>{watchEpisodes.map((episode) => {
                  const isAniEpisode = Boolean(episode.id)
                  const episodeNumber = episode.ordinal ?? episode.mal_id ?? 1
                  const selected = isAniEpisode ? activeAniEpisode?.id === episode.id : activeEpisode?.mal_id === episode.mal_id
                  return <button key={episode.id || episode.mal_id} className={`${styles.episodeButton} ${selected ? styles.episodeActive : ''}`} onClick={() => isAniEpisode ? setActiveAniEpisode(episode) : setActiveEpisode(episode)} aria-label={`Выбрать серию ${episodeNumber}`} aria-pressed={selected}><span className={styles.episodeNo}>{String(episodeNumber).padStart(2, '0')}</span><span className={styles.episodeName}>{episode.name || episode.title || episode.episode || `Серия ${episodeNumber}`}</span><span className={styles.episodeArrow}>{selected ? '✓' : '+'}</span></button>
                })}</div> : <p className={styles.emptyNote}>Список серий для этого сезона пока не опубликован.</p>}
              {(hasMoreEpisodes || episodeLoadError) && <button className={styles.episodeMoreButton} onClick={loadMoreEpisodes} disabled={isLoadingMoreEpisodes}>{isLoadingMoreEpisodes ? 'Загружаем серии…' : episodeLoadError ? 'Повторить загрузку серий' : 'Показать следующие серии'}<span>↓</span></button>}
              <p className={styles.episodeNote}>Если поток AniLiberty доступен, серия откроется прямо на этой странице.</p>
            </section>

            <div className={styles.columns}>
              <div className={styles.mainColumn}>
                {featuredCharacter && <section className={styles.featuredCharacter}>
                  <div className={styles.featuredImage}>
                    <CharacterPhoto key={featuredCharacterImage || featuredCharacter.character?.mal_id} src={featuredCharacterImage} alt={featuredCharacter.character?.name || 'Главный персонаж'} className={styles.featuredPhoto} fallbackClassName={styles.featuredFallback} />
                  </div>
                  <div className={styles.featuredCopy}><p className={styles.eyebrow}>ГЛАВНЫЙ ПЕРСОНАЖ <span>✦</span></p><h2>{featuredCharacter.character?.name || 'Главный герой'}</h2><p>{featuredCharacter.character?.name_kanji || 'Один из главных персонажей этой истории.'}</p></div>
                  <span className={styles.roleBadge}>MAIN CAST</span>
                </section>}

                <section className={styles.section}>
                  <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>ТЕ, КТО ДЕЛАЮТ ИСТОРИЮ</p><h2>Персонажи<span>.</span></h2></div><span>{characters.length.toString().padStart(2, '0')} ГЕРОЕВ</span></div>
                  {characters.length ? <div className={styles.characterGrid}>{characters.slice(0, 12).map((item) => {
                    const character = item.character || {}
                    const voice = item.voice_actors?.find((actor) => actor.language === 'Japanese') || item.voice_actors?.[0]
                    const portrait = imageFor(character)
                    return <article className={styles.characterCard} key={`${character.mal_id}-${item.role}`}>
                      <div className={styles.characterImage}><CharacterPhoto key={portrait || character.mal_id} src={portrait} alt={character.name || 'Персонаж'} className={styles.characterPhoto} fallbackClassName={styles.characterFallback} /><span className={styles.characterRole}>{item.role === 'Main' ? 'ГЛАВНЫЙ' : 'ПЕРСОНАЖ'}</span></div>
                      <div className={styles.characterInfo}><h3>{character.name || 'Без имени'}</h3>{voice?.person?.name && <p>Сэйю · {voice.person.name}</p>}</div>
                    </article>
                  })}</div> : <p className={styles.emptyNote}>Данные о персонажах для этого тайтла пока не указаны.</p>}
                </section>

                {trailer && <section className={styles.section} id="trailer">
                  <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>ПОЙМАТЬ НАСТРОЕНИЕ</p><h2>Трейлер<span>.</span></h2></div><span>ОФИЦИАЛЬНОЕ ВИДЕО</span></div>
                  <div className={styles.trailer}><iframe src={`https://www.youtube-nocookie.com/embed/${trailer.youtube_id}?hl=ru&cc_lang_pref=ru&cc_load_policy=1`} title={`Трейлер: ${title}`} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div>
                  <p className={styles.captionNote}>Запрошены русские субтитры. Они появятся, если доступны у этого видео.</p>
                </section>}

              </div>

              <aside className={styles.sideColumn}>
                <section className={styles.infoCard}><p className={styles.eyebrow}>О ТАЙТЛЕ</p><h2>Коротко<span>.</span></h2><dl>
                  <div><dt>Название</dt><dd>{anime.title_japanese || anime.title}</dd></div>
                  <div><dt>Студия</dt><dd>{anime.studios?.map((studio) => studio.name).join(', ') || '—'}</dd></div>
                  <div><dt>Сезон</dt><dd>{anime.season && year ? `${anime.season} ${year}` : year || '—'}</dd></div>
                  <div><dt>Статус</dt><dd>{anime.status || '—'}</dd></div>
                  <div><dt>Избранное</dt><dd>{formatCount(anime.favorites)}</dd></div>
                </dl></section>
                <section className={styles.providersCard}><p className={styles.eyebrow}>СМОТРЕТЬ ЛЕГАЛЬНО</p><h2>Площадки<span>.</span></h2>
                  {providers.length ? <div className={styles.providerList}>{providers.map((provider) => <a key={`${provider.name}-${provider.url}`} href={safeExternalUrl(provider.url)} target="_blank" rel="noopener noreferrer">{provider.name}<span>↗</span></a>)}</div> : <p className={styles.emptyNote}>Ссылки на площадки для этого тайтла не указаны.</p>}
                  {providers.length > 0 && <p className={styles.regionNote}>Каталог площадок может отличаться в зависимости от региона.</p>}
                </section>
              </aside>
            </div>

            <footer className={styles.footer}><Link to="/">hoshi<span>.</span></Link><span>Собрано с любовью к историям ✦</span><Link to="/">К КАТАЛОГУ ↑</Link></footer>
          </div>
        </>
      )}
    </main>
  )
}

export default AnimeDetailPage
