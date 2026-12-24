
import { Route, Routes, useParams } from 'react-router-dom'
import HomePage from './pages/HomePage/HomePage'
import AnimeDetailPage from './pages/AnimeDetailPage/AnimeDetailPage'
import CatalogPage from './pages/CatalogPage/CatalogPage'
import WatchPage from './pages/WatchPage/WatchPage'
import ProfilePage from './pages/ProfilePage/ProfilePage'

const AnimeDetailRoute = () => {
  const { animeId } = useParams()
  return <AnimeDetailPage key={animeId} />
}

const WatchRoute = () => {
  const { releaseId } = useParams()
  return <WatchPage key={releaseId} />
}

const App = () => {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/watch/:releaseId" element={<WatchRoute />} />
        <Route path="/anime/:animeId" element={<AnimeDetailRoute />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
    </>
  );
};

export default App;
