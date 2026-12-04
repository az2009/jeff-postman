import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'
import { applyCachedAccent } from './accent'

applyCachedAccent()
// no Mac os botões da janela ficam à esquerda: a barra do app reserva o espaço do outro lado
if (/Mac/i.test(navigator.platform)) document.documentElement.dataset.platform = 'mac'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
