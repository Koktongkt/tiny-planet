// One request per rendered frame. A second tap replaces the first as before,
// but both callers settle. Closing the camera cannot leave a shutter queued.
export function cancelCapture(state) {
  state.pending?.(null)
  state.pending = null
}

export function requestCapture(state) {
  if (!state.on) return Promise.resolve(null)
  cancelCapture(state)
  return new Promise(resolve => { state.pending = resolve })
}

export function releaseCanvas(canvas) {
  canvas.width = canvas.height = 0
}

// Only a returned canvas transfers its backing store to the caller. Clear
// intermediate images as soon as the synchronous copy or encoding finishes.
export function photoCanvas(width, height, draw) {
  const cv = document.createElement('canvas')
  cv.width = width
  cv.height = height
  let result
  try {
    result = draw(cv)
    return result
  } finally {
    if (result !== cv) releaseCanvas(cv)
  }
}

export function readCapture(state, source) {
  const resolve = state.pending
  if (!resolve) return
  state.pending = null
  try {
    resolve(photoCanvas(source.width, source.height, cv => {
      cv.getContext('2d').drawImage(source, 0, 0)
      return cv
    }))
  } catch {
    // A lost context must not interrupt the game's frame loop.
    resolve(null)
  }
}

// toBlob snapshots the bitmap at the call. Its asynchronous callback needs
// only the original filename, even if the player has already taken another.
export function downloadPhoto(canvas, name) {
  canvas.toBlob(blob => {
    if (!blob) return
    const a = document.createElement('a')
    const url = URL.createObjectURL(blob)
    a.href = url
    a.download = name
    try { a.click() } finally { setTimeout(() => URL.revokeObjectURL(url), 4000) }
  }, 'image/png')
}
