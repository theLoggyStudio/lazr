import type { TileData } from '../world/types'

interface ActionBarProps {
  tile: TileData | null
  onHarvest: () => void
  onBuild: (structureId: string) => void
  builtStructures?: string[]
  canHarvest: boolean
}

const ActionBar = ({ tile, onHarvest, onBuild, builtStructures, canHarvest }: ActionBarProps) => {
  if (!tile) {
    return (
      <div className="action-bar">
        <span>Sélectionnez une tuile pour interagir.</span>
      </div>
    )
  }

  const buildable = tile.constructionRules?.autorise ?? []

  return (
    <div className="action-bar">
      <button type="button" onClick={onHarvest} disabled={!canHarvest}>
        Récolter
      </button>
      {builtStructures && builtStructures.length > 0 ? (
        <span className="built-tag">{builtStructures.join(', ')} en place</span>
      ) : (
        buildable.map((structure) => (
          <button key={structure} type="button" onClick={() => onBuild(structure)}>
            Construire {structure}
          </button>
        ))
      )}
      {buildable.length === 0 && (!builtStructures || builtStructures.length === 0) && (
        <span>Construction indisponible ici.</span>
      )}
    </div>
  )
}

export default ActionBar


