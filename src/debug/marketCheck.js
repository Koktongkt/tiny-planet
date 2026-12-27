// Only loaded by the market route inspection tool.
export function marketCheck({ MARKET_NAV, BAKERY_TABLES, TABLE_HW, TABLE_HD, NEW_WALKERS, routeVillager, R }) {
  const checks = []
  const obstacles = [...MARKET_NAV, ...BAKERY_TABLES.map(t => ({...t, hw:TABLE_HW, hd:TABLE_HD}))]
  const obstructed = n => obstacles.some(o => {
    const delta = n.clone().sub(o.n).multiplyScalar(R)
    return Math.abs(delta.dot(o.side)) < o.hw+.024 && Math.abs(delta.dot(o.fwd)) < o.hd+.024
  })
  for (const w of NEW_WALKERS.filter(w => w.cfg.zone === 'square' || ['cook','basket girl'].includes(w.cfg.name))) {
    const plans = Object.values(w.plan).map(plan => [plan].flat())
    const pairs = plans.flatMap((plan,i) => plan.map((p,j) => [p, plan[(j+1)%plan.length]])
      .concat(plan.map(p => [p,plans[(i+1)%plans.length][0]])))
    for (const [a,b] of pairs) {
      const points = [a.n,...routeVillager(a.n,b.n)]
      const blocked = points.slice(1).some((end,i) => Array.from({length:101},(_,j) => j/100).some(t =>
        obstructed(points[i].clone().lerp(end,t).normalize())))
      checks.push({villager:w.cfg.name,from:a.act,to:b.act,blocked})
    }
  }
  return checks
}
