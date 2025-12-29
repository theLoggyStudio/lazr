import type { TileData } from '../world/types'
import { makeResourceKey, makeTileKey } from '../utils/tile'

interface TileTooltipProps {
  tile: TileData | null
  depletedResources: Set<string>
  builtStructures: Map<string, string[]>
}

const formatPercent = (value: number) => `${Math.round(value * 100)}%`

const TileTooltip = ({ tile, depletedResources, builtStructures }: TileTooltipProps) => {
  if (!tile) {
    return (
      <div className="tile-tooltip">
        <span>Sélectionnez une tuile pour afficher les détails.</span>
      </div>
    )
  }

  return (
    <div className="tile-tooltip">
      <h2>
        Tuile ({tile.globalX}, {tile.globalY}) — {tile.biome.toUpperCase()}
      </h2>
      <div className="metrics">
        <div>Altitude : {formatPercent(tile.altitude)}</div>
        <div>Humidité : {formatPercent(tile.humidite)}</div>
        <div>Température : {formatPercent(tile.temperature)}</div>
        <div>Obscurité : {formatPercent(tile.obscurite)}</div>
      </div>
      {builtStructures.has(makeTileKey(tile)) && (
        <div className="structure-active">
          <strong>Structures présentes :</strong> {builtStructures.get(makeTileKey(tile))?.join(', ')}
        </div>
      )}
      <div className="movement">
        <strong>Coût de déplacement :</strong>{' '}
        {tile.movementCost >= 9999 ? 'Infranchissable' : tile.movementCost.toFixed(2)}
      </div>
      {tile.decor && tile.decor.length > 0 && (
        <div className="decor">
          <strong>Décor :</strong> {tile.decor.join(', ')}
        </div>
      )}
      {tile.resources.length > 0 && (
        <div className="resources">
          <strong>Ressources :</strong>
          <ul>
            {tile.resources.map((resource, index) => {
              const key = makeResourceKey(tile, resource, index)
              const depleted = depletedResources.has(key)
              return (
                <li key={`${resource.type}-${index}`} className={depleted ? 'depleted' : undefined}>
                  {resource.categorie} — {resource.type}
                  {resource.rendements && (
                    <span>
                      {' '}
                      (
                      {Object.entries(resource.rendements)
                        .map(([name, [min, max]]) => `${name} ${min}-${max}`)
                        .join(', ')}
                      )
                    </span>
                  )}
                  {resource.effet && <span> — {resource.effet}</span>}
                  {depleted && <span> — Épuisé</span>}
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {tile.constructionRules && (
        <div className="construction">
          <strong>Construction :</strong>
          <div>Plans autorisés : {tile.constructionRules.autorise.join(', ') || 'Aucun'}</div>
          {tile.constructionRules.malusSoliditePct !== undefined && (
            <div>Malus solidité : {tile.constructionRules.malusSoliditePct}%</div>
          )}
          {tile.constructionRules.entretienBonusPct !== undefined && (
            <div>Entretien : {tile.constructionRules.entretienBonusPct}%</div>
          )}
          {tile.constructionRules.camouflageBonusPct !== undefined && (
            <div>Camouflage : +{tile.constructionRules.camouflageBonusPct}%</div>
          )}
          {tile.constructionRules.usureAccruePct !== undefined && (
            <div>Usure accrue : +{tile.constructionRules.usureAccruePct}%</div>
          )}
          {tile.constructionRules.besoinLumierePourConstruire && (
            <div>Nécessite une source de lumière pour bâtir.</div>
          )}
        </div>
      )}
      {tile.effetsBiome && (
        <div className="biome-effects">
          <strong>Effets de biome :</strong>
          <ul>
            {tile.effetsBiome.luminositeLocale !== undefined && (
              <li>Luminosité locale : {formatPercent(tile.effetsBiome.luminositeLocale)}</li>
            )}
            {tile.effetsBiome.brumeRampante && <li>Présence de brume rampante</li>}
            {tile.effetsBiome.debuffVision !== undefined && (
              <li>Malus de vision : {Math.round(tile.effetsBiome.debuffVision * 100)}%</li>
            )}
            {tile.effetsBiome.corruptionPropagée?.actif && (
              <li>
                Corruption propagée : {tile.effetsBiome.corruptionPropagée.parMinutePct}%/min — Bloqué par{' '}
                {tile.effetsBiome.corruptionPropagée.bloqueePar.join(', ')}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}

export default TileTooltip


