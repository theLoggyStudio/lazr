import { createNoise2D } from 'simplex-noise'
import { createRng } from '../utils/seed'
import type { NoiseConfig } from '../config/worldStructure'

type NoiseFn = (x: number, y: number) => number

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))

export class NoiseField {
  private readonly config: NoiseConfig
  private readonly noise2D: NoiseFn

  constructor(config: NoiseConfig, seed: string) {
    this.config = config
    const rng = createRng(seed)
    this.noise2D = createNoise2D(rng)
  }

  private fbm(x: number, y: number) {
    let value = 0
    let amplitude = 1
    let frequency = 1
    let maxValue = 0

    for (let octave = 0; octave < this.config.octaves; octave += 1) {
      const n = this.noise2D(x * frequency, y * frequency)
      value += n * amplitude
      maxValue += amplitude
      amplitude *= this.config.persistance
      frequency *= this.config.lacunarity
    }

    return value / maxValue
  }

  sample(x: number, y: number) {
    const raw = this.fbm(x / this.config.echelle, y / this.config.echelle)
    return clamp01((raw + 1) / 2)
  }

  sampleRidge(x: number, y: number) {
    const raw = this.fbm(x / this.config.echelle, y / this.config.echelle)
    const ridge = 1 - Math.abs(raw)
    return clamp01(ridge)
  }
}


