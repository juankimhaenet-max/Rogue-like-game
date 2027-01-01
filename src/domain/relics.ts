import catalog from '../data/relics.json'
import rules from '../data/relicDraw.json'
import type {Profile,Stats} from '../meta'

export const {requirements,batch,offers,refund}=rules
export const relicBands=rules.grades.map(g=>({...g,items:catalog.filter(r=>r.grade===g.code)}))
export const byGrade=[...relicBands].reverse().flatMap(b=>b.items)
const bandById=catalog.map(item=>relicBands.find(b=>b.code===item.grade)!)
export const relicBand=(id:number)=>bandById[id]
export const drawChance=(id:number)=>bandById[id].chance/bandById[id].items.length
// Use one random sample. Within each fixed grade interval split the mass
// evenly across the original IDs, including fully collected relics.
export function rollRelic(sample:number){
 if(!(sample>=0&&sample<1&&Number.isFinite(sample)))return
 let lower=0
 for(const {chance,items} of relicBands){
  const end=lower+chance
  if(sample<end/100)for(let i=0;i<items.length;i++){
   const upper=(lower*items.length+chance*(i+1))/(100*items.length)
   if(sample<upper)return items[i].id
  }
  lower=end
 }
}
export const thresholds=requirements.map((_,i)=>requirements.slice(0,i+1).reduce((a,b)=>a+b,0))
export const maxCopies=thresholds[thresholds.length-1]
export const maxTier=thresholds.length
export const capacity=catalog.length*maxCopies
export const levelOf=(copies:number)=>thresholds.filter(n=>copies>=n).length
export function progressOf(copies:number){
 const level=levelOf(copies),maxed=level===maxTier
 return {level,maxed,filled:maxed?0:copies-(thresholds[level-1]??0),need:maxed?0:requirements[level],
  left:maxed?0:thresholds[level]-copies}
}
export const statGain=(id:number,level:number)=>level>0?Number((catalog[id].start+catalog[id].step*(level-1)).toFixed(2)):0
export const valueText=(id:number,level:number)=>catalog[id].sign+statGain(id,level)+catalog[id].unit
export const effectText=(id:number,level:number)=>catalog[id].label+' '+valueText(id,level)
export const unfilled=(s:Profile)=>s.vault.reduce((n,v)=>n+maxCopies-v.copies,0)
export const totalOwned=(s:Profile)=>s.vault.filter(v=>v.copies>0).length
export const ticketOffer=(id:string)=>offers.find(o=>o.id===id)
// The ticket wallet has its own capacity. Completing an exhibit no longer
// removes an outcome or reduces the number of tickets the player can carry.
export const ticketLimit=(s:Profile)=>Math.max(0,capacity-s.relicTickets)

// Trigger percentages (e.g. 117% of one hit) are not permanent attack stats.
// Keep them in a separate, bounded power budget shared by both combat modes.
export function relicForce(id:number,level:number){
 const band=relicBand(id)
 return level>0?Number((band.force+band.step*(Math.min(maxTier,level)-1)).toFixed(1)):0
}
export const collectionForce=(s:Profile)=>Number(s.vault.reduce((n,v,i)=>n+relicForce(i,levelOf(v.copies)),0).toFixed(1))
const triggers=new Map(catalog.filter(r=>r.stat.startsWith('relic')).map(r=>[r.stat,r]))
export const isRelicTrigger=(key:string)=>key==='relicForce'||triggers.has(key)
export function triggerPower(key:string,value:number){
 const item=triggers.get(key)
 if(!item||!value)return 0
 const level=1+(value-item.start)/item.step
 const {firstPower,maxPower}=relicBand(item.id)
 return firstPower+(maxPower-firstPower)*Math.max(0,Math.min(maxTier,level)-1)/(maxTier-1)
}

// Copies are the sole source of truth. No stored tier, loadout or manual upgrade.
export function relicStats(s:Profile){
 const stats:Stats={}
 for(const {id,stat} of catalog){
  const level=levelOf(s.vault[id].copies)
  if(level)stats[stat]=(stats[stat]??0)+statGain(id,level)
 }
 const bonus=collectionForce(s)
 if(bonus)stats.relicForce=bonus
 return stats
}

type Archive={vault:{lv:number,rank:number}[],active:number[],fieldRelics:number[],focusRelic:number}
export type DrawRecord={at:number,ids:number[],refunds?:number[]}
export const emptyCollection=()=>({
 vault:catalog.map(()=>({copies:0})),relicTickets:0,relicLog:[] as DrawRecord[],legacyVault:null as Archive|null
})
function archive(legacy:Partial<Archive>){
 const vault=(legacy.vault??[]).slice(0,30).map(v=>({
  lv:Number.isSafeInteger(v?.lv)?v.lv:0,rank:Number.isSafeInteger(v?.rank)?v.rank:0
 }))
 if(!vault.some(v=>v.lv||v.rank))return null
 const slots=(ids:number[]|undefined)=>Array.isArray(ids)?ids.filter(i=>Number.isInteger(i)&&vault[i]?.lv).slice(0,3):[]
 return {vault,active:slots(legacy.active),fieldRelics:slots(legacy.fieldRelics),focusRelic:legacy.focusRelic??0}
}
// Never interpret a retired item ID as a new software relic or credit the same legacy save twice.
export function restoreCollection(old:Record<string,unknown>){
 if(old.version!==7){
  const result=emptyCollection()
  result.legacyVault=archive(old)
  return result
 }
 const {vault,relicTickets,relicLog,legacyVault}=old as ReturnType<typeof emptyCollection>
 if(!Array.isArray(vault)||vault.length!==catalog.length||vault.some(v=>!Number.isInteger(v?.copies)||v.copies<0||v.copies>maxCopies))
  throw Error('유물 수집 기록 손상')
 if(!Number.isSafeInteger(relicTickets)||relicTickets<0||relicTickets>capacity)throw Error('유물 티켓 기록 손상')
 const valid=(a:DrawRecord)=>Number.isSafeInteger(a?.at)&&a.at>=0&&a.at<=8640000000000000&&Array.isArray(a.ids)&&
  a.ids.length>0&&a.ids.length<=batch&&a.ids.every(i=>Number.isInteger(i)&&catalog[i])
 return {vault:vault.map(({copies})=>({copies})),relicTickets,
  relicLog:Array.isArray(relicLog)?relicLog.filter(valid).slice(0,20).map(({at,ids,refunds})=>{
   // Old histories contain IDs only. Historical rebates are display data,
   // never a balance to apply again when loading a profile.
   if(Array.isArray(refunds)&&refunds.length===ids.length&&refunds.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER/batch))
    return {at,ids,refunds}
   return {at,ids}
  }):[],
  legacyVault:legacyVault&&Array.isArray(legacyVault.vault)?archive(legacyVault):null}
}
