// 'fish' is an ingredient category. A pre-H save may still hold old unidentified portions.
// Never infer remaining stock from journal totals. Rare catches and pufferfish are excluded.
export const tableFish=['fish','minnow','sardine','dace','mackerel','common_carp','crucian','ayu','loach','goby','bonito','rockfish','mountain_trout','horse_mackerel','yellowtail','trout','char','catfish','flounder','black_bream']
export const optionsFor=id=>id==='fish'?tableFish:[id].flat()
export const portion=(s,id)=>id==='fish'?tableFish.find(k=>s.inv[k]>0&&!s.satchel?.favourites?.includes(k)):id
export const supply=(s,id)=>id==='fish'?tableFish.reduce((n,k)=>n+(s.satchel?.favourites?.includes(k)?0:s.inv[k]||0),0):s.inv[id]||0
