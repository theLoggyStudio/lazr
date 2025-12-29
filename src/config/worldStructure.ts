export type NoiseType = 'simplex'

export interface NoiseConfig {
  type: NoiseType
  echelle: number
  octaves: number
  persistance: number
  lacunarity: number
}

export interface RadialFalloffMask {
  type: 'radial_falloff'
  rayonNorm: number
  puissance: number
}

export interface RidgeMask {
  type: 'ridge'
  echelle: number
  seuil: number
}

export type GlobalMask = RadialFalloffMask | RidgeMask

export interface SpawnEntry {
  type: string
  proba: number
  rendements?: Record<string, [number, number]>
  effet?: string
}

export interface BiomeDecor {
  probArbres?: number
  probBuissons?: number
  probSouches?: number
  probGalets?: number
  probCoquilles?: number
  probPalmiers?: number
  probCactus?: number
  probRochersSecs?: number
  probRuines?: number
  probRochers?: number
  probChampignonsLumineux?: number
  probRacinesNoires?: number
  probMonolithes?: number
}

export interface BiomeConditions {
  altitudeMin?: number
  altitudeMax?: number
  humiditeMin?: number
  humiditeMax?: number
  temperatureMin?: number
  temperatureMax?: number
  obscuriteMin?: number
  obscuriteMax?: number
}

export interface BiomeDefinition {
  conditions: BiomeConditions
  tuile: string
  variation: string[]
  decor: BiomeDecor
  effets?: {
    luminositeLocale?: number
    brumeRampante?: boolean
    debuffVision?: number
    corruptionPropagée?: {
      actif: boolean
      parMinutePct: number
      bloqueePar: string[]
    }
  }
}

export interface ConstructionRules {
  autorise: string[]
  malusSoliditePct?: number
  entretienBonusPct?: number
  camouflageBonusPct?: number
  besoinLumierePourConstruire?: boolean
  usureAccruePct?: number
}

export interface EvenementDynamique {
  type: string
  periodeMin?: number
  dureeSec?: [number, number]
  effet: string
}

export interface WorldStructure {
  generationProcedurale: {
    graines: Record<string, string>
    bruits: Record<string, NoiseConfig>
    masquesGlobaux: Record<string, GlobalMask>
    seuilsAltitude: {
      eauPeuProfonde: number
      plageSable: number
      terreBasse: number
      terreMoyenne: number
      terreHaute: number
    }
    classificationBiomes: {
      regle: string
      ordrePriorite: string[]
      plage: BiomeDefinition
      desert: BiomeDefinition
      foret: BiomeDefinition
      zoneObscure: BiomeDefinition
    }
    transitions: {
      douces: boolean
      blendRayonTuiles: number
      lissageMarchable: boolean
      coutCheminementParBiome: Record<string, number>
    }
    spawnRessources: Record<
      string,
      {
        arbres?: SpawnEntry[]
        rochers?: SpawnEntry[]
        veines?: SpawnEntry[]
        plantes?: SpawnEntry[]
        faune?: SpawnEntry[]
        objetsSpeciaux?: SpawnEntry[]
      }
    >
    reglesConstruction: Record<string, ConstructionRules>
    evenementsDynamiques: Record<string, EvenementDynamique[]>
  }
  capacitesCarte: string[]
  fonctionnalitesUI: string[]
}

export const worldStructure: WorldStructure = {
  generationProcedurale: {
    graines: {
      monde: 'auto|UUID',
      altitude: 'auto|UUID',
      humidite: 'auto|UUID',
      temperature: 'auto|UUID',
      obscurite: 'auto|UUID',
    },
    bruits: {
      altitude: { type: 'simplex', echelle: 140, octaves: 4, persistance: 0.5, lacunarity: 2.0 },
      humidite: { type: 'simplex', echelle: 220, octaves: 3, persistance: 0.55, lacunarity: 2.0 },
      temperature: { type: 'simplex', echelle: 260, octaves: 3, persistance: 0.6, lacunarity: 2.2 },
      obscurite: { type: 'simplex', echelle: 300, octaves: 2, persistance: 0.7, lacunarity: 1.9 },
    },
    masquesGlobaux: {
      bordsOcean: { type: 'radial_falloff', rayonNorm: 0.9, puissance: 2.2 },
      riviere: { type: 'ridge', echelle: 180, seuil: 0.72 },
    },
    seuilsAltitude: {
      eauPeuProfonde: 0.42,
      plageSable: 0.45,
      terreBasse: 0.52,
      terreMoyenne: 0.68,
      terreHaute: 0.82,
    },
    classificationBiomes: {
      regle: 'biome = f(altitude, humidite, temperature, obscurite)',
      ordrePriorite: ['Zone Obscure', 'Plage', 'Desert', 'Foret'],
      plage: {
        conditions: {
          altitudeMin: 0.45,
          altitudeMax: 0.52,
          humiditeMin: 0.35,
          temperatureMin: 0.55,
        },
        tuile: 'sable',
        variation: ['sable_clair', 'sable_coquillier'],
        decor: { probGalets: 0.08, probCoquilles: 0.05, probPalmiers: 0.03 },
      },
      desert: {
        conditions: {
          altitudeMin: 0.52,
          humiditeMax: 0.35,
          temperatureMin: 0.65,
        },
        tuile: 'sable_brule',
        variation: ['dune', 'dune_rocheuse'],
        decor: { probCactus: 0.04, probRochersSecs: 0.03, probRuines: 0.01 },
      },
      foret: {
        conditions: {
          altitudeMin: 0.52,
          humiditeMin: 0.45,
          temperatureMin: 0.4,
          temperatureMax: 0.75,
        },
        tuile: 'herbe_dense',
        variation: ['herbe_mousse', 'sous_bois'],
        decor: { probArbres: 0.08, probBuissons: 0.06, probSouches: 0.02 },
      },
      zoneObscure: {
        conditions: {
          obscuriteMin: 0.62,
        },
        tuile: 'terre_corrompue',
        variation: ['terre_ombre', 'lierre_noir'],
        decor: { probChampignonsLumineux: 0.05, probRacinesNoires: 0.04, probMonolithes: 0.01 },
        effets: {
          luminositeLocale: 0.6,
          brumeRampante: true,
          debuffVision: -0.2,
          corruptionPropagée: { actif: true, parMinutePct: 0.5, bloqueePar: ['mur_pierre', 'mur_fer', 'balise_lumiere'] },
        },
      },
    },
    transitions: {
      douces: true,
      blendRayonTuiles: 2,
      lissageMarchable: true,
      coutCheminementParBiome: {
        plage: 1.0,
        desert: 1.15,
        foret: 1.1,
        zoneObscure: 1.25,
        eau: 9999,
      },
    },
    spawnRessources: {
      plage: {
        arbres: [{ type: 'palmier', proba: 0.03, rendements: { Bois: [1, 3], 'Sève': [0, 1], Feuilles: [1, 2] } }],
        rochers: [{ type: 'galet', proba: 0.05, rendements: { Pierre: [1, 2], Poudre: [0, 1] } }],
        faune: [{ type: 'crabe', proba: 0.02 }],
      },
      desert: {
        arbres: [],
        rochers: [{ type: 'roche_seche', proba: 0.03, rendements: { Pierre: [2, 4], Poudre: [1, 2] } }],
        veines: [{ type: 'fer_fragile', proba: 0.01, rendements: { 'Minerai de fer': [1, 2] } }],
        plantes: [{ type: 'cactus', proba: 0.04, rendements: { Herbes: [0, 1], 'Sève': [0, 1] } }],
      },
      foret: {
        arbres: [
          { type: 'chene', proba: 0.05, rendements: { Bois: [2, 5], 'Sève': [0, 2], Feuilles: [1, 3] } },
          { type: 'pin', proba: 0.03, rendements: { Bois: [2, 4], 'Mauvaise Sève': [0, 1] } },
        ],
        rochers: [{ type: 'roche_mousse', proba: 0.02, rendements: { Pierre: [1, 3] } }],
        plantes: [{ type: 'fibre', proba: 0.05, rendements: { Fibre: [1, 3] } }],
      },
      zoneObscure: {
        arbres: [{ type: 'arbre_noir', proba: 0.04, rendements: { Bois: [1, 3], 'Mauvaise Sève': [1, 2] } }],
        rochers: [{ type: 'obsidienne', proba: 0.015, rendements: { Pierre: [1, 2], 'Éclats': [1, 2] } }],
        plantes: [{ type: 'myco_lumineux', proba: 0.03, rendements: { Herbes: [1, 2], Fibre: [0, 1] } }],
        objetsSpeciaux: [{ type: 'monolithe', proba: 0.005, effet: 'événements d’ombre' }],
      },
    },
    reglesConstruction: {
      plage: { autorise: ['mur_bois', 'tour_bois', 'balise_lumiere'], malusSoliditePct: -5 },
      desert: { autorise: ['mur_pierre', 'forge'], entretienBonusPct: -10 },
      foret: { autorise: ['mur_bois', 'tour_bois', 'etabli'], camouflageBonusPct: 5 },
      zoneObscure: {
        autorise: ['mur_pierre', 'mur_fer', 'balise_lumiere', 'tour_avancee'],
        besoinLumierePourConstruire: true,
        usureAccruePct: 20,
      },
    },
    evenementsDynamiques: {
      plage: [{ type: 'marée', periodeMin: 12, effet: 'révèle/recouvre tuiles basses' }],
      desert: [{ type: 'tempete_sable', dureeSec: [30, 60], effet: 'réduit vision, dégâts mineurs aux structures non protégées' }],
      foret: [{ type: 'brouillard_matinal', dureeSec: [45, 90], effet: 'disperse faune, bonus récolte fibre' }],
      zoneObscure: [{ type: 'vague_ombre', dureeSec: [20, 40], effet: 'augmentation corruption, apparition entités d’ombre' }],
    },
  },
  capacitesCarte: [
    'Générer procéduralement un monde infini par chunks 100x100 (Simplex Noise, graines distinctes)',
    'Classifier les biomes Plage, Désert, Forêt, Zone Obscure via altitude/humidité/température/obscurité',
    'Transitions lissées entre biomes (blend 2 tuiles), coûts de cheminement différenciés',
    'Règles de spawn par biome (ressources, décor, faune, objets spéciaux)',
    'Événements dynamiques par biome (marée, tempête de sable, brouillard, vague d’ombre)',
    'Corruption progressive en Zone Obscure, contrée par balises de lumière et murs robustes',
    'Blocage eau & obstacles validé côté serveur; construction restreinte selon biome',
    'Streaming de chunks serveur + culling client (20x20 tuiles visibles/joueur)',
  ],
  fonctionnalitesUI: [
    'Mini-carte biomes (légende couleur) dans le panneau Carte (M)',
    'Infobulle tuile: biome, coûts de déplacement, restrictions de construction',
    'Indicateur de corruption et besoin de lumière en Zone Obscure',
  ],
}


