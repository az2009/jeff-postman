import { accentOrDefault, accentTextColor } from '@shared/color'

const CACHE_KEY = 'accent'

/** Põe a cor de destaque nas variáveis do CSS (--accent e o tom para texto --accent-text). */
export function applyAccent(accent: string, theme: 'dark' | 'light'): void {
  const hex = accentOrDefault(accent)
  const root = document.documentElement.style
  root.setProperty('--accent', hex)
  root.setProperty('--accent-text', accentTextColor(hex, theme))
  try {
    localStorage.setItem(CACHE_KEY, hex)
  } catch {
    /* sem armazenamento local: só pisca o padrão na abertura */
  }
}

/** Última cor vista nesta máquina (o banco só responde depois da primeira pintura). */
export function cachedAccent(): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(CACHE_KEY)
  } catch {
    return null
  }
}

/** Na abertura, antes do banco responder: usa a última cor vista, para a tela não piscar no padrão. */
export function applyCachedAccent(): void {
  const cached = cachedAccent()
  if (cached) applyAccent(cached, document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
}
