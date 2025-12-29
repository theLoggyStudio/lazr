import { useEffect, useMemo, useState } from 'react'
import treeSprite from '../assets/foret/Arbre.png'
import rockSprite1 from '../assets/roches/roche_midi1.png'
import rockSprite2 from '../assets/roches/roche_midi2.png'
import rockSprite3 from '../assets/roches/roche_midi3.png'
import rockSprite4 from '../assets/roches/roche_midi4.png'
import rockSprite5 from '../assets/roches/roche_midi5.png'

type SpriteCategory = 'arbres' | 'rochers' | 'plantes' | 'veines' | 'objetsSpeciaux' | 'faune'

const SPRITE_SOURCES: Record<SpriteCategory, string[]> = {
  arbres: [treeSprite],
  rochers: [rockSprite1, rockSprite2, rockSprite3, rockSprite4, rockSprite5],
  plantes: [],
  veines: [rockSprite4, rockSprite5],
  objetsSpeciaux: [],
  faune: [],
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Impossible de charger ${src}`))
    img.src = src
  })

export const useResourceSprites = () => {
  const [sprites, setSprites] = useState<Record<SpriteCategory, HTMLImageElement[]>>({
    arbres: [],
    rochers: [],
    plantes: [],
    veines: [],
    objetsSpeciaux: [],
    faune: [],
  })

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const entries = await Promise.all(
          (Object.keys(SPRITE_SOURCES) as SpriteCategory[]).map(async (category) => {
            const sources = SPRITE_SOURCES[category]
            if (sources.length === 0) {
              return [category, []] as const
            }
            const images = await Promise.all(sources.map((src) => loadImage(src)))
            return [category, images] as const
          }),
        )
        if (cancelled) return
        const next = entries.reduce(
          (acc, [category, images]) => ({
            ...acc,
            [category]: images,
          }),
          sprites,
        )
        setSprites(next)
      } catch (error) {
        console.warn('[resource-sprites]', error)
      }
    }
    load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pickSprite = useMemo(
    () =>
      (category: SpriteCategory, identifier: string) => {
        const images = sprites[category]
        if (!images || images.length === 0) {
          return undefined
        }
        const hash = Math.abs(
          Array.from(identifier).reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) | 0, 7),
        )
        return images[hash % images.length]
      },
    [sprites],
  )

  return { pickSprite }
}

export default useResourceSprites


