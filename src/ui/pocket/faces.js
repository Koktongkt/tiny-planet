// Where each neighbour's face is on the baked sheet, for Face.jsx and for what play.js draws outside React.
import { PROFILES } from '../../talk/profiles.js'
import sheet from './faces.webp'
import faces from './faces.json' with { type: 'json' }

export const firstName = id => (PROFILES[id]?.name || id).replace(/^(Grandma|Grandpa|Granny|Professor|Mr\.) /, '')
/** The CSS that shows this neighbour, or null when nobody has drawn them yet. */
export function faceStyle(id) {
  const i = faces.ids.indexOf(id), rows = Math.ceil(faces.ids.length / faces.columns)
  if (i < 0) return null
  return { backgroundImage: `url(${sheet})`, backgroundSize: `${faces.columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${i % faces.columns * 100 / (faces.columns - 1)}% ${Math.floor(i / faces.columns) * 100 / Math.max(1, rows - 1)}%` }
}
