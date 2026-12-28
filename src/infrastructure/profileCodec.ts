import type {Profile,Gear} from '../meta'

// Preserve the identities referenced by loadouts and recipes, even for duplicate drops.
export function encode(profile:Profile){
 if(profile.bag.length<200)return JSON.stringify(profile)
 const packed=profile.bag.map(g=>[g.uid,g.id,g.rank,g.lv,Number(!!g.lock)+2*Number(!!g.fresh)])
 return JSON.stringify({...profile,version:4,bag:packed,packed:true})
}
export function unpack(raw:unknown):Gear[]{
 if(!Array.isArray(raw))throw Error('장비 목록 손상')
 return raw.map(row=>{
 if(!Array.isArray(row)||row.length!==5||!row.every(Number.isSafeInteger))throw Error('장비 데이터 손상')
 const [uid,id,rank,lv,flags]=row
 return {uid,id,rank,lv,lock:!!(flags&1),fresh:!!(flags&2)}
 })
}
