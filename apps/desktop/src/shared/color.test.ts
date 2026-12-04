import { describe, expect, it } from 'vitest'
import { accentOrDefault, accentTextColor, ACCENT_PRESETS, contrast, DEFAULT_ACCENT, normalizeHex } from './color'

describe('cor de destaque', () => {
  it('normaliza o código da cor e recusa o que não é cor', () => {
    expect(normalizeHex('#5E167A')).toBe('#5e167a')
    expect(normalizeHex('5e167a')).toBe('#5e167a')
    expect(normalizeHex(' #abc ')).toBe('#aabbcc')
    for (const bad of ['', '#12345', '#ggg', 'red', 'url(x)', '#5e167a;color:red', null, 42, undefined]) {
      expect(normalizeHex(bad)).toBeNull()
    }
  })

  it('sem cor gravada ou com cor inválida vale o roxo padrão', () => {
    expect(DEFAULT_ACCENT).toBe('#5e167a')
    expect(ACCENT_PRESETS[0].hex).toBe(DEFAULT_ACCENT)
    expect(accentOrDefault(null)).toBe(DEFAULT_ACCENT)
    expect(accentOrDefault('xyz')).toBe(DEFAULT_ACCENT)
    expect(accentOrDefault('#F27B3D')).toBe('#f27b3d')
  })

  it('contraste segue a WCAG', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5)
  })

  it('texto da cor de destaque sempre se lê nos dois temas', () => {
    for (const { hex } of [...ACCENT_PRESETS, { hex: '#000000' }, { hex: '#ffffff' }, { hex: '#1a1a1a' }]) {
      expect(contrast(accentTextColor(hex, 'dark'), '#2d2d2d')).toBeGreaterThanOrEqual(4.5)
      expect(contrast(accentTextColor(hex, 'light'), '#f2f2f2')).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('cor que já se lê fica igual; a escura no tema escuro clareia no mesmo matiz', () => {
    expect(accentTextColor(DEFAULT_ACCENT, 'light')).toBe(DEFAULT_ACCENT)
    const dark = accentTextColor(DEFAULT_ACCENT, 'dark')
    expect(dark).not.toBe(DEFAULT_ACCENT)
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(dark.slice(i, i + 2), 16))
    expect(b).toBeGreaterThan(g) // continua roxo
    expect(r).toBeGreaterThan(g)
  })
})
