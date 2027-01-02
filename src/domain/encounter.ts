import {temper,totalLevels,wornPieces} from './gearCatalog'
import {unlockTraining} from './training'
import {bossIntel} from './growth'
import {economy,income} from './economy'
import {recruit} from './crewAccess'
import {chapterTask,gates} from './progression'
import {recordBattle} from './goals'
import {laneReach} from './signature'
import {weaponDamage} from './pilotGrowth'
import {AutoSkills} from './autoSkills'
import {Bot,Game,gridKey} from '../game'
import {Build,heroes,type Profile,awardMythic,mythicGear,rating} from '../meta'
import {level,sector,endStage,position,climbed,bossGearBonus} from './campaign'
import {activeCuts,reducedHp} from './outage'
import {LaneSkill} from './bossSkills'

export const weaponOf=(s:Profile)=>heroes[s.run.pilot].weapon
export const bossMaxHp=({part,hpScale,bossScale}:ReturnType<typeof sector>)=>Math.round(hpScale*bossScale*(part===30?1640:610+part*33))
// Only a different battlefield, pilot or fighting style needs a fresh encounter.
export const loadoutKey=(s:Profile)=>[s.run.difficulty,s.run.cleared,s.run.cycles,activeCuts(s.run),Number(chapterTask(s).ready),s.run.pilot].join('/')
type DamageText={x:number,value:number,life:number,ongoing?:boolean}
const combatStep=1/60
const clockEpsilon=1e-8
export const windupTime=.14
export class Encounter{
 readonly g:Game
 readonly stage:ReturnType<typeof sector>
 readonly key:string
 readonly goal:number
 readonly timeLimit:number
 readonly auto:AutoSkills
 gun=-1
 readonly cuts:number
 readonly technique?:LaneSkill
 baseHp=0
 private bossDamage=1
 readonly motion=new WeakMap<Bot,{walking:boolean,charging:boolean,attack:number,hit:number}>()
 readonly numbers:DamageText[]=[]
 private readonly ongoing=new WeakMap<Bot,DamageText>()
 running=false
 windup=0
 strike?:{at:number,weapon:number,special:boolean,reverse:boolean,target:number}
 get struck(){return this.strike?.at??-10}
 readonly reach:number
 spawned=0
 nextSpawn=0
 retry=0
 lastFailure?:'hp'|'time'
 failures=0
 lowestHp=100
 private bank=0
 elapsed=0
 get secondsLeft(){return Math.max(0,Math.ceil(this.timeLimit-this.elapsed-clockEpsilon))}
 constructor(s:Profile){
  const r=s.run
  this.key=loadoutKey(s)
  this.stage=sector(r)
  this.cuts=activeCuts(r)
  if(this.stage.boss)this.technique=new LaneSkill(this.stage.chapter)
  this.goal=this.stage.boss?1:6+this.stage.chapter
  const g=this.g=new Game(s.up,()=>{},r.pilot,0,s,true)
  const assisted=chapterTask(s).ready
  this.timeLimit=economy.lobby.bossSeconds+(assisted?gates.extraTime:0)
  if(assisted)g.circuit.incoming=1-gates.weaken/100
  this.auto=new AutoSkills(g)
  this.reach=laneReach(weaponOf(s))
  this.equip(s,g.circuit)
  g.hp=g.max=g.circuit.hp
  r.attempt=r.progress=0;r.stuck=false
  this.spawn()
 }
 equip(s:Profile,build:Build){
  const g=this.g,r=s.run,primary=weaponOf(s)
  const pieces=wornPieces(s),weapon=pieces[0]
  this.gun=weapon?.id??-1
  g.levels.fill(0)
  g.levels[primary]=1
  if(weapon){
   g.levels[primary]=Math.min(5,1+Math.floor(weapon.rank/2)+Math.floor(weapon.lv/15))
  }
  g.weaponScale=(1+weaponDamage(s.armory.levels[r.pilot])/100)*[1,.83,1.14][r.pilot]*(1+.04*(level(r)-1))*(1+(weapon?.rank||0)*.16+(weapon?.lv||0)*.022)
  // Retain live cooldowns, buffs, shield, spent revives and enemy state.
  g.circuit.equipmentPower=temper(totalLevels(pieces))
  if(this.stage.boss){
   const bonus=bossGearBonus(this.stage.difficulty,pieces)
   // Rebuild from the unmodified values on every equipment change. The
   // chapter assist remains a separate multiplier on Circuit.incoming.
   g.circuit.equipmentPower+=(100+g.circuit.equipmentPower)*bonus.damage/100
   if(position(r)===r.best)g.circuit.equipmentPower+=(100+g.circuit.equipmentPower)*bossIntel(s)/100
   this.bossDamage=this.stage.bossDamage*(1-bonus.guard/100)
  }
  g.circuit.outfitRank=build.outfitRank
  g.circuit.v=build.v
  g.circuit.rank=build.rank
  g.circuit.evo=build.evo
 }
 spawn(){
  const {boss,chapter,part,hpScale}=this.stage
  const e=new Bot(boss?(part===30?10:9):(this.spawned+chapter)%3,0)
  e.x=this.g.x+(this.spawned?365:388);e.y=0
  this.baseHp=boss?bossMaxHp(this.stage):Math.round(hpScale*(48+e.id*7))
  e.max=e.hp=reducedHp(this.baseHp,this.cuts)
  this.motion.set(e,{walking:true,charging:false,attack:-1,hit:-1})
  e.dash=1.5
  this.g.enemies.push(e);this.spawned++
  this.nextSpawn=this.g.t+1.5
 }
 // A boost buys extra combat steps, never extra time on the boss clock.
 // Check the deadline after the final permitted step so a last hit can win.
 tick(dt:number,mode:'normal'|'frontier'|'replay'='normal'){
  if(this.retry>0||dt<=0)return false
  const g=this.g,r=g.circuit.profile.run
  // Clamp before spending charge so a long frame cannot buy hits past zero.
  const active=this.stage.boss?Math.min(dt,this.timeLimit-this.elapsed):dt
  this.elapsed+=active
  if(this.stage.boss){
   if(this.timeLimit-this.elapsed<clockEpsilon)this.elapsed=this.timeLimit
   r.attempt=this.elapsed
  }
  const extra=mode==='frontier'?Math.min(r.rush,active*(income.rush.speed-1)):0
  const speed=mode==='replay'?Math.min(8,2+Math.floor(r.cycles/2)):1
  r.rush-=extra
  this.bank+=active*speed+extra
  while(this.bank+clockEpsilon>=combatStep){
   this.bank=Math.max(0,this.bank-combatStep)
   this.combatTick(combatStep)
   if(g.hp<=0)break
   if(g.kills===this.goal)return true
  }
  if(g.hp<=0||this.stage.boss&&this.elapsed>=this.timeLimit){
   this.retry=3;r.stuck=true;this.lastFailure=g.hp<=0?'hp':'time'
   if(this.stage.boss){
    this.failures++
    this.lowestHp=Math.min(this.lowestHp,Math.max(0,Math.ceil(100*(1-r.progress))))
   }
  }
  return false
 }
 private combatTick(dt:number){
  const g=this.g,r=g.circuit.profile.run
  g.t+=dt;g.inv=Math.max(0,g.inv-dt)
  if(g.t>=this.nextSpawn&&this.spawned<this.goal)this.spawn()
  const nearest=g.enemies.reduce((x,e)=>Math.min(x,e.x),Infinity)
  const step=Number.isFinite(nearest)?Math.min(215*dt*(1+(g.circuit.v.speed||0)/100),Math.max(0,nearest-g.x-this.reach)):0
  g.x+=step
  this.running=step>0
  g.grid.clear()
  const before:number[]=[]
  let first:Bot|undefined
  for(const e of g.enemies){
   const hp=e.hp,speed=g.circuit.status(e,dt)
   before.push(e.hp)
   if(e.hp<hp){
    // Combine only status ticks from the same enemy. A real strike remains a separate event.
    let text=this.ongoing.get(e)
    if(!text||text.life<=.24){
     text={x:e.x,value:0,life:.52,ongoing:true}
     this.numbers.push(text);this.ongoing.set(e,text)
    }
    text.x=e.x;text.value+=hp-e.hp
   }
   if(e.hp<=0)continue
   const stop=g.x+this.reach
   const pose=this.motion.get(e)!
   pose.walking=e.x>stop&&speed>0
   pose.charging=!pose.walking&&speed>0&&e.dash<=.26
   e.x=Math.max(stop,e.x-dt*speed*(this.stage.boss?62:80+15*e.id))
   const k=gridKey(e.x,0),bucket=g.grid.get(k)||[]
   bucket.push(e);g.grid.set(k,bucket)
   if(!first||first.x>e.x)first=e
   if(this.technique){
    const skill=this.technique
    if(e.x<=stop&&speed>0){
     const base=(e.x-g.x>48?9:10)+this.stage.chapter+Math.floor(this.stage.part/10)
     if(skill.tick(g.t,scale=>g.circuit.hurt(base*scale*this.bossDamage)))pose.attack=g.t
     pose.charging=skill.phase(g.t)<1
    }
   }else if(e.hp>0&&e.x<=stop&&speed>0&&(e.dash-=dt)<=0){
    pose.attack=g.t;pose.charging=false
    e.dash=2.1
    if(e.x-g.x>48&&(e.id===1||g.hero!==0||g.levels[1]))g.hostile.push({x:e.x,y:0,vx:-145,vy:0,ttl:3})
    else g.circuit.hurt((5+this.stage.chapter)*this.stage.monsterDamage)
   }
  }
  g.hostile=g.hostile.filter(p=>{
   p.x+=p.vx*dt
   if(p.x>g.x+10)return true
   g.circuit.hurt((4+this.stage.chapter)*this.stage.monsterDamage);return false
  })
  const close=first&&first.x-g.x<=this.reach+.01
  if(!close)this.windup=0
  else if(this.windup<windupTime)this.windup+=dt
  const ready=!!close&&this.windup>=windupTime
  g.circuit.update(dt,ready?first:undefined)
  if(first){
   const id=weaponOf(g.circuit.profile),prev=g.cd[id]
   g.attack(dt,first,ready)
   // A secondary equipment proc should not interrupt the hands. The pilot's own
   // special takes priority when it lands on the same beat as the equipped tool.
   const special=g.signature.burstAt===g.t
   if(ready&&(special||g.cd[id]>prev)){
    const weapon=special?g.hero:id
    this.strike={at:g.t,weapon,special,target:first.x,
     reverse:!special&&this.strike?.weapon===weapon&&!this.strike.reverse}
   }
  }
  this.auto.update(ready?first:undefined)
  g.signature.advance(g,dt)
  g.fx=g.fx.filter(f=>(f.life-=dt)>0)
  g.upgradeRings=g.upgradeRings.filter(f=>f.until>g.t)
  for(let i=this.numbers.length-1;i>=0;i--)if((this.numbers[i].life-=dt)<=0)this.numbers.splice(i,1)
  for(let i=g.enemies.length-1;i>=0;i--){
   const e=g.enemies[i],loss=before[i]-e.hp
   if(loss>=1)this.motion.get(e)!.hit=g.t
   if(loss>=1)this.numbers.push({x:e.x,value:Math.round(loss),life:.52})
   if(e.hp<=0){
    const profile=g.circuit.profile,id=mythicGear(profile,e.id)
    if(id!==undefined)awardMythic(profile,id)
    g.kills++;recordBattle(profile,1);g.circuit.death(e);g.enemies.splice(i,1)
   }
  }
  r.progress=this.stage.boss&&g.enemies.length?1-g.enemies[0].hp/g.enemies[0].max:g.kills/this.goal
 }
}
const fights=new WeakMap<Profile,Encounter>()
export function refreshEquipment(s:Profile){
 rating(s)
 const f=fights.get(s)
 if(!f||f.key!==loadoutKey(s))return
 const g=f.g,c=g.circuit
 g.upgrades=s.up
 // Permanent HP gains keep existing damage. Reversible swaps keep the HP
 // fraction so switching gear repeatedly can never refill the health bar.
 const trained=c.hp
 if(g.hp>0)g.hp=Math.min(trained,g.hp+Math.max(0,trained-g.max))
 f.equip(s,new Build(s,s.run.pilot))
 g.max=c.hp
 if(g.hp>0&&trained!==g.max)g.hp=g.max*(g.hp/trained)
 c.shield=Math.min(c.shield,g.max*.45)
}
export function resetFight(s:Profile){fights.delete(s)}
export function encounter(s:Profile){
 if(s.run.cleared>=endStage)return
 let f=fights.get(s)
 if(!f||f.key!==loadoutKey(s)){
  f=new Encounter(s);fights.set(s,f)
 }
 return f
}
export type RoundEnd='clear'|'hp'|'time'
// A retry is a new round. Emit a result only on the tick that ends combat,
// never while the countdown runs or while a cleared difficulty is idle.
export function stepEncounter(s:Profile,dt:number):RoundEnd|undefined{
 const f=encounter(s),r=s.run
 if(!f)return
 if(f.retry>0){
  f.retry-=dt
  if(f.retry<=clockEpsilon){
   const next=new Encounter(s)
   next.lastFailure=f.lastFailure
   next.failures=f.failures;next.lowestHp=f.lowestHp
   fights.set(s,next)
  }
  return
 }
 if(f.tick(dt,position(r)<r.best?'replay':'frontier')){
  if(f.cuts)r.outage=null
  const previousBest=r.best
  r.sinceRebirth=climbed(r)+1;r.cleared++;r.best=Math.max(r.best,position(r));r.progress=r.attempt=0
  if(previousBest!==r.best){unlockTraining(s.up,r.best);s.growth.failures=0;s.growth.scoutSeconds=0}
  recruit(s,previousBest)
  resetFight(s);return 'clear'
 }
 if(f.retry){
  if(f.stage.boss&&position(r)===r.best)s.growth.failures=Math.min(100000,s.growth.failures+1)
  return f.lastFailure
 }
}
export const simulate=(s:Profile,dt:number)=>stepEncounter(s,dt)==='clear'
