import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/typography.css'
import './ui/theme.css'
import './ui/controls.css'
import './ui/overlays.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
