import {commonCard,commonSkills,commonStart} from './sharedSkills'
import pairs from '../data/activeFusions.json'
import primary from '../data/weapons.json'
import passives from '../data/passives.json'
import support from '../data/fieldWeapons.json'
import skills from '../data/skills.json'
import field from '../data/fieldSkills.json'
import fieldCombos from '../data/fieldCombos.json'
import combos from '../data/combos.json'
import recipes from '../data/evolutions.json'

// Slots 0–5 and 6–11 retain the IDs used by the lobby, art sheets and saves.
// Extra sortie weapons live after the passives. Draft IDs never enter a save.
export const items=[...primary,...passives,...support]
export const skillOffset=items.length
export const activeWeaponIds=[3,4,5,12,13] as const
export const weaponIds=(hero:number)=>[hero,...activeWeaponIds]
export const isWeapon=(id:number)=>id>=0&&(id<6||id>=12&&id<skillOffset)
export const weapon=(id:number)=>id<6?primary[id]:support[id-12]
export type Route=(typeof recipes)[number]&{partner?:number}
export const activeRoutes:Route[]=pairs.map(d=>({...d,minute:10,r:0,n:1,power:0,shape:'pair-'+d.weapon+'-'+d.partner}))
export const activeBranches=items.map((_,id)=>activeRoutes.filter(r=>r.weapon===id))
export const routeIngredient=(d:Route)=>d.partner??d.passive+6
// Keys 0–5 are passive routes. Active partners use 6 + their weapon ID.
export const routeKey=(d:Route)=>d.partner===undefined?d.passive:6+d.partner
export const branches=Array.from({length:items.length},(_,i)=>recipes.filter(r=>r.weapon===i))
export const recipeFor=(id:number,key?:number):Route|undefined=>key!==undefined&&key>=6?
 activeBranches[id]?.find(d=>d.partner===key-6):branches[id]?.find(r=>key===undefined||r.passive===key)
export const commonBase=combos.length+fieldCombos.length
export const commonRecipe=(k:number,branch:number)=>commonBase+k*3+branch
export const commonBranch=(recipe:number)=>(recipe-commonBase)%3
export const sharedFusions=commonSkills.flatMap((d,k)=>{
 const root={a:commonCard(k),flash:d.flash}
 return [
  {...root,id:d.stat,b:d.b,name:d.evolution,effect:d.effect},
  {...root,id:d.stat+'Alt',...d.alternate},
  {...root,id:d.stat+'Link',b:commonCard(d.link.target),name:d.link.name,effect:d.link.effect}
 ]
})
export const allCombos=[...combos,...fieldCombos,...sharedFusions]
export const comboRank=(i:number,cap=3)=>i<combos.length?cap:i>=commonBase&&commonBranch(i)!==0?3:2
export const evolution=Object.fromEntries([...fieldCombos,...sharedFusions].map((d,i)=>[d.id,combos.length+i]))
export const fieldSkills=[
 ...skills.map(d=>({...d,owner:-1})),
 ...field.map((d,i)=>({...d,id:skills.length+i,weight:d.owner>=0?9:6,max:3,requires:-1,exclude:-1})),
 ...commonSkills.map((d,i)=>({id:commonCard(i),name:d.name,stat:d.stat,amount:1,desc:d.desc,owner:-1,
  rarity:1+['S','SR','SSR','L'].indexOf(d.tier),weight:7,max:3,requires:-1,exclude:-1}))
]

const families=[
 [0,1,2,3,8,9,10,34,36,38,46,47],
 [11,12,13,14,15,18,29,32,33,39],
 [16,17,19,20,21,37],
 [4,6,7,22,23,24,26,27,28,30,31,48],
 [5,25,35]
]
export const familyName=['화력','지원','상태 이상','생존','기동','전용']
const family=fieldSkills.map((_,i)=>families.findIndex(group=>group.includes(i)))
export const skillFamily=(id:number)=>commonSkills[id-commonStart]?.role??(family[id]<0?5:family[id])
