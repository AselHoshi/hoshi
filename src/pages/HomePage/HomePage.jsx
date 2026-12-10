import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './HomePage.module.css'
import { fetchTenrai } from '../../api/tenrai'

const fallbackAnime = [
  {
    id: '52991',
    title: 'Провожающая в последний путь Фрирен',
    altTitle: 'Frieren: Beyond Journey’s End',
    year: '2023',
    episodes: '28 серий',
    rating: '9.8',
    genre: 'Приключения',
    genres: ['Приключения', 'Фэнтези'],
    art: 'frieren',
    artLabel: '旅',
    synopsis: 'Эльфийская волшебница Фрирен отправляется в новое путешествие, чтобы лучше понять людей, которые однажды стали ей близки.',
  },
  {
    id: '33352',
    title: 'Вайолет Эвергарден',
    altTitle: 'Violet Evergarden',
    year: '2018',
    episodes: '13 серий',
    rating: '9.6',
    genre: 'Драма',
    genres: ['Драма', 'Романтика'],
    art: 'violet',
    artLabel: '手紙',
    synopsis: 'Вайолет учится читать чувства других людей, превращая их невысказанные слова в письма, которые находят дорогу к сердцу.',
  },
  {
    id: '32281',
    title: 'Твоё имя',
    altTitle: 'Your Name.',
    year: '2016',
    episodes: 'Фильм',
    rating: '9.5',
    genre: 'Романтика',
    genres: ['Романтика', 'Фэнтези'],
    art: 'yourName',
    artLabel: '君の名',
    synopsis: 'Два незнакомца просыпаются в телах друг друга и пытаются найти путь сквозь расстояние, время и память.',
  },
  {
    id: '52299',
    title: 'Поднятие уровня в одиночку',
    altTitle: 'Solo Leveling',
    year: '2024',
    episodes: '12 серий',
    rating: '9.2',
    genre: 'Экшен',
    genres: ['Экшен', 'Фэнтези'],
    art: 'solo',
    artLabel: '影',
    synopsis: 'После таинственного пробуждения охотник Сон Джину получает шанс стать сильнее с каждым новым испытанием.',
  },
  {
    id: '57334',
    title: 'Дандадан',
    altTitle: 'DAN DA DAN',
    year: '2024',
    episodes: '12 серий',
    rating: '9.1',
    genre: 'Фантастика',
    genres: ['Фантастика', 'Экшен'],
    art: 'dandadan',
    artLabel: '幽霊',
    synopsis: 'Инопланетяне, призраки и школьная дружба сталкиваются в безумном приключении двух неразлучных спорщиков.',
  },
  {
    id: '28851',
    title: 'Форма голоса',
    altTitle: 'A Silent Voice',
    year: '2016',
    episodes: 'Фильм',
    rating: '9.4',
    genre: 'Драма',
    genres: ['Драма', 'Романтика'],
    art: 'voice',
    artLabel: '声',
    synopsis: 'Повзрослев, Сёя пытается загладить ошибки прошлого и заново научиться слышать тех, кто рядом.',
  },
]

const filters = ['Все', 'Приключения', 'Фэнтези', 'Романтика', 'Драма', 'Экшен', 'Фантастика']
const GENRE_IDS = { Приключения: 2, Фэнтези: 10, Романтика: 22, Драма: 8, Экшен: 1, Фантастика: 24 }
const GENRE_LABELS = {
  Action: 'Экшен', Adventure: 'Приключения', 'Award Winning': 'Награды', Drama: 'Драма', Fantasy: 'Фэнтези',
  Romance: 'Романтика', 'Sci-Fi': 'Фантастика', Mystery: 'Детектив', Comedy: 'Комедия', 'Slice of Life': 'Повседневность',
  Supernatural: 'Сверхъестественное', Suspense: 'Триллер', Horror: 'Ужасы', Sports: 'Спорт',
}
const ART_STYLES = ['frieren', 'violet', 'yourName', 'solo', 'dandadan', 'voice']
const ART_LABELS = ['旅', '星', '君の名', '影', '幽霊', '声']
const RUSSIAN_TITLES = {
  28851: 'Форма голоса',
  32281: 'Твоё имя',
  33352: 'Вайолет Эвергарден',
  52991: 'Провожающая в последний путь Фрирен',
}
const RUSSIAN_SYNOPSIS = {
  28851: 'Повзрослев, Сёя пытается загладить ошибки прошлого и заново научиться слышать тех, кто рядом.',
  32281: 'Таки и Мицуха неожиданно начинают меняться телами. Их странная связь превращается в поиски, которые пересекают расстояние и время.',
  33352: 'Вайолет пишет письма, помогая людям выразить чувства, и пытается понять последние слова человека, которого любила.',
  52299: 'Слабейший охотник Сон Джину получает шанс становиться сильнее после каждого испытания.',
  52991: 'После победы над Королём демонов Фрирен отправляется в новое путешествие и учится понимать людей, с которыми провела годы.',
  57334: 'Момо верит в призраков, а Окарун — в пришельцев. После спора о сверхъестественном их ждёт череда невероятных встреч.',
}

function normalizeAnime(anime, index) {
  const genres = (anime.genres || []).map((genre) => GENRE_LABELS[genre.name] || genre.name)
  const year = anime.year || anime.aired?.prop?.from?.year || '—'
  const episodes = anime.type === 'Movie' ? 'Фильм' : anime.episodes ? `${anime.episodes} серий` : anime.airing ? 'Онгоинг' : 'Серии уточняются'

  return {
    id: String(anime.mal_id),
    title: RUSSIAN_TITLES[anime.mal_id] || anime.title_english || anime.title,
    altTitle: anime.title_english || anime.title_japanese || anime.title,
    year: String(year),
    episodes,
    rating: anime.score ? Number(anime.score).toFixed(1) : '—',
    genre: genres[0] || 'Аниме',
    genres,
    art: ART_STYLES[index % ART_STYLES.length],
    artLabel: ART_LABELS[index % ART_LABELS.length],
    image: anime.images?.webp?.large_image_url || anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url,
    synopsis: RUSSIAN_SYNOPSIS[anime.mal_id] || (/\p{Script=Cyrillic}/u.test(anime.synopsis || '') ? anime.synopsis : ''),
  }
}

function StarIcon({ filled = false, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} aria-hidden="true">
      <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" />
      <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m5 3.6 7 4.4-7 4.4V3.6Z" fill="currentColor" />
    </svg>
  )
}

function AnimeCard({ anime, isFavorite, onFavorite, onDetails }) {
  return (
    <article className={styles.card}>
      <button className={`${styles.poster} ${styles[`art_${anime.art}`]} ${anime.image ? styles.posterHasImage : ''}`} style={anime.image ? { backgroundImage: `linear-gradient(180deg, rgba(5, 17, 34, .08) 15%, rgba(5, 17, 34, .9) 100%), url("${anime.image}")`, backgroundSize: 'cover', backgroundPosition: 'center 24%' } : undefined} onClick={() => onDetails(anime)} aria-label={`Подробнее: ${anime.title}`}>
        <span className={styles.posterTexture} />
        <span className={styles.posterGlyph} lang="ja">{anime.artLabel}</span>
        <span className={styles.posterEyebrow}>{anime.altTitle}</span>
        <span className={styles.posterTitle}>{anime.title}</span>
        <span className={styles.posterBottom}>{anime.year} <i /> HOSHI SELECTION</span>
        <span className={styles.posterPlay}><PlayIcon /></span>
      </button>
      <div className={styles.cardInfo}>
        <div className={styles.cardHeading}>
          <button className={styles.titleButton} onClick={() => onDetails(anime)}>{anime.title}</button>
          <span className={styles.rating}><StarIcon filled size={13} /> {anime.rating}</span>
        </div>
        <p>{anime.year}<span>•</span>{anime.episodes}<span>•</span>{anime.genre}</p>
        <button
          className={`${styles.favoriteButton} ${isFavorite ? styles.favoriteActive : ''}`}
          onClick={() => onFavorite(anime.id)}
          aria-label={isFavorite ? `Убрать ${anime.title} из избранного` : `Добавить ${anime.title} в избранное`}
          aria-pressed={isFavorite}
        >
          <StarIcon filled={isFavorite} size={16} />
          {isFavorite ? 'В избранном' : 'В избранное'}
        </button>
      </div>
    </article>
  )
}

const HomePage = () => {
  const navigate = useNavigate()
  const [activeFilter, setActiveFilter] = useState('Все')
  const [search, setSearch] = useState('')
  const [animeList, setAnimeList] = useState(fallbackAnime)
  const [apiStatus, setApiStatus] = useState('loading')
  const [favorites, setFavorites] = useState([])
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageCount, setPageCount] = useState(1)
  const [catalogTotal, setCatalogTotal] = useState(null)
  const [isLoadingPage, setIsLoadingPage] = useState(false)
  const [pageLoadError, setPageLoadError] = useState(false)
  const [requestedPage, setRequestedPage] = useState(null)
  const pageController = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    pageController.current?.abort()
    setCurrentPage(1)
    setPageCount(1)
    setCatalogTotal(null)
    setIsLoadingPage(false)
    setPageLoadError(false)
    setRequestedPage(null)
    const timeout = window.setTimeout(async () => {
      setApiStatus('loading')

      try {
        const params = new URLSearchParams({ limit: '24', page: '1', 'sfw-strict': 'true' })
        const query = search.trim()
        const genreId = GENRE_IDS[activeFilter]
        if (query) params.set('q', query)
        if (genreId) params.set('genres', String(genreId))

        const endpoint = !query && !genreId ? `/top/anime?${params}` : `/anime?${params}`
        const result = await fetchTenrai(endpoint, { signal: controller.signal })
        const records = result.data || []
        const total = Number(result.pagination?.items?.total) || records.length
        setAnimeList(records.map(normalizeAnime))
        setCurrentPage(Number(result.pagination?.current_page) || 1)
        setPageCount(Number(result.pagination?.last_visible_page) || Math.max(1, Math.ceil(total / 24)))
        setCatalogTotal(total)
        setApiStatus('ready')
      } catch (error) {
        if (error.name !== 'AbortError') {
          setApiStatus('fallback')
          setPageCount(1)
        }
      }
    }, search.trim() ? 420 : 0)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
      pageController.current?.abort()
    }
  }, [activeFilter, search])

  const loadPage = async (targetPage) => {
    if (!targetPage || targetPage < 1 || targetPage > pageCount || targetPage === currentPage || isLoadingPage) return

    const controller = new AbortController()
    pageController.current?.abort()
    pageController.current = controller
    setRequestedPage(targetPage)
    setIsLoadingPage(true)
    setPageLoadError(false)

    try {
      const params = new URLSearchParams({ limit: '24', page: String(targetPage), 'sfw-strict': 'true' })
      const query = search.trim()
      const genreId = GENRE_IDS[activeFilter]
      if (query) params.set('q', query)
      if (genreId) params.set('genres', String(genreId))

      const endpoint = !query && !genreId ? `/top/anime?${params}` : `/anime?${params}`
      const result = await fetchTenrai(endpoint, { signal: controller.signal })
      const records = result.data || []
      const total = Number(result.pagination?.items?.total) || catalogTotal || records.length
      setAnimeList(records.map((anime, index) => normalizeAnime(anime, (targetPage - 1) * 24 + index)))
      setCurrentPage(Number(result.pagination?.current_page) || targetPage)
      setPageCount(Number(result.pagination?.last_visible_page) || Math.max(1, Math.ceil(total / 24)))
      setCatalogTotal(total)
      setRequestedPage(null)
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (error) {
      if (error.name !== 'AbortError') setPageLoadError(true)
    } finally {
      if (pageController.current === controller) {
        pageController.current = null
        setIsLoadingPage(false)
      }
    }
  }

  const visiblePages = useMemo(() => {
    if (pageCount <= 12) return Array.from({ length: pageCount }, (_, index) => index + 1)
    if (currentPage <= 6) return [...Array.from({ length: 10 }, (_, index) => index + 1), 'right-ellipsis', pageCount]
    if (currentPage >= pageCount - 5) return [1, 'left-ellipsis', ...Array.from({ length: 10 }, (_, index) => pageCount - 9 + index)]
    return [1, 'left-ellipsis', currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2, 'right-ellipsis', pageCount]
  }, [currentPage, pageCount])

  const visibleAnime = useMemo(() => animeList.filter((anime) => {
    const matchesFilter = activeFilter === 'Все' || anime.genres.includes(activeFilter)
    const matchesFavorite = !favoritesOnly || favorites.includes(anime.id)
    const haystack = `${anime.title} ${anime.altTitle} ${anime.genres.join(' ')}`.toLocaleLowerCase('ru')
    const matchesSearch = apiStatus === 'ready' || haystack.includes(search.trim().toLocaleLowerCase('ru'))
    return matchesFilter && matchesFavorite && matchesSearch
  }), [activeFilter, animeList, apiStatus, favorites, favoritesOnly, search])

  const featuredAnime = animeList[0] || fallbackAnime[0]

  const toggleFavorite = (id) => {
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  const scrollToCatalog = () => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <main className={styles.page}>
      <div className={styles.ambientGlow} aria-hidden="true" />
      <header className={styles.header}>
        <a className={styles.brand} href="#top" aria-label="Hoshi — главная">
          <span className={styles.brandMark}><StarIcon filled size={17} /></span>
          <span>hoshi<span className={styles.brandDot}>.</span></span>
        </a>
        <nav className={styles.navigation} aria-label="Основная навигация">
          <a className={styles.navActive} href="#top">Главная</a>
          <a href="#catalog" onClick={() => setFavoritesOnly(false)}>Каталог</a>
          <a href="#catalog" onClick={() => { setFavoritesOnly(false); setActiveFilter('Фантастика') }}>Жанры</a>
          <a href="#catalog" onClick={() => { setFavoritesOnly(true); setActiveFilter('Все') }}>Избранное{favorites.length > 0 && <span className={styles.favoriteCount}>{favorites.length}</span>}</a>
        </nav>
        <label className={styles.searchBox}>
          <SearchIcon />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Найти аниме..." aria-label="Найти аниме" />
          {search && <button type="button" onClick={() => setSearch('')} aria-label="Очистить поиск">×</button>}
        </label>
      </header>

      <div className={styles.content} id="top">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroScene} aria-hidden="true">
            {featuredAnime.image && <div className={styles.heroImage} style={{ backgroundImage: `url("${featuredAnime.image}")` }} />}
            <div className={styles.heroStars} />
            <div className={styles.heroMoon} />
            <div className={styles.heroOrbit} />
            <div className={`${styles.heroCloud} ${styles.heroCloudOne}`} />
            <div className={`${styles.heroCloud} ${styles.heroCloudTwo}`} />
            <div className={styles.heroMountainBack} />
            <div className={styles.heroMountainFront} />
            <div className={styles.heroWater} />
            <div className={styles.heroReflection} />
            <span className={styles.heroKanji} lang="ja">星の旅</span>
          </div>
          <div className={styles.heroShade} />
          <div className={styles.heroCopy}>
            <div className={styles.heroKicker}><span /> ВЫБОР РЕДАКЦИИ <span className={styles.kickerLine} /></div>
            <p className={styles.heroLabel}>МИР, КОТОРЫЙ ХОЧЕТСЯ ПОМНИТЬ</p>
            <h1 id="hero-title">{featuredAnime.title}</h1>
            <div className={styles.heroMeta}><span>{featuredAnime.year}</span><i /><span>{featuredAnime.genre}</span><i /><span>{featuredAnime.episodes}</span><span className={styles.heroRating}><StarIcon filled size={13} /> {featuredAnime.rating}</span></div>
            {featuredAnime.synopsis && <p className={styles.heroDescription}>{featuredAnime.synopsis}</p>}
            <div className={styles.heroActions}>
              <button className={styles.primaryButton} onClick={() => navigate(`/anime/${featuredAnime.id}`)}><PlayIcon /> Подробнее</button>
              <button className={styles.secondaryButton} onClick={scrollToCatalog}>Открыть каталог <span>↗</span></button>
            </div>
          </div>
          <div className={styles.heroIndex}><span>01</span><i /> {animeList.length.toString().padStart(2, '0')}</div>
          <div className={styles.heroSideNote}>МАЛЕНЬКИЕ ИСТОРИИ — БОЛЬШОЕ НЕБО</div>
        </section>

        <section className={styles.collectionStrip} aria-label="Подборка Hoshi">
          <div className={styles.collectionIcon}><StarIcon filled size={15} /></div>
          <p><strong>Истории под настроение</strong><span>Тёплые миры, сильные чувства и немного магии.</span></p>
          <button onClick={scrollToCatalog}>Найти своё <span>→</span></button>
          <div className={styles.stripStars} aria-hidden="true">✦　·　✧　 ·　✦</div>
        </section>

        <section className={styles.catalog} id="catalog">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>ТВОЯ СЛЕДУЮЩАЯ ИСТОРИЯ</p>
              <h2>Аниме для тебя<span>.</span></h2>
            </div>
            <div className={styles.sectionAside}><span className={styles.liveDot} /> {apiStatus === 'fallback' ? 'ДЕМО-КОЛЛЕКЦИЯ' : 'КОЛЛЕКЦИЯ HOSHI'} <span className={styles.asideDivider}>/</span> {visibleAnime.length.toLocaleString('ru-RU')}{catalogTotal && apiStatus === 'ready' && !favoritesOnly ? ` ИЗ ${catalogTotal.toLocaleString('ru-RU')}` : ''} ТАЙТЛОВ</div>
          </div>

          <div className={styles.filterRow}>
            <div className={styles.filters} role="group" aria-label="Фильтр по жанру">
              {filters.map((filter) => (
                <button key={filter} className={!favoritesOnly && activeFilter === filter ? styles.filterActive : ''} onClick={() => { setFavoritesOnly(false); setActiveFilter(filter) }} aria-pressed={!favoritesOnly && activeFilter === filter}>{filter}</button>
              ))}
            </div>
            <span className={styles.filterHint}>ПОДБОРКА <span>✳</span> 2024—25</span>
          </div>

          <div className={styles.cardGrid}>
            {visibleAnime.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} isFavorite={favorites.includes(anime.id)} onFavorite={toggleFavorite} onDetails={(item) => navigate(`/anime/${item.id}`)} />
            ))}
          </div>
          {visibleAnime.length === 0 && <div className={styles.emptyState}><span>✧</span><strong>{favoritesOnly && favorites.length === 0 ? 'Здесь пока пусто' : 'Пока ничего не найдено'}</strong><p>{favoritesOnly && favorites.length === 0 ? 'Добавляй понравившееся аниме в избранное — оно появится здесь.' : 'Попробуй другой запрос или выбери другой жанр.'}</p><button onClick={() => { setSearch(''); setActiveFilter('Все'); setFavoritesOnly(false) }}>Сбросить фильтры</button></div>}
          {!favoritesOnly && apiStatus === 'ready' && animeList.length > 0 && <nav className={styles.pagination} aria-label="Страницы каталога">
            <p>Страница {currentPage.toLocaleString('ru-RU')} из {pageCount.toLocaleString('ru-RU')}<span aria-hidden="true"> · </span>{(catalogTotal || animeList.length).toLocaleString('ru-RU')} аниме</p>
            <div className={styles.paginationPages}>
              <button className={styles.pageArrow} type="button" aria-label="Предыдущая страница" onClick={() => loadPage(currentPage - 1)} disabled={currentPage <= 1 || isLoadingPage}>‹</button>
              {visiblePages.map((page) => typeof page === 'number'
                ? <button key={page} className={currentPage === page ? styles.pageActive : undefined} type="button" aria-label={`Страница ${page}`} aria-current={currentPage === page ? 'page' : undefined} onClick={() => loadPage(page)} disabled={isLoadingPage}>{page.toLocaleString('ru-RU')}</button>
                : <span key={page} className={styles.pageEllipsis} aria-hidden="true">…</span>)}
              <button className={styles.pageArrow} type="button" aria-label="Следующая страница" onClick={() => loadPage(currentPage + 1)} disabled={currentPage >= pageCount || isLoadingPage}>›</button>
            </div>
            {isLoadingPage && <span className={styles.paginationStatus} role="status">Загружаем страницу {requestedPage?.toLocaleString('ru-RU')}…</span>}
            {pageLoadError && <span className={styles.paginationError} role="status">Не удалось загрузить страницу. Нажми её номер, чтобы попробовать ещё раз.</span>}
          </nav>}
        </section>

        <footer className={styles.footer} id="favorites">
          <a className={styles.brand} href="#top"><span className={styles.brandMark}><StarIcon filled size={15} /></span><span>hoshi<span className={styles.brandDot}>.</span></span></a>
          <span>Собрано с любовью к историям <span className={styles.footerHeart}>✦</span></span>
          <a href="#top">НАВЕРХ ↑</a>
        </footer>
      </div>

    </main>
  )
}

export default HomePage
