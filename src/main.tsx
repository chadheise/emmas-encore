import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Listens for Chrome's install offer from the start, before Settings is open.
import './lib/install'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
