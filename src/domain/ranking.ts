import type {Profile} from '../meta'
import {allStages} from './campaign'

export const boards=['stage','power','wins'] as const
export type Board=typeof boards[number]
export const boardSize=100
export type Scorecard=Record<Board|'pilot'|'runs',number>
export type Competitor=Scorecard&{id:string}
export type Standing=Competitor&{place:number}
export type Standings={rows:Standing[],self?:Standing,checked:number}
export const rankFields=[...boards,'pilot','runs'] as const

const integer=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max
export function validScorecard(raw:unknown):raw is Scorecard{
 const d=raw as Scorecard
 return !!d&&typeof d==='object'&&Object.keys(d).length===rankFields.length&&
  integer(d.stage,allStages)&&integer(d.power,1_000_000_000_000)&&integer(d.pilot,2)&&
  integer(d.runs,10_000_000)&&integer(d.wins,d.runs)&&(d.stage>0||d.runs>0)
}

// Only these numbers can leave a private save. A sign-in alone earns no entry.
export function scorecard(s:Profile):Scorecard|undefined{
 const card={stage:s.run.best,power:s.run.peak,pilot:s.run.pilot,wins:s.wins,runs:s.runs}
 return validScorecard(card)?card:undefined
}

export function sameScore(a:Scorecard|undefined,b:Scorecard|undefined){
 return a===b||!!a&&!!b&&rankFields.every(k=>a[k]===b[k])
}

// Competition ranking (1, 1, 3). The document key only orders a tied group on screen.
export function standings(entries:Competitor[],key:Board){
 const sorted=entries.filter(x=>x[key]>0).sort((a,b)=>b[key]-a[key]||(a.id<b.id?1:a.id>b.id?-1:0))
 let place=0
 return sorted.slice(0,boardSize).map((row,i)=>{
  if(!i||row[key]!==sorted[i-1][key])place=i+1
  return {...row,place}
 })
}

const traits=['새벽','불꽃','별빛','달빛','번개','섬광','전설의','한밤의','은빛','빛나는','푸른','태양의','용감한','금빛','노을','하늘']
const mascots=['여우','고래','판다','수달','토끼','나비','고양이','너구리','펭귄','호랑이','돌고래','다람쥐','해달','치타','참새','부엉이']
export function callsign(id:string){
 return traits[parseInt(id[0],16)]+' '+mascots[parseInt(id[1],16)]+' #'+id.slice(2,6).toUpperCase()
}
