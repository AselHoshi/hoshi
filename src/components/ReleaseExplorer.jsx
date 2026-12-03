import { useEffect, useRef, useState } from "react";
import { getCatalogPage, getRelease } from "../api/instance";
import styles from "./ReleaseExplorer.module.css";

const SITE = "https://anilibria.top";
const FAVORITES_KEY = "hoshi-favorite-releases";

const getFavorites = () => {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
  } catch {
    return [];
  }
};

const releaseName = (release) =>
  release?.name?.main || release?.name?.english || release?.name?.alternative || "Без названия";

const posterUrl = (release) => {
  const path = release?.poster?.src || release?.poster?.thumbnail || release?.poster;
  if (!path) return "";
  return path.startsWith("http") ? path : `${SITE}${path}`;
};

export default function ReleaseExplorer({
  title = "Поиск аниме",
  description = "Найдите аниме и смотрите доступные серии прямо на Hoshi.",
  favoritesOnly = false,
  initialQuery = "",
}) {
  const [query, setQuery] = useState(initialQuery);
  const [releases, setReleases] = useState([]);
  const [favorites, setFavorites] = useState(getFavorites);
  const [selected, setSelected] = useState(null);
  const [episodeIndex, setEpisodeIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const videoRef = useRef(null);
  const hlsRef = useRef(null);

  const loadCatalogPage = async (requestedPage, value = query, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError("");
    setHasSearched(true);
    try {
      const result = await getCatalogPage({ query: value, page: requestedPage, limit: 50 });
      setReleases((current) => append ? [...current, ...result.releases] : result.releases);
      setPage(requestedPage);
      setTotal(result.pagination?.total ?? null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Не удалось загрузить каталог. Попробуйте ещё раз.");
      if (!append) setReleases([]);
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
    }
  };

  const runSearch = (value = query) => loadCatalogPage(1, value, false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Load the initial catalog when this page opens.
    if (!favoritesOnly) loadCatalogPage(1, initialQuery, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoritesOnly, initialQuery]);

  const openRelease = async (release) => {
    setLoading(true);
    setError("");
    try {
      const detail = await getRelease(release.id);
      setSelected({ ...release, ...detail });
      setEpisodeIndex(0);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Не удалось открыть аниме.");
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = (release) => {
    const next = favorites.some((item) => item.id === release.id)
      ? favorites.filter((item) => item.id !== release.id)
      : [...favorites, release];
    setFavorites(next);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  };

  const episodes = selected?.episodes || [];
  const episode = episodes[episodeIndex];
  const streamUrl = episode?.hls_1080 || episode?.hls_720 || episode?.hls_480;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return undefined;

    hlsRef.current?.destroy();
    hlsRef.current = null;
    if (window.Hls?.isSupported()) {
      const hls = new window.Hls();
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamUrl;
    } else {
      setError("Этот браузер не поддерживает воспроизведение HLS.");
    }
    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
      video.removeAttribute("src");
      video.load();
    };
  }, [streamUrl]);

  const visibleReleases = favoritesOnly
    ? favorites
    : releases;

  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>HOSHI · ТВОЯ ВСЕЛЕННАЯ АНИМЕ</p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.description}>{description}</p>

      {!favoritesOnly && (
        <form
          className={styles.search}
          onSubmit={(event) => {
            event.preventDefault();
            runSearch();
          }}
        >
          <input
            aria-label="Поиск аниме"
            placeholder="Поиск аниме"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="submit" disabled={loading}>Найти</button>
        </form>
      )}

      {loading && <p className={styles.message}>Загружаем…</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {!loading && !error && visibleReleases.length === 0 && (
        <p className={styles.message}>
          {favoritesOnly ? "В избранном пока пусто." : hasSearched ? "Ничего не найдено." : "Каталог пока пуст."}
        </p>
      )}

      <div className={styles.grid}>
        {visibleReleases.map((release) => {
          const isFavorite = favorites.some((item) => item.id === release.id);
          return (
            <article className={styles.card} key={release.id}>
              <button className={styles.releaseButton} onClick={() => openRelease(release)}>
                {posterUrl(release) ? <img src={posterUrl(release)} alt="" loading="lazy" /> : <span className={styles.noPoster}>Hoshi</span>}
                <span className={styles.releaseName}>{releaseName(release)}</span>
              </button>
              <button
                className={styles.favoriteButton}
                onClick={() => toggleFavorite(release)}
                aria-label={isFavorite ? "Убрать из избранного" : "Добавить в избранное"}
                title={isFavorite ? "Убрать из избранного" : "Добавить в избранное"}
              >
                {isFavorite ? "♥" : "♡"}
              </button>
            </article>
          );
        })}
      </div>

      {!favoritesOnly && total !== null && (
        <div className={styles.catalogFooter}>
          <p className={styles.message}>Показано {visibleReleases.length} из {total}</p>
          {page * 50 < total && (
            <button
              className={styles.loadMore}
              onClick={() => loadCatalogPage(page + 1, query, true)}
              disabled={loadingMore || loading}
            >
              {loadingMore ? "Загружаем…" : "Показать ещё"}
            </button>
          )}
        </div>
      )}

      {selected && (
        <section className={styles.playerSection} aria-label={`Просмотр: ${releaseName(selected)}`}>
          <h2>{releaseName(selected)}</h2>
          {episodes.length > 0 ? (
            <>
              <label className={styles.episodeSelect}>
                Серия
                <select value={episodeIndex} onChange={(event) => setEpisodeIndex(Number(event.target.value))}>
                  {episodes.map((item, index) => (
                    <option key={item.id ?? index} value={index}>{item.name || item.ordinal || `Серия ${index + 1}`}</option>
                  ))}
                </select>
              </label>
              {streamUrl ? <video ref={videoRef} className={styles.player} controls /> : <p className={styles.message}>Для этой серии нет доступного HLS-потока.</p>}
            </>
          ) : <p className={styles.message}>У этого релиза пока нет доступных серий.</p>}
        </section>
      )}
    </main>
  );
}
