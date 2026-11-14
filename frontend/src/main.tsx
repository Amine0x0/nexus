import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n/config.ts'
import './index.css'
import App from './App.tsx'
import { applyTheme, getStoredTheme } from './theme'

applyTheme(getStoredTheme() ?? 'light', false)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
