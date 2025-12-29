import seedrandom from 'seedrandom'

const STORAGE_KEY = 'lazr.game.seeds'

const hasStorage = () => typeof window !== 'undefined' && !!window.localStorage

const loadSeeds = (): Record<string, string> => {
  if (!hasStorage()) {
    return {}
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Record<string, string>) : {}
  } catch {
    return {}
  }
}

const persistSeeds = (seeds: Record<string, string>) => {
  if (!hasStorage()) {
    return
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeds))
  } catch {
    /* ignore quota errors */
  }
}

const generateUUID = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
  return template.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export const resolveSeed = (label: string, value: string) => {
  if (!value.startsWith('auto|')) {
    return value
  }
  const [, strategy] = value.split('|')
  const seeds = loadSeeds()
  if (!seeds[label]) {
    seeds[label] = strategy.toUpperCase() === 'UUID' ? generateUUID() : `${strategy}_${Math.random()}`
    persistSeeds(seeds)
  }
  return seeds[label]
}

export const createRng = (seed: string) => seedrandom(seed)


