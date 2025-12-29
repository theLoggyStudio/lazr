export const CHUNK_SIZE = 100
export const VISIBLE_DIAMETER = 20
export const TILE_SIZE = 32
export const WORLD_RADIUS_TILES = 5000

export type BiomeKey = 'eau' | 'plage' | 'desert' | 'foret' | 'zoneObscure'

export interface TileResource {
  categorie: 'arbres' | 'rochers' | 'veines' | 'plantes' | 'faune' | 'objetsSpeciaux'
  type: string
  rendements?: Record<string, [number, number]>
  effet?: string
}

export interface TileData {
  globalX: number
  globalY: number
  biome: BiomeKey
  altitude: number
  humidite: number
  temperature: number
  obscurite: number
  variant?: string
  decor?: string[]
  resources: TileResource[]
  movementCost: number
  corruptionLevel: number
  constructionRules: {
    autorise: string[]
    malusSoliditePct?: number
    entretienBonusPct?: number
    camouflageBonusPct?: number
    besoinLumierePourConstruire?: boolean
    usureAccruePct?: number
  } | null
  effetsBiome?: {
    luminositeLocale?: number
    brumeRampante?: boolean
    debuffVision?: number
    corruptionPropagée?: {
      actif: boolean
      parMinutePct: number
      bloqueePar: string[]
    }
  }
}

export interface Chunk {
  key: string
  chunkX: number
  chunkY: number
  tiles: TileData[][]
  generatedAt: number
}

export interface PlayerState {
  x: number
  y: number
  visionRadius: number
}

export interface GameEvent {
  id: string
  biome: BiomeKey
  type: string
  description: string
  startedAt: number
  endsAt: number
}


