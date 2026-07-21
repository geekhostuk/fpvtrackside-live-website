import { apiBase } from './config'
import { shade } from '../lib/color'

// Runtime branding for a club, loaded from httpfiles/club.json at startup so a
// club can rebrand the site by editing one text file + dropping in a logo — no
// rebuild. Every field is optional; anything blank falls back to the built-in
// default (which keeps the current look).

export interface ClubColors {
  primary?: string // brand accent (buttons, live pill, leader, progress)
  secondary?: string // header / dark surfaces
  page?: string // page background
}

export interface ClubConfig {
  clubName?: string // header title; blank = use the FPVTrackside event name
  tagline?: string // optional line under the title
  logo?: string // file in httpfiles, e.g. "logo.png"; blank = no logo
  colors?: ClubColors
}

const DEFAULTS: Required<Omit<ClubConfig, 'colors'>> & { colors: ClubColors } = {
  clubName: '',
  tagline: '',
  logo: 'logo.png',
  colors: {},
}

// Populated by loadClubConfig() before the app renders; safe to read at render.
export let clubConfig: Required<Omit<ClubConfig, 'colors'>> & { colors: ClubColors } = DEFAULTS

export async function loadClubConfig(): Promise<typeof clubConfig> {
  try {
    const res = await fetch(`${apiBase}/httpfiles/club.json?_=${Date.now()}`, { cache: 'no-store' })
    if (res.ok) {
      const raw = (await res.json()) as ClubConfig
      clubConfig = {
        clubName: raw.clubName?.trim() || DEFAULTS.clubName,
        tagline: raw.tagline?.trim() || DEFAULTS.tagline,
        logo: raw.logo?.trim() ?? DEFAULTS.logo,
        colors: raw.colors ?? {},
      }
    }
  } catch {
    // No config / bad JSON → keep defaults (current branding).
  }
  return clubConfig
}

/** Write the club's colours into CSS custom properties, deriving shade variants. */
export function applyTheme(cfg: typeof clubConfig): void {
  const root = document.documentElement
  const set = (name: string, value?: string) => value && root.style.setProperty(name, value)
  const { primary, secondary, page } = cfg.colors

  if (primary) {
    set('--tw-pink', primary)
    set('--tw-pink-400', shade(primary, 0.22))
    set('--tw-pink-600', shade(primary, -0.18))
    set('--tw-pink-100', shade(primary, 0.85))
  }
  if (secondary) {
    set('--tw-navy', secondary)
    set('--tw-navy-700', shade(secondary, -0.22))
    set('--tw-navy-500', shade(secondary, 0.28))
    set('--tw-navy-100', shade(secondary, 0.85))
  }
  if (page) {
    set('--surface-page', page)
    set('--tw-ink-50', page)
  }
}
