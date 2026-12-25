// A neighbour's face, baked from the model that walks the planet (studios/bakeFaces.mjs). Its own small file, so the
// errands board and Grandma's note don't load the satchel's art with it. Each user sizes .pp-face itself.
import React from 'react'
import { PROFILES } from '../../talk/profiles.js'
import sheet from './faces.webp'
import faces from './faces.json' with { type: 'json' }

export const firstName = id => (PROFILES[id]?.name || id).replace(/^(Grandma|Grandpa|Granny|Professor|Mr\.) /, '')
export function Face({ id, unmet }) {
  const i = faces.ids.indexOf(id), rows = Math.ceil(faces.ids.length / faces.columns)
  if (unmet || i < 0) return <span className="pp-face" aria-hidden="true">{unmet ? '?' : firstName(id)[0]}</span>
  return <span className="pp-face" aria-hidden="true" style={{ backgroundImage: `url(${sheet})`, backgroundSize: `${faces.columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${i % faces.columns * 100 / (faces.columns - 1)}% ${Math.floor(i / faces.columns) * 100 / Math.max(1, rows - 1)}%` }}/>
}
