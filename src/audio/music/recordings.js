// Vite emits separate URLs. Importing this catalogue fetches no audio bytes.
const urls = import.meta.glob('./volume-*/*.mp3', { eager: true, query: '?url', import: 'default' })
export const recordings = Object.fromEntries(Object.entries(urls).map(([path, url]) => {
  const id = path.split('/').pop().slice(0, 2)
  return [id, { url, gainDb: -2.8 }]
}))
