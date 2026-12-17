import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import App from './App'
import './styles/index.css'

// The hosted single-file preview runs inside a sandboxed frame, so it keeps routes in memory.
const Router = import.meta.env.MODE === 'preview' ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
)
