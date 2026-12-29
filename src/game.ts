import {Signature,type Shot} from './domain/signature'
import {sector} from './domain/campaign'
import {targetFor,storedCuts} from './domain/outage'
import {grid as powerGrid,PowerRelay} from './domain/powerGrid'
import {GuardianBrain,dodgeHint} from './domain/bossSkills'
import arenas from './data/arenas.json'
import {bonus} from './domain/training'
import {canEquipWeapon,weaponKinds} from './domain/traits'
import {weaponPower,attackInterval} from './domain/weaponStats'
import {WAVE_SECONDS,RUN_LIMIT_SECONDS,GEM_XP} from './run'
import {Circuit} from './combat'
import {initial,heroes,skills,combos,balance,Profile,colors,grades} from './meta'
import W from './data/weapons.json'
import P from './data/passives.json'
import E from './data/enemies.json'
import trench from './data/trench.json'
import waves from './data/waves.json'
import events from './data/events.json'
import evolutions from './data/evolutions.json'
import {Art,draw,begin,end,view,lootBeam,powerField,bossField,signatureField} from './render'
export const evo=evolutions[0],items=[...W,...P],rand=Math.random
const kitColors=items.map((_,i)=>parseInt((W[i]?colors[W[i].rarity]:'#abff89').slice(1),16))
type Point={x:number,y:number}
const dist=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2
const angle=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x)
export const gridKey=(x:number,y:number)=>Math.floor(x/96)*65536+Math.floor(y/96)
const pick=<T>(a:T[])=>a[Math.floor(rand()*a.length)]
export class Bot{
 guardian?:GuardianBrain
 direct=false;burn=0;heat=0;shock=0;frost=0;stop=0;venom=0;cut=0;cold=0;curse=0
 x=0;y=0;hp=0;max=0;hit=0;dash=0;dir=0;flash=0
 constructor(public id:number,public minute:number){}
}
export class Game{
 x=0;y=0;t=0;hp=100;max=100;xp=0;lv=1;gold=0;kills=0;inv=0;event=0
 levels:number[]=Array(12).fill(0);evolutions=new Set<number>();cd=Array(6).fill(0)
 get evolved(){return this.evolutions.has(0)}
 budget=20;formation=-1
 zones:(Point&{kind:number,time:number,r:number,pulse:number})[]=[]
 hostile:(Point&{vx:number,vy:number,ttl:number})[]=[]
 droneShot=3
 enemies:Bot[]=[];grid=new Map<number,Bot[]>()
 drops:(Point&{value:number,chest:number})[]=[]
 shots:Shot[]=[]
 signature=new Signature()
 moving=false;facing=1
 fx:(Point&{a:number,w:number,c:number,life:number,blast?:boolean,tool?:number})[]=[]
 drive=false;auto=false;god=false;test=false;target=0;idle=false;won=false
 upgradeRings:(Point&{until:number,rank:number,color:number})[]=[]
 notice='';until=0;choices:number[]=[]
 pickups:(Point&{id:number,born:number})[]=[]
 bursts:(Point&{id:number,born:number})[]=[]
 spawnKit(id:number,p:Point){
  const drop={id,x:p.x,y:p.y,born:this.t}
  this.pickups.push(drop)
  this.bursts.push({...drop})
 }
 weaponDrops=0;nextPassive=balance.sortie.firstPassive;nextLevelAt=0
 powerRank(n:number){return this.campaignMode?n:[0,1,3,5][n]??5}
 weaponScale=1
 circuit:Circuit;elite=0;bossKills=0
 relay?:PowerRelay
 discharge?:Point&{born:number,color:number}
 cutUntil=0
 relayCount=0
 readonly powerTarget:ReturnType<typeof targetFor>
 readonly previousCuts:number
 readonly sortieId:string
 readonly sortieIndex:number
 private relaySlot=0
 private cutSlots=0
 get nextRelay(){return powerGrid.times[this.relaySlot]??Infinity}
 get station(){return powerGrid.stations[this.mission.chapter]}
 get bestCuts(){return Math.max(this.previousCuts,this.relayCount)}
 readonly mission:ReturnType<typeof sector>
 readonly arena:typeof arenas[number]
 readonly threat:number
 readonly rewardBonus:number
 get location(){const m=this.mission;return m.difficulty.name+' '+(m.chapter+1)+'-'+m.part+' · '+m.story[0]}
 foeName(id:number){return id===10?this.mission.story[1]:id===9?'정예 '+this.mission.story[1]:E[id].name}
 get objective(){
  if(this.relay)return this.relay.hint
  const cast=this.boss?.guardian?.cast
  if(cast)return dodgeHint(cast,this.t)
  if(this.t>=30*WAVE_SECONDS)return this.boss&&this.boss.hp<=this.boss.max/2?'폭주 · 연속 공격 주의':'최종 보스 처치'
  const next=events[this.event]
  if(!next)return ''
  const left=Math.max(0,Math.ceil(next.minute*WAVE_SECONDS-this.t))
  return (next.type===10?'최종 보스':next.type===9?'중간 보스':'엘리트')+' '+left+'초 후'
 }
 constructor(public upgrades:number[],public sound:(f:number)=>void,public hero=0,public stage=0,profile:Profile=initial(),readonly campaignMode=false){
 this.mission=sector(profile.run)
 this.powerTarget=campaignMode?null:targetFor(profile.run)
 this.previousCuts=storedCuts(profile.run,this.powerTarget)
 this.sortieIndex=profile.runs+1
 this.sortieId=campaignMode?'':this.sortieIndex+'-'+Date.now().toString(36)
 const m=this.mission
 this.arena=arenas[m.chapter]
 this.stage=Number(!!stage||m.chapter===3)
 this.threat=(1+profile.run.difficulty*.35)*(1+(m.n-1)*.0015)
 this.rewardBonus=(m.n-1)*.002+profile.run.difficulty*.25
 this.levels[heroes[hero].weapon]=1;this.circuit=new Circuit(profile,hero,this);this.hp=this.max=this.circuit.hp}
 get timedOut(){return this.t>=RUN_LIMIT_SECONDS}
 get need(){return Math.ceil(12+this.lv*6+1.3*this.lv**2+1.05*Math.max(0,this.lv-9)**3)}
 get range(){return 1+this.powerRank(this.levels[10])*.1+Math.min(.4,(this.circuit.v.range||0)/100)}
 get boss(){return this.enemies.find(e=>e.id>=9)}
 msg(s:string){this.notice=s;this.until=this.t+3}
 spawn(id:number,m=(this.t+1e-8)/WAVE_SECONDS){
 let e=new Bot(id,m),a=rand()*6.283,r=this.target?120+rand()*230:this.t<3?240+rand()*90:760
 e.x=this.x+Math.cos(a)*r;e.y=this.y+Math.sin(a)*r
 e.max=e.hp=E[id].hp*(id===10?.76:1+m*.055+Math.max(0,m-10)**2*.012);e.hp=e.max=e.max*this.threat*(this.stage?1+.18*Math.min(1,m/12):1);e.dash=id===10?0:rand()*4
 if(id>=9)e.guardian=new GuardianBrain(this.mission.chapter)
 this.enemies.push(e)
 if(id===8)this.msg(this.foeName(id)+' 출현')
 }
 seek(m:number){
  this.t=m*WAVE_SECONDS;this.relay=undefined;this.discharge=undefined;this.cutUntil=0
  this.relaySlot=powerGrid.times.filter(t=>t<this.t).length
  this.event=events.filter(e=>e.minute<m).length;this.target=0;this.enemies=[];this.shots=[];this.drops=[]
  this.pickups=[];this.bursts=[];this.nextLevelAt=0;this.zones=[];this.hostile=[];this.budget=20
  this.formation=-1;this.signature=new Signature();this.droneShot=this.t+3
 }
 wave(){
 while(events[this.event]?.minute<=(this.t+1e-8)/WAVE_SECONDS&&!this.target){
 let {type,minute}=events[this.event++]
 if(type===10){this.enemies=[];this.shots=[];this.hostile=[];this.signature=new Signature()}
 this.spawn(type,minute)
 if(type===10){const boss=this.enemies[this.enemies.length-1];boss.x=this.x+240;boss.y=this.y}
 }
 const schedule=this.stage?trench:waves;let i=schedule.findIndex(w=>w.minute>(this.t+1e-8)/WAVE_SECONDS)-1
 if(i<0&&!this.target)return
 let w=schedule[Math.max(0,i)],n=schedule[Math.max(0,i)+1]
 let limit=this.target||Math.floor(w.count+(n.count?w.minute===n.minute?0:(n.count-w.count)*((this.t+1e-8)/WAVE_SECONDS-w.minute)/(n.minute-w.minute):0))
 if(!this.target&&w.burst&&this.formation!==Math.floor((this.t+1e-8)/WAVE_SECONDS)){
 this.formation=Math.floor((this.t+1e-8)/WAVE_SECONDS);const count=Math.max(0,Math.floor(limit*w.burst)-this.enemies.length)
 for(let j=0;j<count;j++){this.spawn(pick(w.types));let e=this.enemies[this.enemies.length-1],a=j*6.283/count,r=330+100*rand();e.x=this.x+r*Math.cos(a);e.y=this.y+r*Math.sin(a)}
 this.msg('경보 · 포위 대형')}
 if(this.target){while(this.enemies.length<limit)this.spawn(pick([0,1,2,3,4,5,6]));return}
 this.budget=Math.min(20,this.budget+w.rate/60)
 while(this.enemies.length<limit&&this.budget>=1){this.budget--;this.spawn(this.stage&&this.t<45?0:pick(w.types))}
 }
 choose(i:number){
 if(i>=12){
 const b=this.circuit,n=b.evo.size
 if(b.take(i-12)){this.hp+=b.hp-this.max;this.max=b.hp;this.upgradeEffect(skills[i-12].name,b.rank[i-12],parseInt(colors[skills[i-12].rarity].slice(1),16))}
 if(b.evo.size>n)this.ring(this,6,0xff82bb,.88)
 if(b.evo.size>n)this.msg('스킬 진화 · '+combos[Array.from(b.evo).pop()!].name)
 }else if(i<0){if(i===-1)this.circuit.heal(30);else this.gold+=15+5*(-i-2)}
 else if(canEquipWeapon(this.hero,i)&&this.levels[i]<items[i].max){this.levels[i]++;if(i<6)this.upgradeEffect(items[i].name,this.levels[i],kitColors[i])}
 this.choices=[];this.sound(650)
 }
 upgradeEffect(name:string,rank:number,color:number){
 if(rank<2)return
 this.ring(this,this.powerRank(rank),color,.8)
 this.msg(name+' · Lv.'+rank+(rank===3?' 최대 강화':' 강화'))
 }
 ring(point:Point,rank:number,color:number,duration=.23){
 if(this.upgradeRings.length>=24)return
 this.upgradeRings.push({x:point.x,y:point.y,until:this.t+duration,rank,color})
 }
 // Weapons enter the build from kills. Even levels only upgrade owned weapons.
 dropKit(e:Bot){
  const rules=balance.sortie
  const held=(i:number)=>this.levels[i]+this.pickups.filter(p=>p.id===i).length
  const due=rules.weaponTimes[this.weaponDrops]
  if(due!==undefined&&this.t>=due&&this.kills>=1+this.weaponDrops*2){
   const pool=W.map((_,i)=>i).filter(i=>!held(i)&&canEquipWeapon(this.hero,i))
   if(pool.length){
    // Give each profession an opening where its own attacks remain legible.
    const support=this.weaponDrops<2?pool.filter(i=>i>=3):[]
    const id=pick(support.length?support:pool)
    this.spawnKit(id,e)
    this.weaponDrops++
    return
   }
   this.weaponDrops=rules.weaponTimes.length
  }
  if(this.t<this.nextPassive)return
  this.nextPassive=this.t+rules.passiveInterval
  this.dropPassive(e)
 }
 dropPassive(p:Point){
  const pool=P.map((_,i)=>i+6).filter(i=>this.levels[i]+this.pickups.filter(t=>t.id===i).length<P[i-6].max)
  const pairs=evolutions.filter(r=>this.levels[r.weapon]&&!this.levels[r.passive+6]&&pool.includes(r.passive+6)&&!this.pickups.some(t=>t.id===r.passive+6))
  if(!pool.length)return false
  const id=pairs.length?pairs.sort((a,b)=>this.levels[b.weapon]-this.levels[a.weapon])[0].passive+6:pick(pool)
  this.spawnKit(id,p)
  return true
 }
 pickupKits(dt:number){
  while(this.bursts.length&&this.t-this.bursts[0].born>=.85)this.bursts.shift()
  for(let i=this.pickups.length-1;i>=0;i--){
   const p=this.pickups[i],distance=Math.sqrt(dist(this,p)),age=this.t-p.born
   if(distance<33){
    this.pickups.splice(i,1)
    const rank=this.levels[p.id]=Math.min(items[p.id].max,this.levels[p.id]+1)
    this.ring(this,this.powerRank(rank),kitColors[p.id],.6)
    this.msg((p.id<6?grades[W[p.id].rarity]+' 무기':'패시브')+' 획득 · '+items[p.id].name+' Lv.'+rank)
    this.sound(760)
   }else if(age>.25&&(distance<195||age>=(p.id<6?.65:balance.sortie.magnetDelay))){
    const step=Math.min(1,dt*825/distance)
    p.x+=(this.x-p.x)*step;p.y+=(this.y-p.y)*step
   }
  }
 }
 reward(chest=-1){
  if(chest>=0){
   const evo=evolutions.find(e=>canEquipWeapon(this.hero,e.weapon)&&chest>=e.minute&&!this.evolutions.has(e.weapon)&&this.levels[e.weapon]>=W[e.weapon].max&&this.levels[6+e.passive])
   if(evo){
    this.evolutions.add(evo.weapon);this.ring(this,6,0xffb536,.88);this.msg('진화 완료 · '+evo.name);this.sound(990)
    this.fx.push({x:this.x,y:this.y,w:800,c:0xffd252,a:0,life:.35})
   }else if(chest>0||!this.dropPassive(this)){this.gold+=15;this.msg('상자 · 15 G')}
   return
  }
  if(this.lv%2)this.choices=this.circuit.offers()
  else{
   const pool=W.map((_,i)=>i).filter(i=>this.levels[i]>0&&this.levels[i]<W[i].max&&canEquipWeapon(this.hero,i))
   // Give each pilot a reliable path to their signature weapon before the
   // first boss. The second card and all later selections stay random.
   const starter=pool.indexOf(heroes[this.hero].weapon)
   if(this.lv<=4&&starter>=0)this.choices.push(pool.splice(starter,1)[0])
   while(pool.length&&this.choices.length<2)this.choices.push(pool.splice(Math.floor(rand()*pool.length),1)[0])
  }
  if(!this.choices.length){this.gold+=20;this.msg('강화 완료 · 20 G');return}
  if(this.auto)this.choose(this.choices[0])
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
 hurt(d:number){this.circuit.hurt(d*Math.sqrt(this.threat))}
 updateRelay(dt:number){
  if(this.discharge&&this.t-this.discharge.born>.85)this.discharge=undefined
  if(this.target||this.campaignMode||this.t>=30*WAVE_SECONDS){this.relay=undefined;return}
  if(!this.relay){
   while(this.relaySlot<powerGrid.times.length&&
    (this.t>=this.nextRelay+powerGrid.duration||(this.cutSlots&(1<<this.relaySlot))))this.relaySlot++
   if(this.t+1e-8<this.nextRelay-powerGrid.preview)return
   this.relay=new PowerRelay(this.mission.chapter,this.relaySlot++,this,this.mission.n)
   this.sound(595)
  }
  const r=this.relay
  const result=r.update(this.t,this,dt)
  if(!result)return
  if(result==='step'){this.sound(690);return}
  this.relay=undefined
  if(result==='expired'){
   this.msg(Number.isFinite(this.nextRelay)?'차단 시간 종료 · 다음 전원 '+Math.ceil(this.nextRelay-this.t)+'초 후':'차단 시간 종료 · 최종 보스에 대비하세요')
   return
  }
  this.cutSlots|=1<<r.slot
  this.relayCount++;this.gold+=35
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
  this.cutUntil=this.t+2.6
  this.sound(820)
 }
 tick(dt:number,dx:number,dy:number){
 if(this.hp<=0||this.won||this.timedOut||this.choices.length)return
 this.t=Math.min(RUN_LIMIT_SECONDS,this.t+dt);if(this.upgradeRings.length)this.upgradeRings=this.upgradeRings.filter(r=>r.until>this.t);this.inv-=dt
 let l=this.levels,s=195*(1+Math.min(.35,(this.circuit.v.speed||0)/100)+this.powerRank(l[8])*.08+(this.hero===1?.2:0)+bonus(3,this.upgrades[3]||0)/100)*dt/(Math.hypot(dx,dy)||1)
 this.moving=!!(dx||dy);if(dx)this.facing=dx>0?-1:1
 this.x+=dx*s;this.y+=dy*s;if(l[11])this.circuit.heal(this.powerRank(l[11])*.3*dt)
 this.updateRelay(dt)
 this.wave()
 const leader=this.boss
 if(this.stage&&this.t>=this.droneShot&&this.t>=45&&!leader){
 const source=this.enemies.find(e=>e.id===1||e.id===8)
 if(source){
 for(let k=-1;k<=1;k++){
 const a=angle(source,this)+k*.24
 this.hostile.push({x:source.x,y:source.y,vx:165*Math.cos(a),vy:165*Math.sin(a),ttl:5})
 }
 }
 this.droneShot=this.t+3
 }
 for(let j=this.hostile.length-1;j>=0;j--){let p=this.hostile[j];p.x+=dt*p.vx;p.y+=dt*p.vy
 if(dist(p,this)<17**2){this.hurt(10);p.ttl=0}
 if((p.ttl-=dt)<=0)this.hostile.splice(j,1)}
 for(let a of this.grid.values())a.length=0
 if(this.grid.size>250)this.grid.clear()
 let nearest:Bot|undefined,best=Infinity
 for(let e of this.enemies){
 let id=e.id,def=E[id],a=angle(e,this),d=dist(this,e),v=def.speed*dt*this.circuit.status(e,dt)
 if(d>1100**2&&!e.guardian?.cast){e.x=this.x-Math.cos(a)*750;e.y=this.y-Math.sin(a)*750}
 if(e===leader&&e.guardian&&e.hp>0){
  const locked=e.guardian.tick(e,this,{x:dx,y:dy},this.t,!this.relay,n=>this.hurt(n),this.sound)
  d=dist(this,e)
  if(locked||d<82**2)v=0
  else if(d>252**2)v=Math.max(v,dt*Math.min(390,160+(Math.sqrt(d)-252)*1.8))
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
 if(d<best&&e.hp>0){best=d;nearest=e}
 if(d<(def.size+11)**2&&!(e===leader&&e.guardian?.cast)){this.hurt(id===10?38:id>=8?19:id===5?16:9);if(id===5&&!this.idle)e.hp=0}
 }
 if(!this.idle)this.circuit.update(dt,nearest)
 if(!this.idle&&nearest)this.attack(dt,nearest)
 if(!this.idle)this.signature.advance(this,dt)
 for(let i=this.enemies.length-1;i>=0;i--){
 let e=this.enemies[i];if(e.hp>0)continue
 this.kills++;if(!this.target&&e.id<8)this.dropKit(e);this.circuit.death(e);if(e.id===8)this.elite++;if(e.id===9)this.bossKills++;this.gold+=e.id>=8?30:this.kills%75===0?1:0
 if(e.id===10){if(this.hp>0){this.won=true;this.gold+=300}}
 else if(e.id>=8)this.drops.push({x:e.x,y:e.y,chest:e.id===9?e.minute:0,value:0})
 else if(this.drops.length<350)this.drops.push({x:e.x,y:e.y,value:GEM_XP,chest:-1})
 else {
 const gem=this.drops.find(drop=>drop.chest<0)
 if(gem){gem.value+=GEM_XP;if(dist(gem,this)>550**2){gem.x=e.x;gem.y=e.y}}
 else this.drops.push({x:e.x,y:e.y,value:GEM_XP,chest:-1})
 }
 for(let j=0;j<3&&this.fx.length<240;j++)this.fx.push({x:e.x,y:e.y,a:rand()*6.28,w:8,c:0xff815b,life:.18})
 this.enemies[i]=this.enemies[this.enemies.length-1];this.enemies.pop()
 }
 this.pickupKits(dt)
 for(let i=this.drops.length-1;i>=0;i--){
 let g=this.drops[i],d=dist(g,this)
 if(d<24**2){this.drops.splice(i,1);if(g.chest>=0){this.reward(g.chest);break}this.xp+=g.value}
 else if(d<(100*(1+(this.circuit.v.magnet||0)/100+this.powerRank(l[9])*.25+bonus(4,this.upgrades[4]||0)/100))**2){let a=angle(g,this);g.x+=Math.cos(a)*440*dt;g.y+=Math.sin(a)*440*dt}
 }
 if(!this.choices.length&&this.xp>=this.need&&this.t>=this.nextLevelAt&&!(this.lv===1&&this.pickups.some(p=>p.id<6))){this.nextLevelAt=this.t+balance.sortie.levelInterval;this.xp-=this.need;this.lv++;if(this.lv%5===0)this.collectGems();this.reward()}
 for(let i=this.fx.length-1;i>=0;i--){let p=this.fx[i];p.life-=dt;if(p.life<=0)this.fx.splice(i,1);else if(p.w===8){p.x+=Math.cos(p.a)*140*dt;p.y+=Math.sin(p.a)*140*dt}}
 }
 attack(dt:number,first:Bot,fire=true){
 const v=this.circuit.v;let l=this.levels.map(n=>this.powerRank(n)),mult=this.circuit.attack/100+(this.hero===0?1.1:1)+.1*l[6]+bonus(0,this.upgrades[0]||0)/100,cool=Math.max(.38,(1-.05*l[7])*(this.hero===2?.85:1)*(1-this.circuit.haste/100))
 let damage=(i:number)=>weaponPower(i,l[i],this.weaponScale,v.pierce||0)*mult
 let hit=(e:Bot,d:number,id:number)=>this.circuit.hit(e,d,weaponKinds[id])
 this.signature.update(this,dt,first,fire,cool,damage)
 for(let kind=3;kind<6;kind++){
 if(!l[kind]||(this.cd[kind]-=dt)>0||!fire)continue
 this.cd[kind]=attackInterval(kind,l[kind],cool)
 const enhanced=this.evolutions.has(kind)
 let center:Point=kind===4?this:first
 if(kind===5){
 let max=0
 for(let cells of this.grid.values())if(cells.length>max){max=cells.length;center=cells[0]}
 }
 const count=enhanced&&kind!==3?3:1
 for(let j=0;j<count;j++){
 const target=kind===5&&j?pick(this.enemies):center
 this.zones.push({kind,x:target.x+(kind===4?(j-1)*70*(count>1?1:0):0),y:target.y,
 time:kind===3?(enhanced?2.4:.85):kind===4?8:.6,
 r:(kind===3?155:kind===4?(enhanced?125:78):118)*this.range,pulse:0})
 }
 }
 for(let j=this.zones.length-1;j>=0;j--){
 const z=this.zones[j];z.time-=dt;z.pulse-=dt
 if(z.kind===4&&z.time>0&&this.enemies.some(e=>dist(z,e)<48**2))z.time=0
 if(z.kind===3||z.time<=0){
 for(const e of this.enemies)if(dist(z,e)<z.r*z.r){
 if(z.kind===3&&e.id<8){e.x+=(z.x-e.x)*dt*3;e.y+=(z.y-e.y)*dt*3}
 if(z.time<=0)hit(e,damage(z.kind),z.kind)
 else if(z.pulse<=0&&this.evolutions.has(3))hit(e,damage(3)*.23,3)
 }
 if(z.pulse<=0)z.pulse=.22
 }
 if(z.time<=0){
 if(this.powerRank(this.levels[z.kind])>=3)this.ring(z,this.powerRank(this.levels[z.kind]),[0,0,0,0xb692ff,0x81ff87,0xffcc56][z.kind]);
 const c=[0,0,0,0xb692ff,0x81ff87,0xffcc56][z.kind]
 if(this.campaignMode)this.fx.push({x:z.x,y:z.y,w:z.r,a:0,c,life:.23,blast:true,tool:z.kind})
 else for(let k=0;k<8;k++)this.fx.push({x:z.x,y:z.y,w:z.r*1.8,a:k*.393,c,life:.14})
 this.zones.splice(j,1)
 }
 }
 }
 paint(){
 begin(this.x,this.y,this.mission.chapter)
 if(this.relay)powerField.ground(this.relay,this.t)
 for(const z of this.zones){
 let c=[0,0,0,0xb183ff,0x78ff7d,0xffc953][z.kind]
 draw(16,z.x,z.y,z.r*2,z.r*2,c,this.t,z.time<.2?1:.6)
 draw(z.kind===3?Art.Gravity:z.kind===4?Art.Mine:Art.Target,z.x,z.y,z.r,z.r,c,z.kind===3?this.t*4:0)
 if(z.kind===5&&z.time<.18){draw(-1,z.x,z.y-350,27,700,c,0,.6);draw(-1,z.x,z.y-350,9,700,0xfff9d7)}
 }
 for(let g of this.drops)if(g.chest>=0){
 const scale=Math.max(1,Math.abs(g.x-this.x)/(view.width/2-32),Math.abs(g.y-this.y)/(view.height*.36))
 const x=this.x+(g.x-this.x)/scale,y=this.y+(g.y-this.y)/scale
 draw(16,x,y,42,42,g.chest>=10?0xffcb41:0x90c7ff,this.t)
 draw(13,x,y,scale>1?22:34)
 }else draw(12,g.x,g.y,g.value>1?20:14,g.value>1?24:18,g.value>1?0x97ff52:0x30efee)
 const leader=this.boss,cast=leader?.guardian?.cast
 if(cast)bossField.ground(cast,this.t)
 for(let e of this.enemies){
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
 signatureField.paint(this)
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
 for(const p of this.bursts)lootBeam(p.x,p.y,this.t-p.born,kitColors[p.id],W[p.id]?.rarity??0)
 for(const p of this.pickups){
  const y=p.y+Math.sin(this.t*6)*4
  draw(16,p.x,y,68,68,kitColors[p.id],this.t*2)
  draw(Art.KitFrame+p.id,p.x,y,54,54,kitColors[p.id]);draw(Art.KitIcon+p.id,p.x,y,54)
 }
 if(this.relay)powerField.guide(this.relay,this,this.t)
 if(this.discharge)powerField.flash(this.discharge,this.t)
 if(cast)bossField.front(cast,this.t)
 if(leader&&!this.relay)bossField.indicator(leader,this,this.mission.chapter,view)
 for(const p of this.hostile)draw(Art.EnemyShot,p.x,p.y,21)
 this.circuit.paint();signatureField.hero(this)
 draw(-1,this.x,this.y+43,66,8,0x070917);draw(-1,this.x-33+33*this.hp/this.max,this.y+43,66*this.hp/this.max,5,0x48ffb7)
 end()
 }
}


