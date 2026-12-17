
import { Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage/HomePage'
import AnimeDetailPage from './pages/AnimeDetailPage/AnimeDetailPage'
import ProfilePage from './pages/ProfilePage/ProfilePage'

const App = () => {
  return (
    <div>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/anime/:animeId" element={<AnimeDetailPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
    </div>
  )
}

export default App
