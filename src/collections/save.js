import { migrate } from '../save/schema.js'
import { catalogue } from './catalogue.js'

// Read-only import for the studio and future satchel. Never write derived counts to storage.
// Schema normalisation can update nested friendship data, so migrate a detached copy.
export function collectionSnapshot(raw) {
  const save = migrate(structuredClone(raw))
  const stacks = Object.entries(save.inv).map(([id,count]) => ({
    id, count, name: Object.hasOwn(catalogue,id) ? catalogue[id].name : id
  }))
  return {save, stacks, genericFish: save.inv.fish ?? 0}
}
