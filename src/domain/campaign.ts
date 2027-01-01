import {encounterGrowth,income} from './economy'
import {bonus,training} from './training'
import {triggerPower} from './relics'
import rules from '../data/campaign.json'
export {rules}
export const endStage=rules.length*rules.chapters.length
export const difficulties=rules.difficulties
export const allStages=endStage*difficulties.length
export const bossInterval=5
export type GridTarget={difficulty:number,boss:number,cycle:number}
export type Outage=GridTarget&{count:number,sortie:string}
export function fresh(){
 return {difficulty:0,rush:0,goldCarry:0,outage:null as Outage|null,lastSortie:'',sinceRebirth:null as number|null,cleared:0,best:0,cycles:0,xp:0,peak:0,last:0,seconds:0,progress:0,attempt:0,stuck:false,
  pilot:0}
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
export function level(r:Pick<Run,'xp'>){return 1+Math.floor(Math.sqrt(r.xp/100))}
export const multiplier=(r:Run)=>1+r.cycles*rules.bonus
export const tier=(power:number)=>rules.thresholds.filter(x=>x<=power).length-1
export const statWeight=(stats:Record<string,number>)=>Object.entries(stats).reduce((sum,[k,v])=>
 sum+(k.startsWith('relic')?triggerPower(k,v):v*(k==='hp'?4:6)),0)
export function basePower(r:Run,stats:Record<string,number>,up:number[]){
 const score=statWeight(stats)
 return Math.max(1,Math.round((score+up.reduce((a,b,i)=>a+bonus(i,b)/training[i].gain*(i===2?0:i>=6?5:22),0)+100)*(1+.08*(level(r)-1))))
}
// A new difficulty offers a short recovery after the chapter finale, without
// dropping manual enemy strength back to the first zone of the previous tier.
import {economy,interpolate} from './economy'
export const sortieContact=(stage:ReturnType<typeof sector>)=>interpolate(economy.sortie.hit,stage.difficultyIndex*endStage+stage.n)
export function sortiePressure(stage:ReturnType<typeof sector>){
 const [start,end]=stage.difficulty.sortie
 const fraction=(stage.n-1)/(endStage-1)
 const [from,to]=rules.waveGrowth[stage.difficultyIndex]
 return interpolate(economy.sortie.wave,stage.difficultyIndex*endStage+stage.n)*(start+(end-start)*fraction*(.37+.63*fraction))*(from+(to-from)*fraction)
}
// Ease the climb to the first rebirth, then taper back to the full finale.
// The curve is continuous across chapters and does not change ordinary enemies.
function easyRelief(n:number){
 const {start,peak,end}=rules.easyBossRelief
 return Math.max(0,Math.min((n-start)/(peak-start),(end-n)/(end-peak)))
}
export function bossGearBonus(difficulty:typeof difficulties[number],pieces:readonly ({rank:number}|undefined)[]){
 const rule=difficulty.bossGear
 if(!rule)return {count:0,damage:0,guard:0}
 const count=pieces.filter(g=>g&&g.rank>=rule.minRank).length
 return {count,damage:count*rule.damage,guard:count*rule.guard}
}
export function sector(r:Run){
 const n=Math.min(endStage,r.cleared+1),chapter=Math.floor((n-1)/rules.length)
 const difficulty=difficulties[r.difficulty],fraction=(n-1)/(endStage-1)
 const late=Math.max(0,n-rules.lateGrowth.after)/(endStage-rules.lateGrowth.after)
 const [start,finish]=rules.lobbyArmor[r.difficulty]
 const weight=r.difficulty?fraction:Math.min(1,Math.max(0,(n-30)/210))
 const armor=start+(finish-start)*weight
 const baseHp=r.difficulty===0?(1+rules.lateGrowth.extra*late*late)*Math.pow(1.009,n-1)
   :difficulty.hp[0]*Math.pow(difficulty.hp[1]/difficulty.hp[0],fraction)
 const curve=encounterGrowth(r.difficulty*endStage+n,n%bossInterval===0)
 const hpScale=baseHp*armor*curve.hp
 const boss=n%bossInterval===0
 const finale=r.difficulty===0&&n%rules.length===0?rules.easyFinale[chapter]:1
 const relief=r.difficulty===0?easyRelief(n):0
 const hpFactor=1-rules.easyBossRelief.hp*relief
 const rise=rules.bossGrowth[r.difficulty][chapter]
 const bossScale=curve.boss*rise*(difficulty.boss[0]+(difficulty.boss[1]-difficulty.boss[0])*fraction)*finale*hpFactor
 const monsterDamage=difficulty.damage*curve.hit
 const bossDamage=monsterDamage*(1-rules.easyBossRelief.damage*relief)
 // A recommendation is never a combat modifier.
 const required=curve.rating
 return {n,chapter,boss,monsterDamage,difficulty,difficultyIndex:r.difficulty,hpScale,bossScale,bossDamage,required,part:(n-1)%rules.length+1,story:rules.chapters[chapter]}
}
export function output(r:Run,power:number,pilotBonus=1){
 return Math.round(power*multiplier(r)*pilotBonus)
}
export function rebirth(r:Run){
 if(!canRebirth(r))return false
 r.cycles++;r.outage=null;r.sinceRebirth=0;r.cleared=r.attempt=r.progress=0;r.stuck=false
 return true
}
export function elapsed(r:Run,now:number,maxHours=income.awayCapHours){
 const seconds=r.last?Math.min(maxHours*3600,Math.max(0,(now-r.last)/1000)):0
 r.last=Math.max(now,r.last)
 return Math.floor(seconds*income.awayRate+1e-8)
}

