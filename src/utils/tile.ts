import type { TileData, TileResource } from '../world/types'

export const makeTileKey = (tile: Pick<TileData, 'globalX' | 'globalY'>) => `${tile.globalX}:${tile.globalY}`

export const makeResourceKey = (
  tile: Pick<TileData, 'globalX' | 'globalY'>,
  resource: TileResource,
  index: number,
) => `${tile.globalX}:${tile.globalY}:${resource.categorie}:${resource.type}:${index}`


