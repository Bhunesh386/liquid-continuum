import earth from './earth.json' with { type: 'json' }
import thawline from './thawline.json' with { type: 'json' }
import orchestrator from './orchestrator.json' with { type: 'json' }
import verdant from './verdant.json' with { type: 'json' }

export const projects = [earth, thawline, orchestrator, verdant]
export type Study = typeof earth
export type Work = Study['assets'][number]
export const exhibition = (project: Study) =>
  project.assets
    .filter((asset) => asset.tabs.includes('Gallery'))
    .sort((a, b) => a.galleryOrder - b.galleryOrder)
