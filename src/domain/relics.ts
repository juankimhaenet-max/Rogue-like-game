import catalog from '../data/relics.json'
import rules from '../data/relicDraw.json'
import type {Profile,Stats} from '../meta'

export const {requirements,batch,offers}=rules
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
export const statGain=(id:number,level:number)=>Number((catalog[id].step*level).toFixed(2))
export const valueText=(id:number,level:number)=>'+'+statGain(id,level)+catalog[id].unit
export const effectText=(id:number,level:number)=>catalog[id].label+' '+valueText(id,level)
export const unfilled=(s:Profile)=>s.vault.reduce((n,v)=>n+maxCopies-v.copies,0)
export const eligible=(s:Profile)=>catalog.filter(({id})=>s.vault[id].copies<maxCopies)
export const totalOwned=(s:Profile)=>s.vault.filter(v=>v.copies>0).length
export const ticketOffer=(id:string)=>offers.find(o=>o.id===id)
export const ticketLimit=(s:Profile)=>Math.max(0,unfilled(s)-s.relicTickets)

// Copies are the sole source of truth. No stored tier, loadout or manual upgrade.
export function relicStats(s:Profile){
 const stats:Stats={}
 for(const {id,stat} of catalog){
  const level=levelOf(s.vault[id].copies)
  if(level)stats[stat]=(stats[stat]??0)+statGain(id,level)
 }
 return stats
}

type Archive={vault:{lv:number,rank:number}[],active:number[],fieldRelics:number[],focusRelic:number}
export type DrawRecord={at:number,ids:number[]}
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
  relicLog:Array.isArray(relicLog)?relicLog.filter(valid).slice(0,20).map(({at,ids})=>({at,ids})):[],
  legacyVault:legacyVault&&Array.isArray(legacyVault.vault)?archive(legacyVault):null}
}
