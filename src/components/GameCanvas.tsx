import { useEffect, useRef } from 'react'
import useTerrainTextures from '../hooks/useTerrainTextures'
import useResourceSprites from '../hooks/useResourceSprites'
import type { TileData, PlayerState } from '../world/types'
import { colorFromString } from '../utils/color'
import { makeResourceKey, makeTileKey } from '../utils/tile'

const FALLBACK_COLORS: Record<string, string> = {
  eau: '#2b6cb0',
  plage: '#f4e5b2',
  desert: '#c7a46b',
  foret: '#2f855a',
  zoneObscure: '#3b1f4a',
}

const VARIANT_TINTS: Record<string, string> = {
  sable_clair: '#f9f3d5',
  sable_coquillier: '#f2e2b8',
  dune: '#d2b48c',
  dune_rocheuse: '#b08c5b',
  herbe_mousse: '#3c9b6a',
  sous_bois: '#276749',
  terre_ombre: '#4b2c57',
  lierre_noir: '#301b38',
}

const CORRUPTION_TINT = 'rgba(128, 0, 128, 0.25)'
const RESOURCE_MARK_SIZE = 6
const DECOR_MARK_SIZE = 4
const STRUCTURE_BORDER_COLORS: Record<string, string> = {
  plage: 'rgba(255, 208, 142, 0.45)',
  desert: 'rgba(238, 177, 96, 0.45)',
  foret: 'rgba(76, 187, 116, 0.5)',
  zoneObscure: 'rgba(152, 89, 209, 0.5)',
}
const SUPPORTED_RESOURCE_CATEGORIES = ['arbres', 'rochers', 'plantes', 'veines', 'objetsSpeciaux', 'faune'] as const
type SupportedResourceCategory = (typeof SUPPORTED_RESOURCE_CATEGORIES)[number]

export interface GameCanvasProps {
  tiles: TileData[][]
  origin: { x: number; y: number }
  tileSize: number
  player: PlayerState
  onHoverTile: (tile: TileData | null) => void
  onTileClick: (tile: TileData) => void
  depletedResources: Set<string>
  builtStructures: Map<string, string[]>
}

export const GameCanvas = ({
  tiles,
  origin,
  tileSize,
  player,
  onHoverTile,
  onTileClick,
  depletedResources,
  builtStructures,
}: GameCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const overlayRef = useRef<HTMLCanvasElement | null>(null)
  const { pickTexture } = useTerrainTextures(tileSize)
  const { pickSprite } = useResourceSprites()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const overlay = overlayRef.current
    const overlayContext = overlay?.getContext('2d') ?? null

    const rows = tiles.length
    const cols = rows > 0 ? tiles[0].length : 0

    context.clearRect(0, 0, canvas.width, canvas.height)
    if (overlay && overlayContext) {
      overlayContext.clearRect(0, 0, overlay.width, overlay.height)
    }

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const tile = tiles[y][x]
        const texture = pickTexture(tile.biome, tile.globalX, tile.globalY)
        if (texture) {
          context.drawImage(texture, x * tileSize, y * tileSize)
        } else {
          const baseColor = FALLBACK_COLORS[tile.biome] ?? '#7f7f7f'
          context.fillStyle = baseColor
          context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize)
        }

        if (tile.variant && VARIANT_TINTS[tile.variant]) {
          context.fillStyle = VARIANT_TINTS[tile.variant]
          context.globalAlpha = 0.25
          context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize)
          context.globalAlpha = 1
        }

        if (tile.decor && tile.decor.length > 0) {
          context.fillStyle = 'rgba(255, 255, 255, 0.08)'
          context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize)
        }

        if (tile.biome === 'zoneObscure') {
          context.fillStyle = CORRUPTION_TINT
          context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize)
        }

        // structures / construction hints
        const tileKey = makeTileKey(tile)
        const builtStructure = builtStructures.get(tileKey)

        if (overlayContext && (tile.constructionRules || (builtStructure && builtStructure.length > 0))) {
          const borderColor = STRUCTURE_BORDER_COLORS[tile.biome] ?? 'rgba(255, 255, 255, 0.25)'
          overlayContext.strokeStyle = borderColor
          overlayContext.lineWidth = 1.5
          overlayContext.strokeRect(x * tileSize + 1, y * tileSize + 1, tileSize - 2, tileSize - 2)
        }

        if (overlayContext && builtStructure && builtStructure.length > 0) {
          const slotSize = Math.max(12, Math.floor((tileSize - 12) / builtStructure.length))
          builtStructure.slice(0, 3).forEach((structure, index) => {
            overlayContext.fillStyle = colorFromString(`structure:${structure}`, 0.55)
            const size = Math.min(tileSize - 12, slotSize)
            const offset = 6 + index * (size + 2)
            overlayContext.fillRect(x * tileSize + offset, y * tileSize + 6, size, size)
          })
        }

        // decor markers
        if (overlayContext && tile.decor && tile.decor.length > 0) {
          tile.decor.slice(0, 3).forEach((decorName, index) => {
            const markerColor = colorFromString(`decor:${decorName}`, 0.45)
            const markerX = x * tileSize + tileSize - (DECOR_MARK_SIZE + 2) * (index + 1)
            const markerY = y * tileSize + 3
            overlayContext.fillStyle = markerColor
            overlayContext.fillRect(markerX, markerY, DECOR_MARK_SIZE, DECOR_MARK_SIZE)
          })
        }

        // resource markers
        if (overlayContext && tile.resources.length > 0) {
          tile.resources.slice(0, 3).forEach((resource, index) => {
            const key = makeResourceKey(tile, resource, index)
            const depleted = depletedResources.has(key)
            const spriteCategory = SUPPORTED_RESOURCE_CATEGORIES.includes(resource.categorie as SupportedResourceCategory)
              ? (resource.categorie as SupportedResourceCategory)
              : 'plantes'
            const sprite = depleted ? undefined : pickSprite(spriteCategory, resource.type)
            const markerX = x * tileSize + 3 + (RESOURCE_MARK_SIZE + 2) * index
            const markerY = y * tileSize + tileSize - RESOURCE_MARK_SIZE - 3
            if (sprite) {
              const spriteSize = tileSize * 0.55
              const drawX = x * tileSize + (tileSize - spriteSize) / 2 + (index - 0.5) * (spriteSize * 0.25)
              const drawY = y * tileSize + tileSize - spriteSize - 4
              overlayContext.globalAlpha = depleted ? 0.35 : 0.95
              overlayContext.drawImage(sprite, drawX, drawY, spriteSize, spriteSize)
              overlayContext.globalAlpha = 1
            } else {
              const markerColor = colorFromString(
                `resource:${resource.categorie}:${resource.type}`,
                depleted ? 0.25 : 0.75,
              )
              overlayContext.fillStyle = markerColor
              overlayContext.beginPath()
              overlayContext.roundRect(markerX, markerY, RESOURCE_MARK_SIZE, RESOURCE_MARK_SIZE, 2)
              overlayContext.fill()
              if (depleted) {
                overlayContext.strokeStyle = 'rgba(255, 255, 255, 0.5)'
                overlayContext.lineWidth = 1
                overlayContext.beginPath()
                overlayContext.moveTo(markerX, markerY)
                overlayContext.lineTo(markerX + RESOURCE_MARK_SIZE, markerY + RESOURCE_MARK_SIZE)
                overlayContext.moveTo(markerX + RESOURCE_MARK_SIZE, markerY)
                overlayContext.lineTo(markerX, markerY + RESOURCE_MARK_SIZE)
                overlayContext.stroke()
              }
            }
          })
        }
      }
    }

    // player marker centered
    const centerX = (player.x - origin.x + 0.5) * tileSize
    const centerY = (player.y - origin.y + 0.5) * tileSize
    const targetCtx = overlayRef.current?.getContext('2d') ?? context
    targetCtx.fillStyle = '#ffffff'
    targetCtx.beginPath()
    targetCtx.arc(centerX, centerY, tileSize * 0.3, 0, Math.PI * 2)
    targetCtx.fill()
    targetCtx.lineWidth = 2
    targetCtx.strokeStyle = '#1a202c'
    targetCtx.stroke()
  }, [
    tiles,
    origin.x,
    origin.y,
    tileSize,
    player.x,
    player.y,
    pickTexture,
    depletedResources,
    builtStructures,
    pickSprite,
  ])

  useEffect(() => {
    const overlay = overlayRef.current ?? canvasRef.current
    if (!overlay) return
    const handleMove = (event: MouseEvent) => {
      const rect = overlay.getBoundingClientRect()
      const x = Math.floor(((event.clientX - rect.left) / rect.width) * overlay.width / tileSize)
      const y = Math.floor(((event.clientY - rect.top) / rect.height) * overlay.height / tileSize)
      if (tiles[y] && tiles[y][x]) {
        onHoverTile(tiles[y][x])
      } else {
        onHoverTile(null)
      }
    }
    const handleLeave = () => onHoverTile(null)
    const handleClick = (event: MouseEvent) => {
      const rect = overlay.getBoundingClientRect()
      const x = Math.floor(((event.clientX - rect.left) / rect.width) * overlay.width / tileSize)
      const y = Math.floor(((event.clientY - rect.top) / rect.height) * overlay.height / tileSize)
      if (tiles[y] && tiles[y][x]) {
        onTileClick(tiles[y][x])
      }
    }
    overlay.addEventListener('mousemove', handleMove)
    overlay.addEventListener('mouseleave', handleLeave)
    overlay.addEventListener('click', handleClick)
    return () => {
      overlay.removeEventListener('mousemove', handleMove)
      overlay.removeEventListener('mouseleave', handleLeave)
      overlay.removeEventListener('click', handleClick)
    }
  }, [tiles, onHoverTile, tileSize, onTileClick])

  const height = tiles.length * tileSize
  const width = (tiles[0]?.length ?? 0) * tileSize

  return (
    <div className="game-canvas-wrapper">
      <canvas ref={canvasRef} width={width} height={height} className="game-canvas base" />
      <canvas ref={overlayRef} width={width} height={height} className="game-canvas overlay" />
    </div>
  )
}

export default GameCanvas


