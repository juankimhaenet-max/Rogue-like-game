export type AttackKind='melee'|'ranged'|'magic'|'area'|'neutral'
export const weaponKinds:AttackKind[]=['melee','ranged','magic','area','area','area']
const specialties:AttackKind[][]=[['melee'],['ranged'],['magic','area']]
const bonus=.30
export const traitText=['근접 피해','원거리 피해','마법·범위 피해'].map((name,i)=>name+' +'+bonus*100+'%'+(i===2?' · 근접 불가':''))
export const canUse=(hero:number,kind:AttackKind)=>hero!==2||kind!=='melee'
export const canEquipWeapon=(hero:number,id:number)=>id>=0&&id<6&&(id>=3||id===hero)
export const canEquipSkill=(hero:number,id:number)=>hero!==2||(id!==28&&id!==33)
export function damageFactor(hero:number,kind:AttackKind){
 if(!canUse(hero,kind))return 0
 return specialties[hero]?.includes(kind)?1+bonus:1
}
