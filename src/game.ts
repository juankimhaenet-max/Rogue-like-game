import {combatCue} from './domain/combatCue'
import {weeklyRules} from './domain/weekly'
import type {WeeklyCourse} from './domain/weeklyCourse'
import {found} from './domain/evolutionGoals'
import {ServerTrace} from './domain/serverTrace'
import {Signature,type Shot} from './domain/signature'
import {looks as colourways} from './domain/identity'
import {economy,fieldGoldFactor} from './domain/economy'
import {sector,endStage,sortiePressure,sortieContact,rules as campaignRules} from './domain/campaign'
import {targetFor,storedCuts} from './domain/outage'
import {grid as powerGrid,PowerRelay} from './domain/powerGrid'
import {chapterIndex,fieldShield} from './domain/progression'
import {bossRules} from './domain/sortieBoss'
import {RunPower,routeColors,routing} from './domain/powerRoute'
import {GuardianBrain,dodgeHint} from './domain/bossSkills'
import arenas from './data/arenas.json'
import {bonus} from './domain/training'
import {weaponKinds} from './domain/traits'
import {weaponPower,attackInterval,fieldRank,fieldPowerFor,fieldInterval} from './domain/weaponStats'
import {BossDuel} from './domain/bossDuel'
import {WAVE_SECONDS,BOSS_SECONDS,GEM_XP,levelCost} from './run'
import {Hunt,gateAhead,huntGoal,chestTier} from './domain/hunt'
import {Resonance} from './domain/resonance'
import {Circuit} from './combat'
import {initial,heroes,balance,Profile,colors,gear,mythicGear,rating} from './meta'
import {nextDiscovery} from './domain/discovery'
import {items,activeWeaponIds,weaponIds,weapon as tool,isWeapon,skillOffset,fieldSkills,allCombos} from './domain/arsenal'
import {FieldWeapons,placementFocus,type Placement} from './domain/fieldWeapons'
import tuning from './data/fieldBalance.json'
import P from './data/passives.json'
import E from './data/enemies.json'
import trench from './data/trench.json'
import waves from './data/waves.json'
import events from './data/events.json'
import evolutions from './data/evolutions.json'
import {Art,draw,begin,end,view,lootBeam,powerField,bossField,surgeField,signatureField} from './render'
export {items}
export const evo=evolutions[0],rand=Math.random
const kitColors=items.map((_,i)=>parseInt((isWeapon(i)?colors[tool(i).rarity]:'#abff89').slice(1),16))
type Point={x:number,y:number}
const dist=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2
const angle=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x)
export const gridKey=(x:number,y:number)=>Math.floor(x/96)*65536+Math.floor(y/96)
const pick=<T>(a:T[])=>a[Math.floor(rand()*a.length)]
export class Bot{
 guardian?:GuardianBrain
 orbitAt=0;flankUntil=0
 crashed=false;erased=false;readyAt=0;pushReady=0;bass=0;paintUntil=0
 pigmentUntil=0;direct=false;burn=0;heat=0;shock=0;frost=0;stop=0;venom=0;cut=0;cold=0;curse=0
 x=0;y=0;hp=0;max=0;hit=0;dash=0;dir=0;flash=0
 constructor(public id:number,public minute:number){}
}
export class Game{
 readonly practice:boolean=false
 x=0;y=0;t=0;hp=100;max=100;xp=0;lv=1;gold=0;kills=0;inv=0;event=0
 levels:number[]=items.map(()=>0);evolutions=new Set<number>();cd=items.map(()=>0)
 readonly links=new Resonance()
 recipe(id:number){return this.links.route(this,id)}
 field=new FieldWeapons()
 private spentCuts=0
 get bonusChoice(){return this.spentCuts<this.relayCount}
 get evolved(){return this.evolutions.has(0)}
 budget=20;formation=-1
 readonly hunt=new Hunt()
 get hunting(){return this.manual&&!this.practice&&!this.target}
 zones:(Placement&{kind:number,time:number,r:number,pulse:number,hit?:Set<Bot>})[]=[]
 hostile:(Point&{vx:number,vy:number,ttl:number})[]=[]
 droneShot=3
 enemies:Bot[]=[];grid=new Map<number,Bot[]>()
 drops:(Point&{value:number,chest:number,born?:number})[]=[]
 private nextGem=0
 shots:Shot[]=[]
 signature=new Signature()
 moving=false;facing=1;distance=0;strideWeight=0;moveX=0;moveY=0
 fx:(Point&{a:number,w:number,c:number,life:number,blast?:boolean,tool?:number})[]=[]
 drive=false;auto=false;god=false;test=false;target=0;idle=false;won=false
 upgradeRings:(Point&{until:number,rank:number,color:number})[]=[]
 notice='';until=0;choices:number[]=[]
 readonly discoveries=new Set<number>()
 highlight?:{first:number,second?:number,combo?:number,name:string,until:number}
 pickups:(Point&{id:number,born:number})[]=[]
 bursts:(Point&{id:number,born:number})[]=[]
 spawnKit(id:number,p:Point){
  if(!items[id]||isWeapon(id))return
  const drop={id,x:p.x,y:p.y,born:this.t}
  this.pickups.push(drop)
  this.bursts.push({...drop})
 }
 lastLevelAt=0
 nextPassive=balance.sortie.firstPassive
 get sparePassive(){return P.some((p,i)=>this.levels[i+6]+this.pickups.filter(t=>t.id===i+6).length<p.max)}
 private discovery:ReturnType<typeof nextDiscovery>
 get manual(){return !this.campaignMode&&!this.weekly}
 powerRank(n:number){return this.campaignMode?n:fieldRank(n)}
 get activeCount(){
  let count=0
  for(const id of activeWeaponIds)if(this.levels[id])count++
  return count
 }
 signatureTempo(level:number){
  if(!level||!this.manual||level>=3)return level
  return Math.min(3,Math.max(level,1+this.activeCount))
 }
 weaponScale=1
 circuit:Circuit;elite=0;bossKills=0
 duel?:BossDuel
 relay?:PowerRelay
 readonly power=new RunPower()
 openings=0
 openingUntil=0
 get counterBonus(){
  const opening=this.t<this.openingUntil?this.finalRules?.opening?.bonus||0:0
  return opening+(this.duel?.bonus(this.t)??0)+(this.duel?.heat(this.t)??0)
 }
 discharge?:Point&{born:number,color:number}
 cutUntil=0
 guided=false
 relayCount=0
 readonly mythicDrops:{id:number,uid?:number,first?:boolean}[]=[]
 readonly journeyIndex:number
 readonly entryShield:number
 readonly powerTarget:ReturnType<typeof targetFor>
 readonly previousCuts:number
 readonly sortieId:string
 readonly sortieIndex:number
 private relaySlot=0
 private cutSlots=0
 get random(){return this.weekly?.combat??Math.random}
 get relaySchedule(){return this.weekly?weeklyRules.relay:powerGrid}
 get nextRelay(){return this.relaySchedule.times[this.relaySlot]??Infinity}
 get station(){return powerGrid.stations[this.mission.chapter]}
 get bestCuts(){return Math.max(this.previousCuts,this.relayCount)}
 readonly mission:ReturnType<typeof sector>
 readonly arena:typeof arenas[number]
 readonly finalRules?:ReturnType<typeof bossRules>
 readonly threat:number
 readonly trace:ServerTrace
 readonly rewardBonus:number
 get location(){const m=this.mission;return m.difficulty.name+' '+(m.chapter+1)+'-'+m.part+' · '+m.story[0]}
 foeName(id:number){return id===10?this.mission.story[1]:id===9?'정예 '+this.mission.story[1]:E[id].name}
 get objective(){
  if(this.relay)return this.relay.hint
  if(this.duel?.task)return this.duel.task.hint
  if(this.duel?.bonus(this.t))return '약점 노출 · 지금 공격!'
  const cast=this.boss?.guardian?.cast
  if(cast)return dodgeHint(cast,this.t)
  if(this.weekly)return '경비대장 · 패턴을 피해 버티세요'
  if(this.duel)return this.boss&&this.boss.hp<=this.boss.max/2?'폭주 · 연속 공격 주의':'3분 안에 보스 처치'
  if(this.boss)return '중간 보스를 처치하세요'
  const gate=gateAhead(this)
  return (gate.type===10?'최종 보스':'중간 보스')+'까지 '+Math.max(0,gate.kills-this.kills)+'마리'
 }
 constructor(public upgrades:number[],public sound:(f:number)=>void,public hero=0,public stage=0,profile:Profile=initial(),readonly campaignMode=false,readonly weekly?:WeeklyCourse){
 if(!campaignMode)this.upgrades=Array(6).fill(0)
 rating(profile,hero)
 this.discovery=weekly?undefined:nextDiscovery(profile)
 this.mission=sector(profile.run)
 if(this.manual)this.finalRules=bossRules(profile,this.mission)
 this.journeyIndex=chapterIndex(profile)
 this.entryShield=weekly||campaignMode?0:fieldShield(profile)
 this.powerTarget=weekly||campaignMode?null:targetFor(profile.run)
 this.previousCuts=storedCuts(profile.run,this.powerTarget)
 this.sortieIndex=profile.runs+1
 this.sortieId=campaignMode?'':this.sortieIndex+'-'+Date.now().toString(36)
 const m=this.mission
 this.arena=arenas[m.chapter]
 this.stage=Number(!!stage||m.chapter===3)
 this.trace=new ServerTrace(campaignMode?0:profile.run.difficulty,weekly?weeklyRules.traces:undefined)
 this.threat=weekly?.config.threat??sortiePressure(m)
 this.rewardBonus=fieldGoldFactor(Math.min(profile.run.best,profile.run.difficulty*endStage+m.n-1))-1
 this.levels[heroes[hero].weapon]=weekly?3:1;this.circuit=new Circuit(profile,hero,this);this.hp=this.max=this.circuit.hp
 if(this.entryShield)this.circuit.protect(this.max*this.entryShield/100)
 }
 get timeLimit(){return this.weekly?weeklyRules.seconds:this.duel?this.duel.started+BOSS_SECONDS:Infinity}
 get timedOut(){return !this.won&&this.t>=this.timeLimit}
 get need(){return levelCost(this.lv)}
 // When just one weapon can still be upgraded the two skill alternatives
 // can trade places with it. A booking still costs the next level's XP.
 reserveUpgrade=true
 reservedWeapon=-1
 get lastUpgrade(){
  const [first,second]=this.choices
  return isWeapon(first)&&second>=skillOffset?first:-1
 }
 get maxedWeapons(){
  return [this.hero,...this.activeSkills].filter(id=>this.levels[id]===items[id].max).length
 }
 private levelUp(){
  if(!this.manual||this.xp<this.need)return
  this.xp-=this.need
  this.lastLevelAt=this.t
  this.lv++
  if(this.lv%5===0)this.collectGems()
  const id=this.reservedWeapon
  this.reservedWeapon=-1
  if(id>=0&&this.levels[id]>0&&this.levels[id]<items[id].max)this.choose(id)
  else this.reward()
 }
 get range(){return 1+(this.campaignMode?0:tuning.reach[this.levels[10]])+Math.min(.24,(this.circuit.v.range||0)/100)}
 get boss(){return this.enemies.find(e=>e.id>=9)}
 inSight(e:Point){
  if(this.weekly?.ranked)return Math.abs(e.x-this.x)<288&&Math.abs(e.y-this.y)<365
  // In a portrait viewport the top and bottom are covered by the HUD.
  return this.campaignMode||Math.abs(e.x-this.x)<(view?.width??640)*.45&&Math.abs(e.y-this.y)<Math.min(365,(view?.height??1100)*.335)
 }
 canHit(e:Bot){return this.campaignMode||this.t>=e.readyAt&&this.inSight(e)}
 msg(s:string){this.notice=s;this.until=this.t+3}
 spawn(id:number,m=(this.t+1e-8)/WAVE_SECONDS,random=rand){
 let e=new Bot(id,m),a=random()*6.283,r=this.target?120+random()*230:this.t<3?210+random()*75:560+random()*90
 e.x=this.x+Math.cos(a)*r;e.y=this.y+Math.sin(a)*r
 e.max=e.hp=E[id].hp*tuning.hpByClass[id]*(id===10?1:id===9?1+m*.04:1+m*.042+Math.max(0,m-10)**2*.007);e.hp=e.max=e.max*this.threat*(this.stage?1+.18*Math.min(1,m/12):1);e.dash=id===10?0:random()*4
 if(id<8&&!this.inSight(e))e.readyAt=Infinity
 if(id>=9){
  const rules=id===10?this.finalRules:undefined
  if(rules){
   e.max=e.hp=e.max*rules.health
   if(!this.target)this.duel=new BossDuel(this.mission.chapter,this.t,this.mission.difficultyIndex)
  }
  e.guardian=new GuardianBrain(this.mission.chapter,rules?.leadEvery,rules?.lockRadius,rules?this.mission.difficultyIndex:0)
  if(!this.campaignMode&&!this.target&&this.power.guard)this.circuit.protect(this.max*this.power.guard/100)
 }
 this.enemies.push(e)
 if(id===8)this.msg(this.foeName(id)+' 출현')
 }
 seek(m:number){
  this.highlight=undefined
  this.discovery=nextDiscovery(this.circuit.profile,m*WAVE_SECONDS)
  this.openings=this.openingUntil=this.until=0;this.notice=''
  this.kills=events.filter(e=>e.minute<=m).at(-1)?.kills??0
  this.hunt.reset();this.links.reset();this.won=false
  this.t=m*WAVE_SECONDS;this.duel=undefined;this.relay=undefined;this.discharge=undefined;this.cutUntil=0
  this.trace.reset(this.t)
  this.power.route=undefined;this.power.finish=undefined;this.power.noticeUntil=0
  this.relaySlot=powerGrid.times.filter(t=>t<this.t).length
  this.event=events.filter(e=>e.minute<m).length;this.target=0;this.enemies=[];this.shots=[];this.drops=[]
  this.pickups=[];this.bursts=[];this.nextGem=0;this.zones=[];this.hostile=[];this.budget=20
  this.formation=-1;this.signature=new Signature();this.field=new FieldWeapons();this.droneShot=this.t+3
 }
 enterFinal(){
  if(!this.hunting||this.duel||this.boss||this.kills<huntGoal)return
  this.until=0;this.notice='';this.relay=undefined;this.power.route=undefined
  this.enemies=[];this.shots=[];this.hostile=[];this.zones=[]
  this.signature=new Signature();this.field=new FieldWeapons();this.links.reset()
  this.collectGems()
  this.spawn(10,30)
  const boss=this.enemies[0];boss.x=this.x+240;boss.y=this.y
  this.msg('최종 보스 · 3분 안에 처치!')
 }
 wave(dt=1/60){
 if(this.weekly){this.weekly.wave(this);return}
 if(this.hunting){this.hunt.step(this,dt);return}
 while(events[this.event]?.minute<=(this.t+1e-8)/WAVE_SECONDS&&!this.target){
 let {type,minute}=events[this.event++]
 if(type===9&&this.boss)continue
 if(type===10){this.until=0;this.notice='';this.enemies=[];this.shots=[];this.hostile=[];this.signature=new Signature();this.field=new FieldWeapons()}
 this.spawn(type,minute)
 if(type===10){const boss=this.enemies[this.enemies.length-1];boss.x=this.x+240;boss.y=this.y}
 }
 const schedule=this.stage?trench:waves;let i=schedule.findIndex(w=>w.minute>(this.t+1e-8)/WAVE_SECONDS)-1
 if(i<0&&!this.target)return
 let w=schedule[Math.max(0,i)],n=schedule[Math.max(0,i)+1]
 let limit=this.target||Math.floor(w.count+(n.count?w.minute===n.minute?0:(n.count-w.count)*((this.t+1e-8)/WAVE_SECONDS-w.minute)/(n.minute-w.minute):0))
 if(!this.target&&w.burst&&this.formation!==w.minute){
 this.formation=w.minute;const count=Math.max(0,Math.floor(limit*w.burst)-this.enemies.length)
 for(let j=0;j<count;j++){this.spawn(pick(w.types));let e=this.enemies[this.enemies.length-1],a=j*6.283/count,r=330+100*rand();e.x=this.x+r*Math.cos(a);e.y=this.y+r*Math.sin(a)}
 this.msg('경보 · 포위 대형')}
 if(this.target){while(this.enemies.length<limit)this.spawn(pick([0,1,2,3,4,5,6]));return}
 this.budget=Math.min(20,this.budget+w.rate/60)
 while(this.enemies.length<limit&&this.budget>=1){this.budget--;this.spawn(this.stage&&this.t<45?0:pick(w.types))}
 }
 choose(i:number){
 if(i>=skillOffset){
 if(this.bonusChoice&&this.choices[0]>=skillOffset&&this.choices.includes(i))this.spentCuts++
 const b=this.circuit,n=b.evo.size
 if(b.take(i-skillOffset)){
  if(this.reserveUpgrade&&this.choices.includes(i))this.reservedWeapon=this.lastUpgrade
  this.hp+=b.hp-this.max;this.max=b.hp;this.upgradeEffect(fieldSkills[i-skillOffset].name,b.rank[i-skillOffset],parseInt(colors[fieldSkills[i-skillOffset].rarity].slice(1),16))}
 if(b.evo.size>n){
  const added=Array.from(b.evo).slice(n)
  for(const id of added)if(!found(b.profile,id))this.discoveries.add(id)
  const combo=added.find(id=>this.discoveries.has(id))??added[0],recipe=allCombos[combo]
  this.links.bloom(this,this.hero,recipe.flash,'combo')
  this.ring(this,6,0xff82bb,.88)
  this.highlight={first:recipe.a,second:recipe.b,combo,name:recipe.name,until:this.t+2.8}
 }
 }else if(i<0){if(i===-1)this.circuit.heal(30);else this.gold+=15+5*(-i-2)}
 else if(items[i]&&(i>=3||i===this.hero)&&this.levels[i]<items[i].max&&(!isWeapon(i)||this.levels[i]||i===this.hero||this.activeSkills.length<2)){this.levels[i]++;if(isWeapon(i))this.upgradeEffect(items[i].name,this.levels[i],kitColors[i])}
 this.choices=[];this.sound(650)
 this.links.resolve(this,isWeapon(i)?i:this.hero)
 }
 upgradeEffect(name:string,rank:number,color:number){
 if(rank<2){
  // Never replace an active warning or a first discovery with a pickup.
  if(this.until<=this.t&&(!this.highlight||this.highlight.until<=this.t))this.msg(name+' · 새로 획득')
  return
 }
 this.links.bloom(this,this.hero,rank===3?4:1,rank===3?'max':'level')
 this.ring(this,this.powerRank(rank),color,.8)
 this.msg(name+' · Lv.'+rank+(rank===3?' 최대 강화':' 강화'))
 }
 ring(point:Point,rank:number,color:number,duration=.23){
 if(this.upgradeRings.length>=24)return
 this.upgradeRings.push({x:point.x,y:point.y,until:this.t+duration,rank,color})
 }
 // One signature, two player-selected active skills and six dropped passives.
 get activeSkills(){return activeWeaponIds.filter(i=>this.levels[i]>0)}
 get canTrain(){
  return this.levels[this.hero]<3||this.activeSkills.length<2||this.activeSkills.some(id=>this.levels[id]<3)
 }
 private attackCards(){
  const owned=this.activeSkills
  const pool=weaponIds(this.hero).filter(id=>this.levels[id]<3&&(this.levels[id]||owned.length<2))
  const cards:number[]=[]
  const add=(fn:(id:number)=>boolean)=>{
   const group=pool.filter(id=>fn(id)&&!cards.includes(id))
   if(group.length)cards.push(pick(group))
  }
  add(id=>id===this.hero)
  add(id=>id>=12)
  add(id=>id>=3&&id<6)
  while(cards.length<3&&cards.length<pool.length)add(()=>true)
  return cards
 }
 dropKit(e:Bot){
  if(this.t<this.nextPassive)return
  this.nextPassive=this.t+balance.sortie.passiveInterval
  this.dropPassive(e)
 }
 dropPassive(p:Point){
  const pool=P.map((_,i)=>i+6).filter(i=>this.levels[i]+this.pickups.filter(t=>t.id===i).length<P[i-6].max)
  if(!pool.length)return false
  // Offer different elements before dropping more copies. Each passive
  // unlocks a new path for every weapon, even when picked up early.
  const fresh=pool.filter(i=>!this.levels[i]&&!this.pickups.some(t=>t.id===i))
  const id=pick(fresh.length?fresh:pool)
  this.spawnKit(id,p)
  return true
 }
 pickupKits(dt:number){
  while(this.bursts.length&&this.t-this.bursts[0].born>=.85)this.bursts.shift()
  for(let i=this.pickups.length-1;i>=0;i--){
   const p=this.pickups[i],distance=Math.sqrt(dist(this,p)),age=this.t-p.born
   if(distance<33){
    this.pickups.splice(i,1)
    if(isWeapon(p.id))continue
    const rank=this.levels[p.id]=Math.min(items[p.id].max,this.levels[p.id]+1)
    this.ring(this,this.powerRank(rank),kitColors[p.id],.6)
    this.msg('패시브'+' 획득 · '+items[p.id].name+' Lv.'+rank)
    this.sound(760)
    this.links.resolve(this)
   }else if(age>.25&&(distance<195||age>=balance.sortie.magnetDelay)){
    const step=Math.min(1,dt*825/distance)
    p.x+=(this.x-p.x)*step;p.y+=(this.y-p.y)*step
   }
  }
 }
 reward(chest=-1){
  if(chest>=0){
   if(this.links.open(this,chest))return
   if(chest>0||!this.dropPassive(this)){this.gold+=15;this.msg('상자 · 15 G')}
   return
  }
  if(this.lv%2||!this.canTrain)this.choices=this.circuit.offers(this.bonusChoice)
  else{
   this.choices=this.attackCards()
   // A last upgrade never forces the player into a one-card choice.
   if(this.choices.length<2)this.choices.push(...this.circuit.offers(false,2))
  }
  if(!this.choices.length){this.gold+=20;this.msg('강화 완료 · 20 G');return}
  if(this.auto)this.choose(this.choices[0])
 }
 dropGem(p:Point){
  // Rotate the overflow through the pool. A single unreachable gem must not
  // swallow the experience from every subsequent kill in a crowded arena.
  if(this.drops.length>=350){
   for(let n=0;n<this.drops.length;n++){
    this.nextGem=(this.nextGem+1)%this.drops.length
    const gem=this.drops[this.nextGem]
    if(gem.chest>=0)continue
    gem.value+=GEM_XP
    if(dist(gem,this)>195**2){gem.x=p.x;gem.y=p.y}
    return
   }
  }
  this.drops.push({x:p.x,y:p.y,value:GEM_XP,chest:-1})
 }
 collectGems(){
 let total=0
 this.drops=this.drops.filter(drop=>{
 if(drop.chest>=0)return true
 total+=drop.value
 return false
 })
 this.xp+=total
 if(total)this.msg('전역 보석 회수 · XP +'+total)
 }
 lastImpact?:'trace'|'shot'|'boss'|'contact'
 hurt(d:number,source:NonNullable<Game['lastImpact']>='contact'){
  const contact=this.manual&&source==='contact'
  if(contact&&this.hero===1)d*=1-this.signature.coating(this)
 // Ease repeated collisions only. Boss patterns, bullets and the weekly
 // challenge keep their damage and immunity windows.
 if(contact&&!this.circuit.profile.run.difficulty){
  const intro=Math.max(0,1-(this.mission.n-1)/campaignRules.length)
  d*=1-tuning.contact.easyRelief*intro
  if(this.hp<this.max*tuning.contact.lowHealth)d*=1-tuning.contact.lowHealthRelief*intro
 }
 let damage=d*Math.sqrt(this.threat)*(this.manual?sortieContact(this.mission):1)
 if(this.manual&&source==='boss'&&this.duel)damage=Math.min(this.max*economy.sortie.strikeCap,damage*economy.sortie.finalHit[this.mission.difficultyIndex])
 const before=this.circuit.lost,hit=this.circuit.hurt(damage)
 if(hit&&contact)this.inv+=this.circuit.profile.run.difficulty===4&&!this.duel?tuning.contact.agiGrace:tuning.contact.grace
  if(this.circuit.lost>before){
   this.lastImpact=source
   if(this.manual&&source==='boss'&&this.duel){
    const span=economy.sortie.disrupt[this.mission.difficultyIndex]
    if(span>0)this.trace.disruptedUntil=Math.max(this.trace.disruptedUntil,this.t+span)
   }
  }
  return hit
 }
 private routePower(){
  const power=this.power
  if(power.route){
   const reward=power.advance(this.t,this)
   if(reward==='blocked'){this.ring(this,3,0xff556e,.38);this.sound(170)}
   if(reward==='retry')this.sound(460)
   if(reward==='attack'||reward==='shield'){
    if(reward==='shield')this.circuit.protect(this.max*routing.shield/100)
    this.ring(this,5,routeColors[reward],.65)
    this.sound(power.armed?1250:reward==='shield'?770:950)
   }
  }
  if(power.armed&&this.duel){
   const boss=this.boss
   if(boss&&power.checkFinish(this,boss)){
    boss.hp=0;this.inv=Math.max(this.inv,.1);this.sound(1320)
   }
  }
 }
 updateRelay(dt:number){
  if(this.discharge&&this.t-this.discharge.born>.85)this.discharge=undefined
  if(!this.target&&!this.campaignMode&&!this.weekly)this.routePower()
  if(this.target||this.campaignMode||this.duel){this.relay=undefined;return}
  if(!this.relay){
   while(this.relaySlot<this.relaySchedule.times.length&&
    (this.t>=this.nextRelay+this.relaySchedule.duration||(this.cutSlots&(1<<this.relaySlot))))this.relaySlot++
   if(this.t+1e-8<this.nextRelay-this.relaySchedule.preview)return
   this.relay=new PowerRelay(this.mission.chapter,this.relaySlot++,this,this.mission.n,this.relaySchedule)
   this.sound(595)
  }
  const r=this.relay
  const result=r.update(this.t,this,dt)
  if(!result)return
  if(result==='step'){this.sound(690);return}
  this.relay=undefined
  if(result==='expired'){
   this.msg(Number.isFinite(this.nextRelay)?'차단 시간 종료 · 다음 전원 '+Math.ceil(this.nextRelay-this.t)+'초 후':this.weekly?'마지막 전원 종료 · 끝까지 버티세요':'차단 시간 종료 · 최종 보스에 대비하세요')
   return
  }
  this.cutSlots|=1<<r.slot
  this.relayCount++
  if(this.weekly)this.weekly.cut(r,this.t)
  else{this.gold+=35;this.power.open(r.slot,this,this.t,r.flip)}
  this.trace.disruptedUntil=0
  this.circuit.heal(this.max*.2)
  const color=parseInt(r.spec.color.slice(1),16)
  this.discharge={x:r.x,y:r.y,born:this.t,color}
  this.ring(r,5,color,.7)
  // Clear space around the player without changing elite/boss HP or attack patterns.
  this.hostile=this.hostile.filter(p=>dist(this,p)>260**2)
  for(const e of this.enemies)if(e.id<8&&dist(this,e)<260**2){
   const a=angle(this,e)
   e.x+=Math.cos(a)*120;e.y+=Math.sin(a)*120
   e.stop=Math.max(e.stop,this.t+.55)
  }
 this.cutUntil=this.t+routing.delay
  this.sound(820)
 }
 tick(dt:number,dx:number,dy:number){
 if(this.hp<=0||this.won||this.timedOut||this.choices.length)return
 // Resolve overflow before enemies can hit the player between two choices.
 if(this.manual&&this.xp>=this.need){
  this.levelUp()
  if(this.choices.length||this.xp>=this.need)return
 }
 this.t=Math.min(this.timeLimit,this.t+dt)
 if(this.timeLimit-this.t<1e-7)this.t=this.timeLimit
 // The deadline is exclusive. A projectile still in flight cannot win afterward.
 if(this.duel&&this.timedOut)return
 if(this.upgradeRings.length)this.upgradeRings=this.upgradeRings.filter(r=>r.until>this.t);this.inv-=dt
 let l=this.levels,s=195*(1+Math.min(.35,(this.circuit.v.speed||0)/100)+tuning.speed[l[8]]+(this.hero===1?.08:0))*dt/(Math.hypot(dx,dy)||1)
 this.moving=!!(dx||dy)
 if(this.moving){
  const length=Math.hypot(dx,dy)
  this.distance+=length*s;this.moveX=dx/length;this.moveY=dy/length
  if(Math.abs(this.moveX)>.16)this.facing=this.moveX>0?1:-1
 }
 this.strideWeight+=(Number(this.moving)-this.strideWeight)*Math.min(1,dt*16)
 this.x+=dx*s;this.y+=dy*s;if(l[11])this.circuit.heal(tuning.recovery[l[11]]*dt)
 this.circuit.fieldTime=this.t
 if(this.discovery&&this.circuit.profile.seconds+this.t+1e-7>=this.discovery.seconds){
  const first=this.discovery.id
  if(this.highlight?.combo===undefined||this.t>=this.highlight.until)this.highlight={first,name:fieldSkills[first].name,until:this.t+2.5}
  this.discovery=nextDiscovery(this.circuit.profile,this.t)
 }
 this.updateRelay(dt)
 this.wave(dt)
 const leader=this.boss
 if(this.trace.interval&&dt>0)this.trace.update(this,dx*s/dt,dy*s/dt,!!leader||!!this.relay||!!this.power.route||this.t<Math.max(this.cutUntil,this.power.noticeUntil))
 if(this.stage&&this.t>=this.droneShot&&this.t>=45&&!leader){
 const source=this.enemies.find(e=>(e.id===1||e.id===8)&&this.inSight(e))
 if(source){
 for(let k=-1;k<=1;k++){
 const a=angle(source,this)+k*.24
 this.hostile.push({x:source.x,y:source.y,vx:165*Math.cos(a),vy:165*Math.sin(a),ttl:5})
 }
 }
 this.droneShot=this.t+3
 }
 // A low-health shield can clear nearby bullets inside hurt(). Finish
 // collision detection before a hit is allowed to replace the array.
 let impacts=0
 for(let j=this.hostile.length-1;j>=0;j--){
  const p=this.hostile[j]
  p.x+=dt*p.vx;p.y+=dt*p.vy
  if(dist(p,this)<17**2){impacts++;p.ttl=0}
  if((p.ttl-=dt)<=0)this.hostile.splice(j,1)
 }
 for(let i=0;i<impacts;i++)this.hurt(10,'shot')
 for(let a of this.grid.values())a.length=0
 if(this.grid.size>250)this.grid.clear()
 let nearest:Bot|undefined,best=Infinity
 for(let e of this.enemies){
 let id=e.id,def=E[id],a=angle(e,this),d=dist(this,e),v=def.speed*dt*this.circuit.status(e,dt)*(this.weekly&&id<8?this.weekly.config.pace:1)*(id<8?1.12+.05*Math.min(3,this.t/90):1)
 if(e.flankUntil>this.t&&d>92**2&&v>0){
  const lead=this.moving?Math.min(145,Math.sqrt(d)*.5):0
  a=Math.atan2(this.y-e.y+lead*this.moveY,this.x-e.x+lead*this.moveX)
  v*=Math.min(8,285/def.speed)
 }
 if(d>1100**2&&!e.guardian?.cast){if(id<8)e.readyAt=Infinity;e.x=this.x-Math.cos(a)*750;e.y=this.y-Math.sin(a)*750}
 if(e===leader&&e.guardian&&e.hp>0){
  const speed=dt>0?s/dt:0
  const velocity={x:dx*speed,y:dy*speed}
  const impact=id===10&&this.finalRules?this.finalRules.impact:1
  const dodges=e.guardian.dodges
  const duel=id===10?this.duel:undefined
  const ratio=e.hp/e.max
  if(duel){
   const result=duel.tick(this.t,dt,this,ratio,e.guardian.index,!!e.guardian.cast,!!this.power.finish,this.relayCount)
   if(result==='clear'){
    e.hp=Math.max(0,e.hp-e.max*duel.fracture/100)
    this.trace.disruptedUntil=0
    this.circuit.heal(this.max*duel.recovery/100)
    this.ring(e,6,0x62ffe3,.7);this.ring(this,4,0xffda52,.6);this.sound(1140)
   }else if(result==='miss'){
    if(this.hunting&&this.finalRules?.counter)e.guardian.feedback(e,this,velocity,this.t,this.sound)
    else this.sound(175)
   }
  }
  // Let the previous warning resolve before a task. No contact damage while
  // following the marker. The player can always keep attacking instead.
  const waiting=duel&&this.t>=duel.next&&duel.ready(this.t,ratio)&&!this.power.finish
  const castOK=!this.relay&&!waiting&&!duel?.busy(this.t)
  const locked=e.guardian.tick(e,this,velocity,this.t,castOK,n=>this.hurt(n*impact,'boss'),this.sound,duel?.slot(e.guardian.index))
  const opening=this.finalRules?.opening
  if(id===10&&opening&&e.guardian.dodges>dodges&&this.relayCount>=opening.cuts&&duel&&this.t>=duel.started+opening.after){
   this.openings++
   this.openingUntil=this.t+opening.seconds
   this.ring(e,5,routeColors.attack,.5)
   this.sound(1030)
  }
  d=dist(this,e)
  if(locked||d<82**2)v=0
  else{
   const chase=this.hero===0?130:213
   if(d>chase**2)v=Math.max(v,dt*Math.min(390,169+(Math.sqrt(d)-chase)*1.85))
  }
 }
 if(id===4){
 e.dash-=dt
 if(e.dash<=0){e.dash=4;e.dir=a}
 if(e.dash<1.25&&e.dash>.55){v=0;e.dir=a}
 if(e.dash<=.55){a=e.dir;v*=6}
 }
 if(id===6)a+=.64*Math.sin(this.t*4+e.dir)
 if(d>144){e.x+=Math.cos(a)*v;e.y+=Math.sin(a)*v}
 let k=gridKey(e.x,e.y),bucket=this.grid.get(k)
 if(!bucket)this.grid.set(k,bucket=[])
 let other=bucket[bucket.length-1]
 if(!e.guardian?.cast&&other&&d<340**2&&dist(other,e)<400){let b=angle(other,e);e.x+=Math.cos(b)*dt*48;e.y+=Math.sin(b)*dt*48}
 bucket.push(e)
 if(e.readyAt===Infinity&&this.inSight(e))e.readyAt=this.t+.4
 if(d<best&&e.hp>0&&this.canHit(e)){best=d;nearest=e}
 if(d<(def.size+11)**2&&!(e===leader&&(e.guardian?.cast||this.duel?.busy(this.t)))){this.hurt(id===10?38:id>=8?19:id===5?17:10);if(id===5&&!this.idle&&e.hp>0){e.crashed=this.hunting;e.hp=0}}
 }
 if(!this.idle)this.circuit.update(dt,nearest)
 if(!this.idle&&nearest)this.attack(dt,nearest)
 else if(!this.idle&&this.zones.length)this.expireZones(dt)
 if(!this.idle){this.signature.advance(this,dt);this.field.advance(this,dt);this.links.advance(this)}
 for(let i=this.enemies.length-1;i>=0;i--){
 let e=this.enemies[i];if(e.hp>0)continue
 if(e.crashed){this.enemies[i]=this.enemies.at(-1)!;this.enemies.pop();continue}
 if(!this.weekly&&!this.target&&!this.campaignMode){
  const id=mythicGear(this.circuit.profile,e.id)
  if(id!==undefined){
   this.mythicDrops.push({id})
   this.ring(e,6,0xff7379,.9);this.sound(1070)
   this.msg('★ 신화 획득 · '+gear[id].name)
  }
 }
 this.kills++
 if(e.id<8)this.hunt.credit(this)
 if(!this.weekly&&!this.target&&e.id<8)this.dropKit(e)
 this.circuit.death(e)
 if(!this.weekly){
 if(e.id===8)this.elite++;if(e.id===9)this.bossKills++;this.gold+=e.id>=8?30:this.kills%75===0?1:0
 if(e.id===10){if(this.hp>0&&this.hunting&&this.duel&&this.t<this.timeLimit&&e.hp<=0){this.won=true;this.gold+=300}}
 else if(e.id>=8)this.drops.push({x:e.x,y:e.y,chest:e.id===9?e.minute:0,value:0,born:this.t})
 else this.dropGem(e)
 }
 const accent=this.circuit.profile.identity.effects[this.hero]?colourways[this.hero]:undefined
 for(let j=0;j<3&&this.fx.length<240;j++)this.fx.push({x:e.x,y:e.y,a:rand()*6.28,w:accent?10:8,c:accent?parseInt((j?accent.tone:accent.shine).slice(1),16):0xff815b,life:.18})
 this.enemies[i]=this.enemies[this.enemies.length-1];this.enemies.pop()
 }
 this.pickupKits(dt)
 for(let i=this.drops.length-1;i>=0;i--){
 let g=this.drops[i],d=dist(g,this)
 if(d<24**2){this.drops.splice(i,1);if(g.chest>=0){this.reward(g.chest);break}this.xp+=g.value}
 else if(g.chest>=0&&this.hunting&&this.t-(g.born??this.t)>=6){
  const step=Math.min(1,dt*828/Math.sqrt(d))
  g.x+=(this.x-g.x)*step;g.y+=(this.y-g.y)*step
 }
 else if(d<(100*(1+(this.circuit.v.magnet||0)/100+tuning.magnet[l[9]]))**2){let a=angle(g,this);g.x+=Math.cos(a)*440*dt;g.y+=Math.sin(a)*440*dt}
 }
 if(this.hp>0&&!this.won&&!this.choices.length&&this.xp>=this.need)this.levelUp()
 for(let i=this.fx.length-1;i>=0;i--){let p=this.fx[i];p.life-=dt;if(p.life<=0)this.fx.splice(i,1);else if(p.w===8){p.x+=Math.cos(p.a)*140*dt;p.y+=Math.sin(p.a)*140*dt}}
 }
 attack(dt:number,first:Bot,fire=true){
 const v=this.circuit.v;let l=this.levels.map(n=>this.powerRank(n)),mult=this.circuit.attack/100+(this.hero===0?1.1:1)+(this.campaignMode?bonus(0,this.upgrades[0]||0)/100:tuning.power[this.levels[6]]),cool=Math.max(.38,(1-(this.campaignMode?0:tuning.cooldown[this.levels[7]]))*(this.hero===2?.85:1)*(1-this.circuit.haste/100))*this.circuit.relics.attackPeriod/(1+bonus(3,this.upgrades[3]||0)/100)
 const damage=(i:number)=>(this.manual
  ?fieldPowerFor(i,this.levels[i],this.weaponScale,v.pierce||0)
  :weaponPower(i,l[i],this.weaponScale,v.pierce||0))*mult
 let hit=(e:Bot,d:number,id:number)=>this.circuit.hit(e,d,weaponKinds[id])
 this.signature.update(this,dt,first,fire,cool,damage)
 if(!this.campaignMode&&fire)this.field.fire(this,dt,first,cool,damage)
 for(let kind=3;kind<(this.manual?4:6);kind++){
 if(!l[kind]||(this.cd[kind]-=dt)>0||!fire)continue
 const spec=tuning.placement[kind-3]
 const remaining=!this.campaignMode&&kind===4?tuning.maxMines-this.zones.filter(z=>z.kind===4).length:3
 if(remaining<=0)continue
 const enhanced=this.evolutions.has(kind)
 let center:Placement=kind===4?this:first
 if(this.manual){
  const focus=placementFocus(this,kind,first)
  if(!focus)continue
  center=focus
  this.cd[kind]=fieldInterval(kind,this.levels[kind],cool)
  if(enhanced){
   this.links.cast(this,kind,focus,damage(kind)*spec.power,focus.anchor)
   this.sound(combatCue.field+kind)
   continue
  }
 }else{
  this.cd[kind]=attackInterval(kind,l[kind],cool)*(this.campaignMode?1:spec.interval)
  if(kind===5){
   let max=0
   for(const cells of this.grid.values())if(cells.length>max&&cells[0]&&this.canHit(cells[0])){max=cells.length;center=cells[0]}
  }
 }
 const placementTime=this.manual
  ?(enhanced?tuning.aim.evolvedPullTime:tuning.aim.pullTime)
  :(enhanced?1.65:.75)
 const count=enhanced&&kind!==3?Math.min(3,remaining):1
 const hitSet=count>1&&!this.campaignMode?new Set<Bot>():undefined
 for(let j=0;j<count;j++){
 const target=kind===5&&j?pick(this.enemies.filter(e=>e.hp>0&&this.canHit(e)))||center:center
 this.zones.push({kind,anchor:center.anchor,x:target.x+(kind===4?(j-(count-1)/2)*70:0),y:target.y,
 time:kind===3?placementTime:kind===4?5:.58,
 hit:hitSet,r:this.campaignMode?(kind===3?155:kind===4?78:118)*this.range:(enhanced?spec.evolved:spec.radius)*Math.min(tuning.placementRangeCap,this.range),pulse:0})
 }
 }
 this.expireZones(dt,damage,hit)
 }
 private expireZones(dt:number,damage?:(id:number)=>number,hit?:(e:Bot,d:number,id:number)=>void){
 for(let j=this.zones.length-1;j>=0;j--){
 const z=this.zones[j];z.time-=dt;z.pulse-=dt
 if(z.anchor){
  const e=z.anchor
  if(z.time<=tuning.aim.release||e.hp<=0||!this.canHit(e)||!this.enemies.includes(e))z.anchor=undefined
  else {z.x=e.x;z.y=e.y}
 }
 if(z.kind===4&&z.time>0&&(!this.manual||z.time<=5-tuning.aim.armTime)
    &&this.enemies.some(e=>e.hp>0&&dist(z,e)<48**2&&this.canHit(e)))z.time=0
 if(damage&&hit&&(z.kind===3||z.time<=0)){
 const spec=tuning.placement[z.kind-3],power=damage(z.kind)*(this.campaignMode?1:spec.power)
 let targets=0
 for(const e of this.enemies)if(e.hp>0&&dist(z,e)<z.r*z.r&&this.canHit(e)&&!z.hit?.has(e)){
 if(!this.campaignMode&&targets++>=spec.targets)break
 if(z.kind===3&&e.id<8){e.x+=(z.x-e.x)*dt*3;e.y+=(z.y-e.y)*dt*3}
 if(z.time<=0){hit(e,power,z.kind);z.hit?.add(e)}
 else if(z.pulse<=0&&!this.manual&&this.evolutions.has(3))hit(e,power*.15,3)
 }
 if(z.pulse<=0)z.pulse=.22
 }
 if(z.time<=0){
 if(this.powerRank(this.levels[z.kind])>=3)this.ring(z,this.powerRank(this.levels[z.kind]),[0,0,0,0xb692ff,0x81ff87,0xffcc56][z.kind]);
 const c=[0,0,0,0xb692ff,0x81ff87,0xffcc56][z.kind]
 if(this.manual)this.field.collapse(this,z,z.r)
 else if(this.campaignMode)this.fx.push({x:z.x,y:z.y,w:z.r,a:0,c,life:.23,blast:true,tool:z.kind})
 else for(let k=0;k<8;k++)this.fx.push({x:z.x,y:z.y,w:z.r*1.8,a:k*.393,c,life:.14})
 if(!this.campaignMode)this.sound(combatCue.field+z.kind)
 this.zones.splice(j,1)
 }
 }
 }
 private paintEnemy(e:Bot){
 let n=E[e.id].size*(e.id===0?4.2:e.id<8?3.15:2.85)
 if(e.id>=8){
  const width=Math.max(n,42)
  draw(-1,e.x,e.y-n*.58,width,7,0x191732)
  const hp=Math.max(0,e.hp/e.max)
  draw(-1,e.x-width*(1-hp)/2,e.y-n*.58,width*hp,4,e.id===10?0xff6587:0xffc445)
 }
 if(e.id===4){
 if(e.dash<1.25&&e.dash>.55)draw(-1,e.x+Math.cos(e.dir)*145,e.y+Math.sin(e.dir)*145,290,n*.7,0xff3355,e.dir,.38)
 }
 const shade=e.stop>this.t?0x65ffff:e.burn>this.t?0xffaa55:e.venom>this.t?0x88ff88:e.flash>this.t?0xff8877:0xffffff
 if(e.id>=9)bossField.actor(e,n,shade,this.t,this.x,e.guardian?.cast)
 else draw(e.id===0?-4:e.id,e.x,e.y,n,n,shade,Math.sin(this.t*5+e.y)*.11)
 }
 paint(){
 const leader=this.boss,cast=leader?.guardian?.cast
 const center=bossField.focus(this,this.duel?leader:undefined,this.t,view.width,!!(this.duel?.task||this.power.finish))
 begin(center.x,center.y,this.mission.chapter)
 if(this.relay)powerField.ground(this.relay,this.t)
 if(!this.manual)for(const z of this.zones){
 let c=[0,0,0,0xb183ff,0x78ff7d,0xffc953][z.kind]
 draw(16,z.x,z.y,z.r*2,z.r*2,c,this.t,z.time<.2?1:.6)
 draw(z.kind===3?Art.Gravity:z.kind===4?Art.Mine:Art.Target,z.x,z.y,z.r,z.r,c,z.kind===3?this.t*4:0)
 if(z.kind===5&&z.time<.18){draw(-1,z.x,z.y-350,27,700,c,0,.6);draw(-1,z.x,z.y-350,9,700,0xfff9d7)}
 }
 for(let g of this.drops)if(g.chest>=0){
 const scale=Math.max(1,Math.abs(g.x-center.x)/(view.width/2-32),Math.abs(g.y-center.y)/(view.height*.36))
 const x=center.x+(g.x-center.x)/scale,y=center.y+(g.y-center.y)/scale
 draw(16,x,y,42,42,g.chest>=chestTier?0xffcb41:0x90c7ff,this.t)
 draw(13,x,y,scale>1?22:34)
 }else draw(12,g.x,g.y,g.value>1?20:14,g.value>1?24:18,g.value>1?0x97ff52:0x30efee)
 for(const e of this.enemies)if(e.id<8)this.paintEnemy(e)
 const effectOpacity=cast||this.duel?.busy(this.t) ? .43 : leader ? .72 : 1
 if(this.manual)surgeField.paint(this,effectOpacity)
 signatureField.paint(this,effectOpacity)
 if(this.manual)surgeField.resonance(this,effectOpacity)
 this.circuit.paint()
 for(const r of this.upgradeRings){
 const remaining=r.until-this.t,size=(r.rank===6?216:r.rank===5?154:92)*(1-Math.min(.65,remaining*.8))
 draw(16,r.x,r.y,size,size,r.color,this.t,Math.min(1,remaining*7))
 if(r.rank>=3&&remaining>.04){
 const count=r.rank===6?12:r.rank===5?7:4
 for(let j=0;j<count;j++){
 const a=j*6.283/count+this.t*(r.rank===6?4:2)
 draw(Art.Spark,r.x+Math.cos(a)*size*.52,r.y+Math.sin(a)*size*.52,r.rank===6?31:15,7,j%2?r.color:0xfff0a5,a,Math.min(1,remaining*6))
 }
 }
 if(r.rank>=5)draw(16,r.x,r.y,size*.67,size*.67,0xffdb80,-this.t,Math.min(.85,remaining*6))
 }
 for(let f of this.fx){
 const bolt=f.c===0xca93ff,alpha=Math.min(1,f.life*8)
 draw(bolt?Art.Bolt:Art.Spark,f.x,f.y,f.w,bolt?23:9,f.c,f.a,alpha)
 if(bolt)draw(Art.Bolt,f.x,f.y,f.w,10,0xffffff,f.a,alpha)
 }
 for(const p of this.bursts)lootBeam(p.x,p.y,this.t-p.born,kitColors[p.id],isWeapon(p.id)?tool(p.id).rarity:0)
 for(const p of this.pickups){
  const y=p.y+Math.sin(this.t*6)*4
  draw(16,p.x,y,68,68,kitColors[p.id],this.t*2)
  draw(Art.KitFrame,p.x,y,54,54,kitColors[p.id]);draw(Art.KitIcon+p.id,p.x,y,54)
 }
 if(this.relay)powerField.guide(this.relay,this,this.t)
 if(this.discharge)powerField.flash(this.discharge,this.t)
 if(this.power.route||this.power.finish)powerField.route(this.power,this,this.t,center)
 // Keep lethal warnings and bosses readable even when all skills overlap.
 if(this.trace.mark)bossField.trace(this.trace.mark,this.t)
 if(cast)bossField.ground(cast,this.t)
 for(const e of this.enemies)if(e.id>=8&&e!==leader)this.paintEnemy(e)
 if(leader)this.paintEnemy(leader)
 if(cast)bossField.front(cast,this.t)
 if(leader&&this.duel){
  if(this.duel.task)bossField.objective(this.duel.task,this,this.t,view,center)
  if(this.duel.bonus(this.t))bossField.fracture(leader,this.t,this.duel.exposedUntil-this.t)
 }
 if(leader&&!this.relay)bossField.indicator(leader,center,this.mission.chapter,view)
 for(const p of this.hostile)draw(Art.EnemyShot,p.x,p.y,21)
 signatureField.hero(this)
 draw(-1,this.x,this.y+43,66,8,0x070917);draw(-1,this.x-33+33*this.hp/this.max,this.y+43,66*this.hp/this.max,5,0x48ffb7)
 end()
 }
}


