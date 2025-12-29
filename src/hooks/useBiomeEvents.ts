import { useEffect, useRef, useState } from 'react'
import { worldStructure } from '../config/worldStructure'
import { createRng } from '../utils/seed'
import type { BiomeKey, GameEvent } from '../world/types'

const chooseEvent = (biome: BiomeKey) => {
  const events = worldStructure.generationProcedurale.evenementsDynamiques[biome]
  if (!events || events.length === 0) return null
  const rng = createRng(`${biome}:${Date.now()}`)
  const index = Math.floor(rng() * events.length)
  return events[index]
}

const computeDuration = (biome: BiomeKey, seed: string) => {
  const events = worldStructure.generationProcedurale.evenementsDynamiques[biome]
  if (!events || events.length === 0) return 15000
  const rng = createRng(seed)
  const def = events[Math.floor(rng() * events.length)]
  if (def.dureeSec) {
    const [min, max] = def.dureeSec
    return (min + (max - min) * rng()) * 1000
  }
  if (def.periodeMin) {
    return def.periodeMin * 60000 * 0.35
  }
  return 20000
}

export const useBiomeEvents = (biome: BiomeKey) => {
  const [events, setEvents] = useState<GameEvent[]>([])
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    setEvents([])
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (!biome || biome === 'eau') return () => {}

    const planifier = () => {
      const def = chooseEvent(biome)
      if (!def) return
      const now = performance.now()
      const duration = computeDuration(biome, `${def.type}:${now}`)
      const event: GameEvent = {
        id: `${biome}:${def.type}:${now}`,
        biome,
        type: def.type,
        description: def.effet,
        startedAt: now,
        endsAt: now + duration,
      }
      setEvents((prev) => [...prev.filter((e) => e.endsAt > now), event])
      timerRef.current = window.setTimeout(() => {
        setEvents((prev) => prev.filter((e) => e.id !== event.id))
        planifier()
      }, duration)
    }

    timerRef.current = window.setTimeout(planifier, 6000)

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [biome])

  return events
}

export default useBiomeEvents


