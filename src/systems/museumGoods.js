export const rows={
 ruins:[['vase','Ancient ceramic vase','vase','decor',{clay:2,shard:1}],['cabinet','Antique display cabinet','shelf','decor'],['keeper','Keeper’s ceremonial outfit','sash','outfit']],
 stone:[['pendant','Crystal pendant','pendant','neck',{crystal:1,reed:1}],['chandelier','Crystal chandelier','crylamp','decor'],['moonlight','Moonstone lantern','lantern','decor']],
 leaf:[['frame','Pressed flower frame','print','decor',{flower:2,wood:1}],['lotuspot','Indoor lotus planter','lotus','decor'],['glasshouse','Miniature greenhouse','trellis','decor']],
 shore:[['chimes','Seashell wind chime','chime','decor',{shell:3,reed:1}],['rocker','Coastal rocking chair','chair','decor'],['pearlrod','Pearl fishing rod','rod','rod']],
 water:[['cushion','Fish-patterned cushion','pillow','decor',{wool:2,reed:1}],['aquarium','Home aquarium','koi','decor'],['goldrod','Golden koi fishing rod','rod','rod']],
 life:[['paw','Paw-print satchel charm','badge','bag'],['picnic','Animal picnic blanket','blanket','decor'],['woodland','Woodland explorer outfit','scarf','outfit']],
 year:[['crown','Seasonal flower crown','wreath','head',{flower:3,herbs:1}],['wreath','Seasonal wreath','winter','decor'],['tree','Seasonal tree','sapling','decor']],
 patron:[['curator','Master Curator outfit','brooch','outfit'],['globe','Tiny Planet globe','moon_crystal','decor'],['plaque','Museum Patron plaque','post','plaque']]
}
export const furnishings=Object.fromEntries(Object.values(rows).flat().filter(row=>row[3]==='decor').map(([id,name,art])=>['museum_'+id,{name,art}]))
