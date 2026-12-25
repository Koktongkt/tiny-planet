// A neighbour's face, baked from the model that walks the planet (studios/bakeFaces.mjs). Its own small file, so the
// errands board and Grandma's note don't load the satchel's art with it. Each user sizes .pp-face itself.
import React from 'react'
import { faceStyle, firstName } from './faces.js'

export { firstName }
export function Face({ id, unmet }) {
  const style = unmet ? null : faceStyle(id)
  if (!style) return <span className="pp-face" aria-hidden="true">{unmet ? '?' : firstName(id)[0]}</span>
  return <span className="pp-face" aria-hidden="true" style={style}/>
}
