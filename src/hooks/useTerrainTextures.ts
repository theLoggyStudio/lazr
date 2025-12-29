import { useEffect, useMemo, useState } from 'react'
import sea from '../assets/sea-midi.gif'
import clearing from '../assets/foret/plaine-midi.png'
import type { BiomeKey } from '../world/types'

type TextureAtlas = Record<BiomeKey, HTMLCanvasElement[]>

const assetSources: Record<
  BiomeKey,
  {
    srcs: string[]
    tint?: string
  }
> = {
  eau: { srcs: [sea] },
  plage: { srcs: [clearing], tint: 'rgba(239, 214, 150, 0.52)' },
  desert: { srcs: [clearing], tint: 'rgba(214, 170, 98, 0.65)' },
  foret: { srcs: [clearing], tint: 'rgba(46, 150, 101, 0.45)' },
  zoneObscure: { srcs: [clearing], tint: 'rgba(82, 55, 112, 0.6)' },
}

const createImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Impossible de charger ${src}`))
    img.src = src
  })

const bakeTexture = (img: HTMLImageElement, tileSize: number, tint?: string) => {
  const canvas = document.createElement('canvas')
  canvas.width = tileSize
  canvas.height = tileSize
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return canvas
  }
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(img, 0, 0, tileSize, tileSize)
  if (tint) {
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = tint
    ctx.fillRect(0, 0, tileSize, tileSize)
    ctx.globalCompositeOperation = 'source-over'
  }
  return canvas
}

const emptyAtlas: TextureAtlas = {
  eau: [],
  plage: [],
  desert: [],
  foret: [],
  zoneObscure: [],
}

const hashCoord = (x: number, y: number) => {
  const hash = (x * 73856093) ^ (y * 19349663)
  return Math.abs(hash)
}

export const useTerrainTextures = (tileSize: number) => {
  const [atlas, setAtlas] = useState<TextureAtlas>(emptyAtlas)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const entries = await Promise.all(
          (Object.keys(assetSources) as BiomeKey[]).map(async (biome) => {
            const { srcs, tint } = assetSources[biome]
            const images = await Promise.all(srcs.map((src) => createImage(src)))
            const baked = images.map((img) => bakeTexture(img, tileSize, tint))
            return [biome, baked] as const
          }),
        )
        if (cancelled) return
        const next = entries.reduce<TextureAtlas>(
          (acc, [biome, textures]) => ({
            ...acc,
            [biome]: textures,
          }),
          emptyAtlas,
        )
        setAtlas(next)
        setReady(true)
      } catch (error) {
        console.warn('[terrain-textures]', error)
        if (!cancelled) {
          setAtlas(emptyAtlas)
          setReady(false)
        }
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [tileSize])

  const pickTexture = useMemo(
    () =>
      (biome: BiomeKey, x: number, y: number) => {
        const textures = atlas[biome]
        if (!textures || textures.length === 0) {
          return undefined
        }
        const index = hashCoord(x, y) % textures.length
        return textures[index]
      },
    [atlas],
  )

  return { atlas, pickTexture, ready }
}

export default useTerrainTextures


