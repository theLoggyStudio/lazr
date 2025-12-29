import { useEffect, useRef } from 'react'
import type { TileData, PlayerState } from '../world/types'

const MINI_TILE_SIZE = 6

export interface MiniMapProps {
  tiles: TileData[][]
  player: PlayerState
  origin: { x: number; y: number }
  isVisible: boolean
}

const BIOME_MINI_COLORS: Record<string, string> = {
  eau: '#2c5282',
  plage: '#f6e9c3',
  desert: '#d2b98b',
  foret: '#38a169',
  zoneObscure: '#553c9a',
}

const MiniMap = ({ tiles, player, origin, isVisible }: MiniMapProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    context.clearRect(0, 0, canvas.width, canvas.height)

    for (let y = 0; y < tiles.length; y += 1) {
      for (let x = 0; x < tiles[y].length; x += 1) {
        const tile = tiles[y][x]
        context.fillStyle = BIOME_MINI_COLORS[tile.biome] ?? '#718096'
        context.fillRect(x * MINI_TILE_SIZE, y * MINI_TILE_SIZE, MINI_TILE_SIZE, MINI_TILE_SIZE)
      }
    }

    const px = (player.x - origin.x + 0.5) * MINI_TILE_SIZE
    const py = (player.y - origin.y + 0.5) * MINI_TILE_SIZE
    context.fillStyle = '#ffffff'
    context.beginPath()
    context.arc(px, py, MINI_TILE_SIZE * 0.4, 0, Math.PI * 2)
    context.fill()
  }, [tiles, player.x, player.y, origin.x, origin.y])

  const height = tiles.length * MINI_TILE_SIZE
  const width = (tiles[0]?.length ?? 0) * MINI_TILE_SIZE

  return (
    <div className={`mini-map ${isVisible ? 'visible' : 'hidden'}`}>
      <canvas ref={canvasRef} width={width} height={height} />
      <div className="mini-map-legend">
        <span className="legend-title">Biomes</span>
        <div className="legend-row">
          <span className="legend-color eau" /> Eau
        </div>
        <div className="legend-row">
          <span className="legend-color plage" /> Plage
        </div>
        <div className="legend-row">
          <span className="legend-color desert" /> Désert
        </div>
        <div className="legend-row">
          <span className="legend-color foret" /> Forêt
        </div>
        <div className="legend-row">
          <span className="legend-color zoneObscure" /> Zone Obscure
        </div>
      </div>
    </div>
  )
}

export default MiniMap


