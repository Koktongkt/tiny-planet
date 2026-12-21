import { CAT_CFG } from './catConfig.js'

// Shared by the village and the development studio. Only the coat, shape
// and tail differ. Kinako's perch route and chase timers live in the market.
export const CALICO_CFG = {
  ...CAT_CFG, coat: 'calico', body: [.058, .044, .09], head: .064, legH: .055,
  tail: { ...CAT_CFG.tail, seg: .015, r: .019 },
  col: { ...CAT_CFG.col, main: '#f7ead5', belly: '#fff3df', stripe: '#c57a43', dark: '#494047', sock: '#fff3df' },
}
