import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppProvider } from './AppContext'
import HomePage from './pages/HomePage'
import CustomizeAvatar from './pages/CustomizeAvatar'
import SpellingCategory from './pages/SpellingCategory'
import SpellingPage from './pages/SpellingPage'
import AlphabetPage from './pages/AlphabetPage'
import './index.css'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/"              element={<HomePage />} />
          <Route path="/customize"     element={<CustomizeAvatar />} />
          <Route path="/spelling"      element={<SpellingCategory />} />
          <Route path="/spelling/:cat" element={<SpellingPage />} />
          <Route path="/alphabet"      element={<AlphabetPage />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
