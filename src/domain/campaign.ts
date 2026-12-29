import {bonus} from './training'
import {canEquipSkill} from './traits'
import rules from '../data/campaign.json'
import heroes from '../data/heroes.json'
export {rules}
export const endStage=rules.length*rules.chapters.length
export const difficulties=rules.difficulties
export const allStages=endStage*difficulties.length
export const bossInterval=5
export type GridTarget={difficulty:number,boss:number,cycle:number}
export type Outage=GridTarget&{count:number,sortie:string}
export function fresh(){
 return {difficulty:0,outage:null as Outage|null,lastSortie:'',sinceRebirth:null as number|null,cleared:0,best:0,cycles:0,xp:0,peak:0,last:0,seconds:0,progress:0,attempt:0,stuck:false,
  weapon:-1,primary:heroes.map(()=>-1),trainingTarget:0,research:Array<number>(40).fill(0),skills:[] as number[],pilot:0}
}
export type Run=ReturnType<typeof fresh>
// cleared is local to the selected difficulty. best is the permanent global frontier.
export const position=(r:Run)=>r.difficulty*endStage+r.cleared
export const clearedAt=(r:Run,d:number)=>Math.max(0,Math.min(endStage,r.best-d*endStage))
export const canEnter=(r:Run,d:number,n:number)=>Number.isInteger(d)&&!!difficulties[d]&&Number.isInteger(n)&&n>=1&&n<=endStage&&d*endStage+n<=r.best+1
export function travel(r:Run,d:number,n:number){
 if(!canEnter(r,d,n))return false
 r.sinceRebirth??=r.cleared
 r.difficulty=d;r.cleared=n-1;r.attempt=r.progress=0;r.stuck=false
 return true
}
export const climbed=(r:Run)=>r.sinceRebirth??r.cleared
export const canRebirth=(r:Run)=>r.best>=rules.rebirthAt&&climbed(r)>=rules.rebirthAt
export function level(r:Run){return 1+Math.floor(Math.sqrt(r.xp/100))}
export const multiplier=(r:Run)=>1+r.cycles*rules.bonus
export const tier=(power:number)=>rules.thresholds.filter(x=>x<=power).length-1
export function basePower(r:Run,stats:Record<string,number>,up:number[]){
 const score=Object.entries(stats).reduce((sum,[k,v])=>sum+v*(k==='hp'?4:6),0)
 return Math.max(1,Math.round((score+up.reduce((a,b,i)=>a+bonus(i,b)/bonus(i,1)*22,0)+100)*(1+.08*(level(r)-1))))
}
export function sector(r:Run){
 const n=Math.min(endStage,r.cleared+1),chapter=Math.floor((n-1)/rules.length)
 const difficulty=difficulties[r.difficulty],fraction=(n-1)/(endStage-1)
 const late=Math.max(0,n-rules.lateGrowth.after)/(endStage-rules.lateGrowth.after)
 const hpScale=r.difficulty===0?(1+rules.lateGrowth.extra*late*late)*Math.pow(1.009,n-1)
   :difficulty.hp[0]*Math.pow(difficulty.hp[1]/difficulty.hp[0],fraction)
 const boss=n%bossInterval===0,required=Math.round(425*(r.difficulty?hpScale:Math.pow(1.0105,n-1)))
 return {n,chapter,boss,difficulty,hpScale,required,part:(n-1)%rules.length+1,story:rules.chapters[chapter]}
}
export function output(r:Run,power:number){
 return Math.round(power*multiplier(r)*(1+r.skills.filter(i=>canEquipSkill(r.pilot,i)).reduce((a,i)=>a+Math.min(5,Math.floor(r.research[i]/50))*.04,0)))
}
export function rebirth(r:Run){
 if(!canRebirth(r))return false
 r.cycles++;r.outage=null;r.sinceRebirth=0;r.cleared=r.attempt=r.progress=0;r.stuck=false
 return true
}
export function elapsed(r:Run,now:number){
 const seconds=r.last?Math.min(rules.offlineHours*3600,Math.max(0,(now-r.last)/1000)):0
 r.last=Math.max(now,r.last)
 return Math.floor(seconds*rules.offlineRate+1e-8)
}

