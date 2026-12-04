/**
 * Cor de destaque escolhida pelo usuário (logo, aba ativa, sublinhado das sub-abas, variável
 * reconhecida, realce da busca). O resto das cores do tema não muda.
 */

export const DEFAULT_ACCENT = '#5e167a'

/** amostras prontas em Settings; a primeira é o padrão */
export const ACCENT_PRESETS: { name: string; hex: string }[] = [
  { name: 'Roxo', hex: DEFAULT_ACCENT },
  { name: 'Laranja', hex: '#f27b3d' },
  { name: 'Azul', hex: '#1f6feb' },
  { name: 'Verde', hex: '#2e9e5b' },
  { name: 'Rosa', hex: '#d63384' },
  { name: 'Vermelho', hex: '#d64541' },
  { name: 'Ciano', hex: '#0fa3b1' },
  { name: 'Amarelo', hex: '#e0b000' }
]

/** '#abc' ou '#aabbcc' (com ou sem #, qualquer caixa) → '#aabbcc'; o resto → null */
export function normalizeHex(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{6}$/.test(s)) return '#' + s
  if (/^[0-9a-f]{3}$/.test(s)) return '#' + [...s].map((c) => c + c).join('')
  return null
}

export function accentOrDefault(v: unknown): string {
  return normalizeHex(v) ?? DEFAULT_ACCENT
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]: [number, number, number]): string {
  return '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')
}

/** luminância relativa (WCAG 2) */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const x = c / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** fundo mais desfavorável para texto em cada tema (--bg-3) */
const TEXT_BG = { dark: '#2d2d2d', light: '#f2f2f2' } as const
const MIN_TEXT_CONTRAST = 4.5

/**
 * Tom da cor de destaque para texto: a própria cor quando já se lê sobre o fundo; senão, o mesmo matiz
 * clareado (tema escuro) ou escurecido (tema claro) até chegar ao contraste de 4,5:1.
 */
export function accentTextColor(accent: string, theme: 'dark' | 'light'): string {
  const base = accentOrDefault(accent)
  const bg = TEXT_BG[theme]
  if (contrast(base, bg) >= MIN_TEXT_CONTRAST) return base
  const target: [number, number, number] = theme === 'dark' ? [255, 255, 255] : [0, 0, 0]
  const from = rgb(base)
  for (let t = 0.05; t <= 1; t += 0.05) {
    const c = toHex(from.map((x, i) => x + (target[i] - x) * t) as [number, number, number])
    if (contrast(c, bg) >= MIN_TEXT_CONTRAST) return c
  }
  return toHex(target)
}
