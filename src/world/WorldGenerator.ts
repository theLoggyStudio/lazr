import { createNoise2D } from 'simplex-noise'
import { worldStructure, type BiomeDefinition } from '../config/worldStructure'
import { resolveSeed, createRng } from '../utils/seed'
import { clamp, lerp, smoothstep } from '../utils/math'
import { NoiseField } from './noise'
import {
  CHUNK_SIZE,
  WORLD_RADIUS_TILES,
  type BiomeKey,
  type Chunk,
  type TileData,
  type TileResource,
} from './types'

type SampleCache = Map<string, number>
type NoiseFn = (x: number, y: number) => number

const biomeKeyMap: Record<string, BiomeKey> = {
  eau: 'eau',
  plage: 'plage',
  desert: 'desert',
  foret: 'foret',
  zoneObscure: 'zoneObscure',
  'Zone Obscure': 'zoneObscure',
  Plage: 'plage',
  Desert: 'desert',
  Foret: 'foret',
}

const sampleKey = (field: string, x: number, y: number) => `${field}:${x}:${y}`

const matchesConditions = (
  conditions: BiomeDefinition['conditions'],
  values: { altitude: number; humidite: number; temperature: number; obscurite: number },
) => {
  if (conditions.altitudeMin !== undefined && values.altitude < conditions.altitudeMin) return false
  if (conditions.altitudeMax !== undefined && values.altitude > conditions.altitudeMax) return false
  if (conditions.humiditeMin !== undefined && values.humidite < conditions.humiditeMin) return false
  if (conditions.humiditeMax !== undefined && values.humidite > conditions.humiditeMax) return false
  if (conditions.temperatureMin !== undefined && values.temperature < conditions.temperatureMin) return false
  if (conditions.temperatureMax !== undefined && values.temperature > conditions.temperatureMax) return false
  if (conditions.obscuriteMin !== undefined && values.obscurite < conditions.obscuriteMin) return false
  if (conditions.obscuriteMax !== undefined && values.obscurite > conditions.obscuriteMax) return false
  return true
}

export class WorldGenerator {
  private readonly altitudeNoise: NoiseField
  private readonly humidityNoise: NoiseField
  private readonly temperatureNoise: NoiseField
  private readonly obscurityNoise: NoiseField
  private readonly riverNoise: NoiseFn
  private readonly continentNoise: NoiseField
  private readonly detailNoise: NoiseField
  private readonly lagoonNoise: NoiseField
  private readonly wetlandNoise: NoiseField
  private readonly duneNoise: NoiseField
  private readonly structure = worldStructure
  private readonly seeds: Record<string, string>
  private readonly chunkCache = new Map<string, Chunk>()

  constructor() {
    const { graines } = this.structure.generationProcedurale
    this.seeds = Object.fromEntries(
      Object.entries(graines).map(([label, value]) => [label, resolveSeed(label, value)]),
    )

    const { bruits } = this.structure.generationProcedurale
    this.altitudeNoise = new NoiseField(bruits.altitude, this.seeds.altitude)
    this.humidityNoise = new NoiseField(bruits.humidite, this.seeds.humidite)
    this.temperatureNoise = new NoiseField(bruits.temperature, this.seeds.temperature)
    this.obscurityNoise = new NoiseField(bruits.obscurite, this.seeds.obscurite)
    this.continentNoise = new NoiseField(
      { type: 'simplex', echelle: 920, octaves: 3, persistance: 0.55, lacunarity: 1.8 },
      `${this.seeds.altitude}-continent`,
    )
    this.detailNoise = new NoiseField(
      { type: 'simplex', echelle: 80, octaves: 3, persistance: 0.5, lacunarity: 2.1 },
      `${this.seeds.altitude}-detail`,
    )
    this.lagoonNoise = new NoiseField(
      { type: 'simplex', echelle: 340, octaves: 3, persistance: 0.6, lacunarity: 1.9 },
      `${this.seeds.altitude}-lagoon`,
    )
    this.wetlandNoise = new NoiseField(
      { type: 'simplex', echelle: 280, octaves: 2, persistance: 0.6, lacunarity: 2 },
      `${this.seeds.humidite}-wetland`,
    )
    this.duneNoise = new NoiseField(
      { type: 'simplex', echelle: 420, octaves: 3, persistance: 0.65, lacunarity: 2.1 },
      `${this.seeds.temperature}-dune`,
    )

    const riverRng = createRng(`${this.seeds.monde}-river`)
    this.riverNoise = createNoise2D(riverRng)
  }

  getChunk(chunkX: number, chunkY: number): Chunk {
    const key = `${chunkX}:${chunkY}`
    const cached = this.chunkCache.get(key)
    if (cached) {
      return cached
    }
    const chunk = this.generateChunk(chunkX, chunkY)
    this.chunkCache.set(key, chunk)
    return chunk
  }

  private generateChunk(chunkX: number, chunkY: number): Chunk {
    const tiles: TileData[][] = Array.from({ length: CHUNK_SIZE }, () => Array<TileData>(CHUNK_SIZE))
    const cache: SampleCache = new Map()

    for (let localY = 0; localY < CHUNK_SIZE; localY += 1) {
      for (let localX = 0; localX < CHUNK_SIZE; localX += 1) {
        const globalX = chunkX * CHUNK_SIZE + localX
        const globalY = chunkY * CHUNK_SIZE + localY
        tiles[localY][localX] = this.createTile(globalX, globalY, cache)
      }
    }

    return {
      key: `${chunkX}:${chunkY}`,
      chunkX,
      chunkY,
      tiles,
      generatedAt: performance.now(),
    }
  }

  getTile(globalX: number, globalY: number): TileData {
    const chunkX = Math.floor(globalX / CHUNK_SIZE)
    const chunkY = Math.floor(globalY / CHUNK_SIZE)
    const chunk = this.getChunk(chunkX, chunkY)
    const localX = ((globalX % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE
    const localY = ((globalY % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE
    return chunk.tiles[localY][localX]
  }

  private sampleField(field: 'altitude' | 'humidite' | 'temperature' | 'obscurite', x: number, y: number, cache: SampleCache) {
    const key = sampleKey(field, x, y)
    const cached = cache.get(key)
    if (cached !== undefined) {
      return cached
    }
    let value = 0
    switch (field) {
      case 'altitude':
        value = this.altitudeNoise.sample(x, y)
        break
      case 'humidite':
        value = this.humidityNoise.sample(x, y)
        break
      case 'temperature':
        value = this.temperatureNoise.sample(x, y)
        break
      case 'obscurite':
        value = this.obscurityNoise.sample(x, y)
        break
      default:
        value = 0
    }
    cache.set(key, value)
    return value
  }

  private smoothField(
    field: 'altitude' | 'humidite' | 'temperature' | 'obscurite',
    x: number,
    y: number,
    cache: SampleCache,
  ) {
    const { transitions } = this.structure.generationProcedurale
    if (!transitions.douces || transitions.blendRayonTuiles <= 0) {
      return this.sampleField(field, x, y, cache)
    }

    const radius = transitions.blendRayonTuiles
    let total = 0
    let weightSum = 0
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        const manhattan = Math.abs(dx) + Math.abs(dy)
        if (manhattan > radius) continue
        const weight = 1 / (1 + manhattan)
        total += this.sampleField(field, x + dx, y + dy, cache) * weight
        weightSum += weight
      }
    }

    return total / Math.max(1e-5, weightSum)
  }

  private getRiverFactor(x: number, y: number) {
    const riverMask = this.structure.generationProcedurale.masquesGlobaux.riviere
    if (riverMask.type !== 'ridge') {
      return 0
    }
    const noise = this.riverNoise(x / riverMask.echelle, y / riverMask.echelle)
    const ridge = 1 - Math.abs(noise)
    return ridge > riverMask.seuil ? ridge : 0
  }

  private applyRadialFalloff(altitude: number, x: number, y: number) {
    const oceanMask = this.structure.generationProcedurale.masquesGlobaux.bordsOcean
    if (oceanMask.type !== 'radial_falloff') {
      return altitude
    }
    const distance = Math.hypot(x, y)
    const radiusNorm = WORLD_RADIUS_TILES * oceanMask.rayonNorm
    const t = clamp(distance / radiusNorm, 0, 1)
    const falloff = Math.pow(t, oceanMask.puissance)
    return lerp(altitude, 0.18, falloff)
  }

  private resolveBiome(
    values: { altitude: number; humidite: number; temperature: number; obscurite: number },
    riverFactor: number,
  ): {
    biome: BiomeKey
    definition: BiomeDefinition | null
  } {
    const { seuilsAltitude, classificationBiomes } = this.structure.generationProcedurale

    if (values.altitude < seuilsAltitude.eauPeuProfonde) {
      return { biome: 'eau', definition: null }
    }

    if (values.altitude < seuilsAltitude.terreBasse && (values.altitude <= seuilsAltitude.plageSable + 0.025 || riverFactor > 0.45)) {
      return { biome: 'plage', definition: classificationBiomes.plage }
    }

    const priority = classificationBiomes.ordrePriorite
    for (const label of priority) {
      const key = biomeKeyMap[label]
      if (!key || key === 'eau') continue
      const def = classificationBiomes[key as keyof typeof classificationBiomes] as BiomeDefinition | undefined
      if (!def) continue
      if (matchesConditions(def.conditions, values)) {
        return { biome: key, definition: def }
      }
    }

    if (values.altitude < seuilsAltitude.plageSable) {
      return { biome: 'plage', definition: classificationBiomes.plage }
    }

    const fallback = values.humidite >= 0.5 ? classificationBiomes.foret : classificationBiomes.desert
    const fallbackKey = values.humidite >= 0.5 ? 'foret' : 'desert'
    return { biome: fallbackKey, definition: fallback }
  }

  private spawnRessources(biome: BiomeKey, rngSeed: string): TileResource[] {
    const entries = this.structure.generationProcedurale.spawnRessources[biome]
    if (!entries) return []
    const rng = createRng(rngSeed)
    const resources: TileResource[] = []

    const pick = (categorie: keyof typeof entries) => {
      const list = entries[categorie]
      if (!list) return
      for (const item of list) {
        if (rng() < item.proba) {
          resources.push({
            categorie: categorie as TileResource['categorie'],
            type: item.type,
            rendements: item.rendements,
            effet: item.effet,
          })
        }
      }
    }

    pick('arbres')
    pick('rochers')
    pick('veines')
    pick('plantes')
    pick('faune')
    pick('objetsSpeciaux')

    return resources
  }

  private pickDecor(definition: BiomeDefinition | null, rngSeed: string) {
    if (!definition) return [] as string[]
    const rng = createRng(`${rngSeed}:decor`)
    const decor: string[] = []
    const entries = Object.entries(definition.decor)
    for (const [key, proba] of entries) {
      if (typeof proba === 'number' && rng() < proba) {
        decor.push(key)
      }
    }
    return decor
  }

  private pickVariant(definition: BiomeDefinition | null, rngSeed: string) {
    if (!definition || definition.variation.length === 0) return undefined
    const rng = createRng(`${rngSeed}:variant`)
    const index = Math.floor(rng() * definition.variation.length)
    return definition.variation[index]
  }

  private determineMovementCost(biome: BiomeKey) {
    const costs = this.structure.generationProcedurale.transitions.coutCheminementParBiome
    return costs[biome] ?? 1
  }

  private determineCorruption(biome: BiomeKey, obscurite: number) {
    if (biome !== 'zoneObscure') return 0
    return clamp(0.35 + obscurite * 0.6, 0, 1)
  }

  private createTile(globalX: number, globalY: number, cache: SampleCache): TileData {
    const baseValues = {
      altitude: this.smoothField('altitude', globalX, globalY, cache),
      humidite: this.smoothField('humidite', globalX, globalY, cache),
      temperature: this.smoothField('temperature', globalX, globalY, cache),
      obscurite: this.smoothField('obscurite', globalX, globalY, cache),
    }

    let altitude = this.applyRadialFalloff(baseValues.altitude, globalX, globalY)
    const continent = this.continentNoise.sample(globalX, globalY)
    const detail = this.detailNoise.sample(globalX, globalY)
    altitude = clamp(altitude * 0.45 + continent * 0.4 + detail * 0.15)
    const islandBoost = this.computeIslandBoost(globalX, globalY)
    if (islandBoost > 0) {
      altitude = clamp(lerp(altitude, 0.82, islandBoost * 0.35))
    }

    const lagoon = this.lagoonNoise.sample(globalX, globalY)
    if (lagoon > 0.6) {
      altitude = lerp(altitude, 0.18, (lagoon - 0.6) * 0.65)
    }

    let humidity = clamp(baseValues.humidite + this.wetlandNoise.sample(globalX, globalY) * 0.18, 0, 1)
    const temperatureBase = baseValues.temperature
    const temperature = clamp(
      temperatureBase + this.duneNoise.sample(globalX, globalY) * 0.08 - altitude * 0.1 + lagoon * 0.05,
      0,
      1,
    )
    const obscurite = baseValues.obscurite

    const riverFactor = this.getRiverFactor(globalX, globalY)
    if (riverFactor > 0) {
      altitude = lerp(altitude, 0.35, smoothstep(0, 1, riverFactor))
      humidity = clamp(humidity + riverFactor * 0.2, 0, 1)
    }

    const values = { altitude, humidite: humidity, temperature, obscurite }
    const { biome, definition } = this.resolveBiome(values, riverFactor)
    const rngSeed = `${this.seeds.monde}:${globalX}:${globalY}`

    return {
      globalX,
      globalY,
      biome,
      altitude,
      humidite: humidity,
      temperature,
      obscurite,
      variant: this.pickVariant(definition, rngSeed),
      decor: this.pickDecor(definition, rngSeed),
      resources: this.spawnRessources(biome, `${rngSeed}:resources`),
      movementCost: this.determineMovementCost(biome),
      corruptionLevel: this.determineCorruption(biome, obscurite),
      constructionRules: this.structure.generationProcedurale.reglesConstruction[biome] ?? null,
      effetsBiome: definition?.effets ?? undefined,
    }
  }

  private computeIslandBoost(x: number, y: number) {
    const distance = Math.hypot(x * 0.65, y * 0.65)
    const baseRadius = WORLD_RADIUS_TILES * 0.55
    if (distance > baseRadius * 1.6) {
      return 0
    }
    const fade = clamp(1 - distance / (baseRadius * 1.35), 0, 1)
    return Math.pow(fade, 2.2)
  }
}

export const worldGenerator = new WorldGenerator()


