import type { CSSProperties } from 'react'

/** Ready-made colour themes for the public website. The teacher picks one; nothing else about the design changes. */
export interface Palette {
  id: string
  name: string
  note: string
  dark: string      // deep background (hero, "why" section, footer)
  soft: string      // grey-ish text on light areas
  light: string     // main light background
  light2: string    // second light background
  accent: string    // buttons and highlights
  accent2: string   // darker accent (gradient end)
  gold: string      // italic headline words and stars
}

export const PALETTES: Palette[] = [
  { id: 'midnight', name: 'Midnight & Gold', note: 'Deep navy, gold and vermilion', dark: '#101a33', soft: '#4b5672', light: '#fbf7f0', light2: '#f3eadb', accent: '#dc3b1c', accent2: '#9d1230', gold: '#f6b93b' },
  { id: 'saffron', name: 'Saffron & Ivory', note: 'Warm, traditional and festive', dark: '#2a1608', soft: '#6b5443', light: '#fff9ee', light2: '#f8ecd3', accent: '#e8730c', accent2: '#b8420a', gold: '#ffc83d' },
  { id: 'maroon', name: 'Maroon & Gold', note: 'Rich and classic', dark: '#3b0a14', soft: '#6e4a52', light: '#fdf6f1', light2: '#f4e4da', accent: '#b3122e', accent2: '#6d0a1d', gold: '#e5b045' },
  { id: 'forest', name: 'Forest & Cream', note: 'Calm, fresh and natural', dark: '#0f2a22', soft: '#466157', light: '#f8f6ee', light2: '#eae7d6', accent: '#17936a', accent2: '#0e5e45', gold: '#e9c46a' },
  { id: 'royal', name: 'Royal Blue', note: 'Clean, trusted and bright', dark: '#0b1f4d', soft: '#4a5a85', light: '#f6f8fc', light2: '#e6ecf7', accent: '#2563eb', accent2: '#1e3a8a', gold: '#fbbf24' },
  { id: 'plum', name: 'Plum & Rose', note: 'Soft, modern and friendly', dark: '#2a1038', soft: '#6a5478', light: '#fbf6fa', light2: '#f1e3ee', accent: '#d6336c', accent2: '#8e1d4a', gold: '#f4b942' },
  { id: 'teal', name: 'Charcoal & Teal', note: 'Sharp, minimal and modern', dark: '#14181f', soft: '#525a66', light: '#f7f7f5', light2: '#ebebe6', accent: '#0f9d8f', accent2: '#0b6b63', gold: '#f2c14e' },
]

export const findPalette = (id: string): Palette => PALETTES.find((p) => p.id === id) ?? PALETTES[0]

/** CSS variables that re-colour everything inside the element they are put on. */
export function paletteStyle(id: string): CSSProperties {
  const p = findPalette(id)
  return {
    '--color-coal': p.dark,
    '--color-coal-soft': p.soft,
    '--color-sand': p.light,
    '--color-sand2': p.light2,
    '--color-sindoor': p.accent,
    '--color-sindoor2': p.accent2,
    '--color-gold': p.gold,
  } as CSSProperties
}
