import weapons from '../data/weapons.json'

// Callers supply the effective rank (1, 3, 5 in a sortie). Card previews show
// the base values, before temporary buffs, targets, crits and equipment.
const scale=[0,1,2.5,4,5.5,7]
export function weaponPower(id:number,rank:number,strength=1,pierce=0){
 return strength*weapons[id].damage*(.7+.3*scale[rank]+pierce*.025)
}
export function attackInterval(id:number,rank:number,cool=1){
 return weapons[id].delay*cool/(1+(id<3?(rank-1)*.1:scale[rank]*.07))
}
