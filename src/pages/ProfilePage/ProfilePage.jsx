import { useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './ProfilePage.module.css'

const lists = {
  watching: [
    { title: 'Провожающая в последний путь Фрирен', original: 'Sousou no Frieren', episode: 'Серия 18 из 28', progress: 64, art: 'frieren', symbol: '旅' },
    { title: 'Поднятие уровня в одиночку', original: 'Solo Leveling', episode: 'Серия 8 из 12', progress: 67, art: 'solo', symbol: '影' },
    { title: 'Дандадан', original: 'DAN DA DAN', episode: 'Серия 5 из 12', progress: 42, art: 'dandadan', symbol: '幽' },
  ],
  planned: [
    { title: 'Вайолет Эвергарден', original: 'Violet Evergarden', episode: '13 серий', progress: 0, art: 'violet', symbol: '手' },
    { title: 'Твоё имя', original: 'Your Name.', episode: 'Фильм', progress: 0, art: 'yourName', symbol: '君' },
    { title: 'Форма голоса', original: 'A Silent Voice', episode: 'Фильм', progress: 0, art: 'voice', symbol: '声' },
  ],
  completed: [
    { title: 'Клинок, рассекающий демонов', original: 'Kimetsu no Yaiba', episode: '26 серий · Завершено', progress: 100, art: 'voice', symbol: '刃' },
    { title: 'Магическая битва', original: 'Jujutsu Kaisen', episode: '24 серии · Завершено', progress: 100, art: 'solo', symbol: '呪' },
    { title: 'Твоё имя', original: 'Your Name.', episode: 'Фильм · Завершено', progress: 100, art: 'yourName', symbol: '君' },
  ],
  favorites: [
    { title: 'Провожающая в последний путь Фрирен', original: 'Sousou no Frieren', episode: 'Приключения · Фэнтези', progress: 0, art: 'frieren', symbol: '旅' },
    { title: 'Вайолет Эвергарден', original: 'Violet Evergarden', episode: 'Драма · Романтика', progress: 0, art: 'violet', symbol: '手' },
    { title: 'Дандадан', original: 'DAN DA DAN', episode: 'Фантастика · Экшен', progress: 0, art: 'dandadan', symbol: '幽' },
  ],
}

const tabs = [
  { id: 'watching', label: 'Смотрю', count: 3 },
  { id: 'planned', label: 'В планах', count: 8 },
  { id: 'completed', label: 'Просмотрено', count: 24 },
  { id: 'favorites', label: 'Избранное', count: 12 },
]

function ProfilePage() {
  const [activeTab, setActiveTab] = useState('watching')
  const [profileName, setProfileName] = useState('Мой профиль')
  const [profileBio, setProfileBio] = useState('Собираю истории, которые хочется пересматривать ✨')
  const [isEditing, setIsEditing] = useState(false)
  const [draftName, setDraftName] = useState(profileName)
  const [draftBio, setDraftBio] = useState(profileBio)

  const saveProfile = (event) => {
    event.preventDefault()
    setProfileName(draftName.trim() || 'Мой профиль')
    setProfileBio(draftBio.trim())
    setIsEditing(false)
  }

  return (
    <main className={styles.page}>
      <div className={styles.ambient} aria-hidden="true" />
      <header className={styles.header}>
        <Link className={styles.brand} to="/"><span className={styles.brandMark}>✦</span>hoshi<span className={styles.brandDot}>.</span></Link>
        <nav className={styles.navigation} aria-label="Основная навигация">
          <Link to="/">Главная</Link><Link to="/#catalog">Каталог</Link><span className={styles.navCurrent}>Профиль</span>
        </nav>
        <Link className={styles.backLink} to="/"><span>←</span> В каталог</Link>
      </header>

      <div className={styles.content}>
        <p className={styles.breadcrumb}><Link to="/">Главная</Link><span>/</span> Мой профиль</p>

        <section className={styles.profileCard} aria-labelledby="profile-name">
          <div className={styles.cover} aria-hidden="true"><span>星</span><i>✦</i><i>✧</i><i>✦</i></div>
          <div className={styles.identity}>
            <div className={styles.avatar} aria-label="Аватар пользователя">星</div>
            <div className={styles.identityText}>
              <p className={styles.eyebrow}>ПРОФИЛЬ HOSHI <span>✦</span></p>
              <h1 id="profile-name">{profileName}</h1>
              <p className={styles.username}>@hoshi_fan <span className={styles.memberBadge}>✦ Участник</span></p>
            </div>
            <button className={styles.editButton} type="button" onClick={() => setIsEditing((editing) => !editing)} aria-expanded={isEditing}>Редактировать профиль <span>↗</span></button>
          </div>
          {isEditing && <form className={styles.editForm} onSubmit={saveProfile}>
            <label>Имя профиля<input value={draftName} maxLength={32} onChange={(event) => setDraftName(event.target.value)} /></label>
            <label>О себе<textarea value={draftBio} maxLength={120} onChange={(event) => setDraftBio(event.target.value)} rows="2" /></label>
            <div><button type="button" onClick={() => { setDraftName(profileName); setDraftBio(profileBio); setIsEditing(false) }}>Отмена</button><button type="submit">Сохранить</button></div>
          </form>}
          <p className={styles.bio}>{profileBio}</p>
          <div className={styles.profileMeta}><span>◷ На Hoshi с декабря 2024</span><span>✧ Любимый жанр: фэнтези</span></div>
        </section>

        <section className={styles.stats} aria-label="Статистика просмотра">
          <div><span className={styles.statIcon}>▣</span><strong>35</strong><span>Всего в списках</span></div>
          <div><span className={styles.statIcon}>▶</span><strong>24</strong><span>Завершено</span></div>
          <div><span className={styles.statIcon}>◷</span><strong>3</strong><span>Сейчас смотрю</span></div>
          <div><span className={styles.statIcon}>★</span><strong>12</strong><span>Избранное</span></div>
        </section>

        <section className={styles.library} aria-labelledby="library-title">
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>ТВОЯ АНИМЕ-КОЛЛЕКЦИЯ</p><h2 id="library-title">Мои списки<span>.</span></h2></div>
            <span className={styles.privateLabel}>◉ Только для вас</span>
          </div>
          <div className={styles.tabs} role="tablist" aria-label="Списки аниме">
            {tabs.map((tab) => <button key={tab.id} id={`tab-${tab.id}`} role="tab" aria-selected={activeTab === tab.id} aria-controls="anime-list" className={activeTab === tab.id ? styles.tabActive : ''} onClick={() => setActiveTab(tab.id)}>{tab.label}<span>{tab.count}</span></button>)}
          </div>
          <div className={styles.animeList} id="anime-list" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
            {lists[activeTab].map((anime) => <article className={styles.animeCard} key={anime.title}>
              <div className={`${styles.poster} ${styles[anime.art]}`} aria-hidden="true"><span>{anime.symbol}</span><i>HOSHI</i></div>
              <div className={styles.animeInfo}><p className={styles.original}>{anime.original}</p><h3>{anime.title}</h3><p className={styles.episode}>{anime.episode}</p>
                {activeTab === 'watching' && <><div className={styles.progressLabel}><span>Просмотрено</span><span>{anime.progress}%</span></div><div className={styles.progressTrack}><span style={{ width: `${anime.progress}%` }} /></div></>}
              </div>
              <button className={styles.moreButton} type="button" aria-label={`Действия: ${anime.title}`}>···</button>
            </article>)}
          </div>
          <button className={styles.allButton} type="button" onClick={() => setActiveTab('planned')}>Открыть полный список <span>→</span></button>
        </section>

        <footer className={styles.footer}><Link className={styles.brand} to="/">✦ hoshi<span className={styles.brandDot}>.</span></Link><span>Истории, которые остаются с тобой <i>✦</i></span><Link to="/">К АНИМЕ ↑</Link></footer>
      </div>
    </main>
  )
}

export default ProfilePage
