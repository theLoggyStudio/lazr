import { useCallback, useEffect, useMemo, useState } from 'react'
import GameCanvas from './components/GameCanvas'
import MiniMap from './components/MiniMap'
import TileTooltip from './components/TileTooltip'
import CorruptionIndicator from './components/CorruptionIndicator'
import EventFeed from './components/EventFeed'
import InventoryPanel from './components/InventoryPanel'
import ActionBar from './components/ActionBar'
import EventLogPanel, { type EventLogEntry } from './components/EventLogPanel'
import { worldGenerator } from './world/WorldGenerator'
import { TILE_SIZE, VISIBLE_DIAMETER, type PlayerState, type TileData } from './world/types'
import useBiomeEvents from './hooks/useBiomeEvents'
import { createRng } from './utils/seed'
import { makeResourceKey, makeTileKey } from './utils/tile'
import './App.css'

const VISIBLE_RADIUS = Math.floor(VISIBLE_DIAMETER / 2)

interface VisiblePayload {
  tiles: TileData[][]
  origin: { x: number; y: number }
}

const computeVisibleTiles = (player: PlayerState): VisiblePayload => {
  const startX = player.x - VISIBLE_RADIUS
  const startY = player.y - VISIBLE_RADIUS
  const tiles: TileData[][] = []
  for (let y = 0; y < VISIBLE_DIAMETER; y += 1) {
    const row: TileData[] = []
    for (let x = 0; x < VISIBLE_DIAMETER; x += 1) {
      row.push(worldGenerator.getTile(startX + x, startY + y))
    }
    tiles.push(row)
  }
  return { tiles, origin: { x: startX, y: startY } }
}

const isWalkable = (tile: TileData) => tile.movementCost < 9999

const findSpawnPosition = () => {
  const maxRadius = 240
  const centerTile = worldGenerator.getTile(0, 0)
  if (isWalkable(centerTile)) {
    return { x: centerTile.globalX, y: centerTile.globalY }
  }
  for (let radius = 1; radius <= maxRadius; radius += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      for (let dy = -radius; dy <= radius; dy += 1) {
        if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) {
          continue
        }
        const tile = worldGenerator.getTile(dx, dy)
        if (isWalkable(tile)) {
          return { x: tile.globalX, y: tile.globalY }
        }
      }
    }
  }
  return { x: centerTile.globalX, y: centerTile.globalY }
}

const BUILD_COSTS: Record<string, Record<string, number>> = {
  mur_bois: { Bois: 4 },
  tour_bois: { Bois: 6, 'Feuilles': 2 },
  balise_lumiere: { 'Éclats': 2, Fibre: 1 },
  mur_pierre: { Pierre: 5 },
  mur_fer: { Pierre: 3, 'Minerai de fer': 4 },
  tour_avancee: { Pierre: 4, 'Éclats': 3 },
  forge: { Pierre: 6, 'Minerai de fer': 3 },
  etabli: { Bois: 3, Fibre: 2 },
}

function App() {
  const spawn = useMemo(findSpawnPosition, [])
  const [player, setPlayer] = useState<PlayerState>({ x: spawn.x, y: spawn.y, visionRadius: VISIBLE_RADIUS })
  const [hoverTile, setHoverTile] = useState<TileData | null>(() => worldGenerator.getTile(spawn.x, spawn.y))
  const [selectedTile, setSelectedTile] = useState<TileData>(() => worldGenerator.getTile(spawn.x, spawn.y))
  const [depletedResources, setDepletedResources] = useState<Set<string>>(new Set())
  const [builtStructures, setBuiltStructures] = useState<Map<string, string[]>>(new Map())
  const [inventory, setInventory] = useState<Record<string, number>>({})
  const [eventLog, setEventLog] = useState<EventLogEntry[]>([])
  const [isMapVisible, setMapVisible] = useState(false)

  const currentTile = useMemo(() => worldGenerator.getTile(player.x, player.y), [player.x, player.y])
  const events = useBiomeEvents(currentTile.biome)

  const { tiles, origin } = useMemo(() => computeVisibleTiles(player), [player])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      let dx = 0
      let dy = 0
      switch (event.key) {
        case 'ArrowUp':
        case 'z':
        case 'Z':
        case 'w':
        case 'W':
          dy = -1
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          dy = 1
          break
        case 'ArrowLeft':
        case 'q':
        case 'Q':
        case 'a':
        case 'A':
          dx = -1
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          dx = 1
          break
        case 'm':
        case 'M':
          setMapVisible((prev) => !prev)
          return
        default:
          return
      }
      event.preventDefault()
      if (dx === 0 && dy === 0) return
      setPlayer((prev) => {
        const candidate: PlayerState = { ...prev, x: prev.x + dx, y: prev.y + dy }
        const candidateTile = worldGenerator.getTile(candidate.x, candidate.y)
        if (candidateTile.movementCost >= 9999) {
          return prev
        }
        setHoverTile(candidateTile)
        setSelectedTile(candidateTile)
        return candidate
      })
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const appendEvent = useCallback(
    (message: string, options?: { biome?: string; kind?: EventLogEntry['kind'] }) => {
      setEventLog((prev) => [
        ...prev,
        {
          id: `${Date.now()}:${Math.random().toString(16).slice(2)}`,
          timestamp: Date.now(),
          message,
          biome: options?.biome,
          kind: options?.kind ?? 'info',
        },
      ])
    },
    [],
  )

  const handleHarvest = useCallback(
    (tile: TileData) => {
      if (!tile) return
      const harvestedKeys: string[] = []
      const loot: { name: string; amount: number }[] = []
      const fauna: string[] = []

      tile.resources.forEach((resource, index) => {
        const key = makeResourceKey(tile, resource, index)
        if (depletedResources.has(key)) {
          return
        }
        harvestedKeys.push(key)
        if (resource.categorie === 'faune') {
          fauna.push(resource.type)
          return
        }
        if (!resource.rendements) {
          return
        }
        const rng = createRng(`${tile.globalX}:${tile.globalY}:${resource.type}:${performance.now()}`)
        Object.entries(resource.rendements).forEach(([name, [min, max]]) => {
          const clampedMin = Math.max(0, Math.floor(min))
          const clampedMax = Math.max(clampedMin, Math.floor(max))
          const amount = clampedMin + Math.floor(rng() * (clampedMax - clampedMin + 1))
          if (amount > 0) {
            loot.push({ name, amount })
          }
        })
      })

      if (harvestedKeys.length === 0) {
        appendEvent('Cette tuile ne contient rien de récoltable.', { biome: tile.biome, kind: 'info' })
        return
      }

      setDepletedResources((prev) => {
        const next = new Set(prev)
        harvestedKeys.forEach((key) => next.add(key))
        return next
      })

      if (loot.length > 0) {
        setInventory((prev) => {
          const next = { ...prev }
          loot.forEach(({ name, amount }) => {
            next[name] = (next[name] ?? 0) + amount
          })
          return next
        })
        appendEvent(
          `Récolte : ${loot.map(({ name, amount }) => `${amount} ${name}`).join(', ')}`,
          { biome: tile.biome, kind: 'harvest' },
        )
      } else {
        appendEvent('La récolte n’a rien donné.', { biome: tile.biome, kind: 'info' })
      }

      if (fauna.length > 0) {
        appendEvent(`Faune observée : ${fauna.join(', ')}`, { biome: tile.biome, kind: 'faune' })
      }
    },
    [appendEvent, depletedResources],
  )

  const handleBuild = useCallback(
    (tile: TileData, structureId: string) => {
      if (!tile.constructionRules || !tile.constructionRules.autorise.includes(structureId)) {
        appendEvent(`Impossible de construire ${structureId} ici.`, { biome: tile.biome, kind: 'info' })
        return
      }
      const tileKey = makeTileKey(tile)
      const existing = builtStructures.get(tileKey) ?? []
      if (existing.includes(structureId)) {
        appendEvent(`${structureId} est déjà présent sur cette tuile.`, { biome: tile.biome, kind: 'info' })
        return
      }
      if (
        tile.constructionRules.besoinLumierePourConstruire &&
        structureId !== 'balise_lumiere' &&
        !existing.includes('balise_lumiere')
      ) {
        appendEvent('Une balise de lumière est nécessaire avant de construire ici.', {
          biome: tile.biome,
          kind: 'info',
        })
        return
      }

      const cost = BUILD_COSTS[structureId] ?? {}
      const missing: string[] = []
      Object.entries(cost).forEach(([resourceName, required]) => {
        const available = inventory[resourceName] ?? 0
        if (available < required) {
          missing.push(`${resourceName} (${required - available} manquant)`)
        }
      })
      if (missing.length > 0) {
        appendEvent(`Ressources insuffisantes : ${missing.join(', ')}`, { biome: tile.biome, kind: 'info' })
        return
      }

      if (Object.keys(cost).length > 0) {
        setInventory((prev) => {
          const next = { ...prev }
          Object.entries(cost).forEach(([resourceName, required]) => {
            next[resourceName] = Math.max(0, (next[resourceName] ?? 0) - required)
          })
          return next
        })
      }

      setBuiltStructures((prev) => {
        const next = new Map(prev)
        const list = next.get(tileKey)?.slice() ?? []
        list.push(structureId)
        next.set(tileKey, list)
        return next
      })

      appendEvent(`Construction de ${structureId} terminée.`, { biome: tile.biome, kind: 'build' })
    },
    [appendEvent, builtStructures, inventory],
  )

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>LAZR — Monde procédural</h1>
        <div className="header-actions">
          <span>Déplacements : ZQSD / WSAD / Flèches</span>
          <span>Carte : M</span>
        </div>
      </header>
      <main className="app-main">
        <section className="game-panel">
          <GameCanvas
            tiles={tiles}
            origin={origin}
            tileSize={TILE_SIZE}
            player={player}
            onHoverTile={setHoverTile}
            onTileClick={(tile) => {
              setSelectedTile(tile)
              setHoverTile(tile)
            }}
            depletedResources={depletedResources}
            builtStructures={builtStructures}
          />
          <MiniMap tiles={tiles} player={player} origin={origin} isVisible={isMapVisible} />
        </section>
        <aside className="info-panel">
          <TileTooltip
            tile={hoverTile ?? selectedTile ?? currentTile}
            depletedResources={depletedResources}
            builtStructures={builtStructures}
          />
          <ActionBar
            tile={selectedTile}
            canHarvest={
              selectedTile.resources.some((resource, index) => {
                const key = makeResourceKey(selectedTile, resource, index)
                return !depletedResources.has(key)
              }) || false
            }
            onHarvest={() => handleHarvest(selectedTile)}
            onBuild={(structureId) => handleBuild(selectedTile, structureId)}
            builtStructures={builtStructures.get(makeTileKey(selectedTile))}
          />
          {currentTile.biome === 'zoneObscure' && (
            <CorruptionIndicator
              corruptionLevel={currentTile.corruptionLevel}
              needsLight={Boolean(currentTile.constructionRules?.besoinLumierePourConstruire)}
            />
          )}
          <InventoryPanel inventory={inventory} />
          <EventLogPanel events={eventLog} />
          <EventFeed events={events} />
        </aside>
      </main>
    </div>
  )
}

export default App
