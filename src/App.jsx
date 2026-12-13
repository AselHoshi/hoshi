
import { Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage/HomePage'
import AnimeDetailPage from './pages/AnimeDetailPage/AnimeDetailPage'
import CatalogPage from './pages/CatalogPage/CatalogPage'
import WatchPage from './pages/WatchPage/WatchPage'

const App = () => {
  return (
    <div>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/watch/:releaseId" element={<WatchPage />} />
        <Route path="/anime/:animeId" element={<AnimeDetailPage />} />
      </Routes>
    </div>
  )
}

export default App
