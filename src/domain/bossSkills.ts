import {combatCue} from './combatCue'
import mastery from '../data/bossMastery.json'
import {masteryPattern} from './bossMastery'
import duels from '../data/bossDuels.json'
import skills from '../data/bossSkills.json'
import {bossStreak} from '../data/fieldBalance.json'
import {pressure} from '../data/sortieBoss.json'
export {skills as bossSkills}
export type BossSkill=typeof skills[number][number]
export type Attack=Pick<BossSkill,'id'|'name'|'hint'|'wind'|'damage'|'cycle'>
export const guardianMoves:Attack[][]=skills.map((basic,i)=>[...basic,...duels[i].moves,...mastery[i]])
export const moveTier=(slot:number)=>Math.max(0,slot-3)
export const movesAt=(chapter:number,tier:number)=>guardianMoves[chapter].filter((_,i)=>moveTier(i)<=tier)
export type Position={x:number,y:number}
type Body=Position&{hp:number,max:number,id:number}
type Shape='disc'|'lane'|'fan'|'wave'|'dart'|'rush'|'sweep'
export type Strike=Position&{
 shape:Shape,start:number,duration:number,angle:number,length:number,r:number,
 inner:number,arc:number,turn:number,fake:boolean,hit:boolean,tracking:boolean
}
export type Cast={
 skill:Attack,slot:number,chapter:number,origin:Position,target:Position,started:number,
 strikes:Strike[],rage:boolean,mini:boolean,wind:number,ends:number,lockedUntil:number,
 nextSound:number,lastHit:number,led?:boolean
}
const pi=Math.PI,tau=pi*2
const at=(o:Position,a:number,d:number)=>({x:o.x+Math.cos(a)*d,y:o.y+Math.sin(a)*d})
const copy=(p:Position)=>({x:p.x,y:p.y})
const direction=(p:Position,q:Position)=>Math.atan2(q.y-p.y,q.x-p.x)
const distance=(p:Position,q:Position)=>Math.hypot(p.x-q.x,p.y-q.y)
const angleDiff=(a:number,b:number)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
export const bounded=(x:number)=>Math.max(0,Math.min(1,x))
export const progress=(s:Strike,age:number)=>bounded((age-s.start)/s.duration)
export const tip=(s:Strike,age:number)=>at(s,s.angle,s.length*progress(s,age))
export const waveRadius=(s:Strike,age:number)=>s.inner+s.length*progress(s,age)
export const rayAngle=(s:Strike,age:number)=>s.angle+s.turn*progress(s,age)
export const warningAge=(s:Strike,cast:Cast)=>Math.max(0,s.start-cast.wind)
export function dodgeHint(c:Cast,t:number){
 if(c.led&&t-c.started<c.wind)return '예측 조준 · 경고를 보고 방향 전환'
 if(!c.rage)return c.skill.hint
 const release=t-c.started-c.wind
 switch(c.skill.id){
  case 'tomb':return release<.5?'고리 한가운데에서 대기':'고리가 사라지면 밖으로'
  case 'reset':if(release>.72)return '중앙 재폭발 · 왕관 사이로 이동';break
  case 'trident':if(release>.04)return '가로 전류 주의 · 창날 사이로';break
  case 'cleave':if(release>-.17)return '도끼가 찍힌 자리에서 벗어나기';break
  case 'undertow':if(release>.65)return '마지막 검기와 수직으로 이동';break
 }
 return c.skill.hint
}

// The painted boundaries and hit tests use the same world-space strike data.
export function within(s:Strike,age:number,p:Position){
 if(s.fake||age<s.start||age>=s.start+s.duration)return false
 const dx=p.x-s.x,dy=p.y-s.y
 if(s.shape==='dart'||s.shape==='rush')return distance(tip(s,age),p)<=s.r
 if(s.shape==='disc')return dx*dx+dy*dy<=s.r*s.r&&dx*dx+dy*dy>=s.inner*s.inner
 if(s.shape==='fan')return dx*dx+dy*dy<=s.r*s.r&&angleDiff(Math.atan2(dy,dx),s.angle)<=s.arc
 if(s.shape==='wave')return Math.abs(Math.hypot(dx,dy)-waveRadius(s,age))<=s.r&&angleDiff(Math.atan2(dy,dx),s.angle)>=s.arc
 const a=rayAngle(s,age),c=Math.cos(a),v=Math.sin(a),along=dx*c+dy*v
 return along>=0&&along<=s.length&&Math.abs(dy*c-dx*v)<=s.r
}

export function choreography(chapter:number,index:number,boss:Body,player:Position,velocity:Position,t:number,lockRadius?:number,slot=index%2,difficulty=0):Cast{
 const mini=boss.id===9,rage=!mini&&boss.hp<=boss.max*.5
 const skill=guardianMoves[chapter][slot],origin=copy(boss)
 const wind=skill.wind+(mini?.13:(rage?-.08:0)-.022*difficulty)
 // The warning is locked at cast time. A turn can dodge the predicted hit.
 const speed=lockRadius!==undefined&&!mini?Math.hypot(velocity.x,velocity.y):0
 const advance=speed?Math.min(225,speed*(lockRadius?wind*.97:.91))/speed:0
 const forecast=advance?{x:player.x+advance*velocity.x,y:player.y+advance*velocity.y}:undefined
 const target=forecast&&!lockRadius?forecast:copy(player)
 const a=direction(origin,target),side=a+pi/2
 const d=distance(origin,target),sign=index%4>=2?-1:1
 const strikes:Strike[]=[]
 const create=(shape:Shape,p:Position,delay:number,duration:number,r:number,angle=a,length=0)=>{
  const s:Strike={shape,...copy(p),start:wind+delay,duration,r,angle,length,inner:0,arc:0,turn:0,fake:false,hit:false,tracking:false}
  strikes.push(s)
  return s
 }
 const disc=(p:Position,delay:number,r:number,ttl=.26)=>create('disc',p,delay,ttl,r)
 const line=(center:Position,angle:number,delay:number,r:number,length=630,ttl=.29)=>create('lane',at(center,angle,-length/2),delay,ttl,r,angle,length)
 const dart=(p:Position,angle:number,delay:number,length=535,speed=308,r=20)=>create('dart',p,delay,length/speed,r,angle,length)
 const rush=(p:Position,q:Position,delay:number,seconds:number)=>create('rush',p,delay,seconds,46,direction(p,q),distance(p,q))
 const spread=(p:Position,angle:number,n:number,gap:number,delay:number)=>{
  for(let i=0;i<n;i++)dart(p,angle+(i-(n-1)/2)*gap,delay)
 }
 switch(skill.id){
  case 'cleave':{
   const cleave=create('fan',origin,0,.28,Math.max(215,d+32))
   cleave.arc=Math.round(Math.min(.93,Math.atan2(124,Math.max(50,d)))*20)/20
   if(rage)disc(target,.63,88)
   break
  }
  case 'fissure':
   for(let i=-1;i<=(rage?4:2);i++)disc(at(target,a,86*i),.18*(i+1),58,.5)
   break
  case 'skewer':
   rush(origin,at(target,a,118),0,.44)
   if(rage)for(const k of [-1,1])dart(target,a+k*pi/2,.5,220,238)
   break
  case 'icicles':
   spread(origin,a,mini?3:5,.33,0)
   if(!mini)spread(origin,a,rage?6:4,.33,.63)
   break
  case 'forecast':{
   const speed=Math.hypot(velocity.x,velocity.y)
   const dir=speed>0?Math.atan2(velocity.y,velocity.x):a
   const steps=mini?1:rage?3:2
   for(let j=0;j<=steps;j++)disc(at(target,dir,97*j),j*.22,68)
   break
  }
  case 'scan':{
   const ray=create('sweep',origin,0,1.32,23,a-sign*.63,615)
   ray.turn=sign*1.57
   if(rage)disc(target,.38,64)
   break
  }
  case 'tide':{
   const wave=create('wave',origin,0,1.56,21,a+sign*.47,500)
   wave.inner=36;wave.arc=mini?.58:.39
   if(!mini){
    const back=create('wave',origin,.84,1.56,19,a-sign*.47,500)
    back.inner=36;back.arc=rage?.33:.44
   }
   break
  }
  case 'undertow':
   for(const k of [-1,0,1])line(at(target,side,110*k),a,k===0?0:.67,39)
   if(rage)line(target,side,1.26,32)
   break
  case 'trident':
   for(const k of [-1,0,1])create('lane',at(origin,side,k*115),Math.abs(k)*.14,.42,26,a,Math.max(520,d+145))
   if(rage)line(target,side,.74,28)
   break
  case 'press':
   for(const gap of [190,95,0]){
    for(const k of gap?[-1,1]:[0])line(at(target,side,k*gap),a,(190-gap)*.0045,45,438,.23)
   }
   if(rage)disc(target,1.28,91)
   break
  case 'inferno':
   for(let k=0;k<(mini?2:rage?5:4);k++)disc(target,k*.4,71,.52).tracking=k>0
   break
  case 'pyre':
   disc(target,0,103)
   disc(target,.94,rage?292:249,.38).inner=96
   break
  case 'tomb':
   disc(target,0,mini?180:222,.72).inner=rage?60:79
   if(rage)disc(target,1.58,71)
   break
  case 'spirits':{
   const n=mini?4:rage?9:6
   for(let i=0;i<n;i++){
    const dir=side+i*tau/n
    dart(at(target,dir,199),dir+pi,i%2*.18,326,226,21)
   }
   break
  }
  case 'thunder':
   for(let k=-2;k<=2;k++)disc(at(target,side,k*90),.13*(2+k*sign),60)
   if(!mini)for(const k of [-1,1])disc(at(target,a,k*114),.92,62)
   if(rage)disc(target,1.26,70)
   break
  case 'zigzag':{
   const bend=at(at(target,a,-d*.29),side,sign*117)
   rush(origin,bend,0,.32)
   rush(bend,at(target,direction(bend,target),142),.52,.35)
   if(rage)disc(bend,.86,104)
   break
  }
  case 'hashtag':
   for(const i of [0,1]){
    const dir=a+i*pi/2+.26
    for(const k of [-1,0,1]){
     const echo=line(at(target,dir+pi/2,k*124),dir,i*.49,25,520,.37)
     echo.fake=k===sign*(i===1?-1:1)
    }
   }
   break
  case 'echo':
   for(const k of [-1,1]){
    const copy=at(origin,side,144*k)
    spread(copy,direction(copy,target),rage?5:3,.29,k===sign?0:.47)
   }
   break
  case 'edict':
   for(let j=0;j<(mini?1:rage?3:2);j++){
    for(let i=0;i<2;i++)line(target,j*pi/4+i*pi/2,.76*j,26,804)
   }
   break
  case 'reset':{
   disc(target,0,119,.28)
   const n=rage?12:8
   for(let i=0;i<n;i++)dart(target,a+i*tau/n,.55,476,280,23)
   if(rage)disc(target,1.42,107)
   break
  }
  case 'anvil':
   for(const k of [-1,1])create('fan',origin,0,.38,Math.max(270,d+76),a+k*.95).arc=.56
   line(target,a,.85,rage?62:49)
   if(rage)disc(origin,1.32,78)
   break
  case 'brand':{
   const arm=create('sweep',origin,0,1.56,24,a-sign*1.18,414)
   arm.turn=sign*2.72
   disc(origin,0,64,.92)
   if(rage)disc(target,1.42,74)
   break
  }
  case 'express':
   line(target,a,0,50,740,.46)
   for(const k of [-1,1])line(at(target,side,k*132),a,.86,54,740,.54)
   if(rage)line(target,a,1.64,46)
   break
  case 'shatter':
   for(const k of [-1,1]){
    const hub=at(target,side,k*102),beat=k===sign?0:.41
    disc(hub,beat,80)
    for(let j=-1;j<2;j++)dart(hub,direction(hub,target)+j*.79,beat+.28,360,248,18)
   }
   if(rage)line(target,side,1.54,30)
   break
  case 'offset':
   for(let i=0;i<(rage?4:3);i++){
    const mark=disc(target,i*.58,76)
    mark.tracking=i>0
   }
   line(target,a,.28,32)
   break
  case 'iris':
   disc(target,0,236,.7).inner=92
   line(target,side,1.12,52)
   if(rage)line(target,a,1.67,44)
   break
  case 'undertone':
   for(const k of [0,1]){
    const ray=create('sweep',origin,0,1.62,21,a+pi*k-.96*sign,410)
    ray.turn=sign*(rage?2.36:1.93)
   }
   break
  case 'sonar':{
   const out=create('wave',origin,0,1.25,19,a+sign*.5,386)
   out.inner=40;out.arc=.48
   const back=create('wave',origin,1.34,1.28,21,a-sign*.6,-386)
   back.inner=426;back.arc=rage?.37:.5
   break
  }
  case 'etch':{
   const elbow=at(target,side,sign*84)
   create('lane',at(elbow,a,-425),0,.51,42,a,462)
   create('lane',elbow,.43,.46,42,a-sign*pi/2,470)
   if(rage)disc(elbow,1.17,118)
   break
  }
  case 'rivet':
   for(let k=0;k<6;k++)disc(at(target,sign*k*pi/3,129),k*.23,74,.31)
   disc(target,rage?.46:.68,78)
   if(rage)disc(target,1.72,78)
   break
  case 'trim':
   line(target,0,0,32,610,.48)
   line(target,pi/2,.31,32,610,.48)
   if(rage)for(const k of [-1,1])line(target,pi*k/4,1.24,31)
   break
  case 'cinder':
   for(let j=0;j<5;j++)disc(at(target,a,j*74-106),j*.17,55,.3)
   for(let j=3;j>=0;j--)disc(at(target,a,j*74-106),.93+(3-j)*.17,rage?74:58,.28)
   break
  case 'lantern':
   for(let k=-1;k<=1;k++)line(at(target,side,k*114),a,0,52,512,.78).fake=k===sign
   if(rage)line(at(target,side,sign*114),a,1.48,52,512)
   break
  case 'wake':
   for(const k of [-1,1])line(at(target,side,k*124),a,0,52,508,1)
   for(let k=-1;k<=1;k++)dart(at(origin,side,k*48),a,.35,486,267,15)
   if(rage)disc(target,1.7,88)
   break
  case 'binary':
   for(const k of [-1,1]){
    const hub=at(target,side,k*167)
    const ray=create('sweep',hub,0,1.74,20,direction(hub,target)-sign*.94,297)
    ray.turn=sign*(rage?2.46:1.94)
   }
   break
  case 'comet':{
   const beyond=at(target,a,134)
   rush(origin,beyond,0,.46)
   disc(beyond,.46,84)
   rush(beyond,origin,.98,.52)
   if(rage)spread(origin,a,3,.55,1.54)
   break
  }
  case 'mirrorball':
   for(const k of [-1,1]){
    const twin=at(origin,side,k*155)
    line(twin,a,0,63,530,.58).fake=k!==sign
    if(k===sign)spread(twin,direction(twin,target),rage?5:3,.39,.42)
   }
   break
  case 'sync':
   line(target,side,0,55,570,.27)
   for(const k of [-1,1])line(at(target,a,k*122),side,k===sign?.76:1.02,66,570,.33)
   if(rage)line(target,side,1.84,53)
   break
  case 'corona':{
   const count=rage?8:6
   for(let i=0;i<count;i++){
    const dir=a+i*tau/count
    create('lane',at(origin,dir,58),i%2*.33,.46,21,dir,398)
   }
   disc(origin,1.17,138)
   break
  }
  case 'reboot':{
   for(const k of [0,1])line(target,a+k*pi/2,0,30,595,.34)
   const ring=create('wave',target,.88,1.53,24,a+pi/4*sign,481)
   ring.arc=rage?.46:.65;ring.inner=30
   if(rage)disc(target,1.24,91)
   break
  }
  default:masteryPattern(skill.id,{origin,target,a,side,d,sign,rage,at,create,disc,line,dart,rush,spread})
 }
 if(forecast&&lockRadius)disc(forecast,0,lockRadius,.24)
 const ends=Math.max(...strikes.map(s=>s.start+s.duration))
 const lockedUntil=Math.max(wind+.18,...strikes.filter(s=>s.shape==='sweep'||s.shape==='rush').map(s=>s.start+s.duration))
 return {skill,slot,chapter,origin,target,started:t,strikes,rage,mini,led:!!forecast,wind,ends,lockedUntil,nextSound:wind,lastHit:-Infinity}
}

export const feedbackSlot=-1
export function rageInterval(chapter:number,tier:number,normal:number){
 const rule=pressure.rageLead
 return tier>=rule.fromTier&&rule.chapters.includes(chapter+1)?Math.min(normal,rule.every):normal
}
// A failed weak-point link leaves a single red lane on the last heading.
// Both the preview and damage use this fixed rectangle. Turning beats it
// even at base speed. It doesn't steal a slot from the boss's rotation.
export function feedbackCast(chapter:number,tier:number,boss:Position,p:Position,v:Position,t:number):Cast{
 const skill=pressure.counter,wind=skill.wind
 const angle=v.x||v.y?Math.atan2(v.y,v.x):direction(boss,p)
 const s:Strike={shape:'lane',...at(p,angle,-480),angle,length:960,r:skill.halfWidth[tier],
  start:wind,duration:.28,arc:0,turn:0,inner:0,fake:false,hit:false,tracking:false}
 const ends=wind+s.duration
 return {skill,slot:feedbackSlot,chapter,origin:copy(boss),target:copy(p),started:t,strikes:[s],rage:false,
  mini:false,wind,ends,lockedUntil:ends,nextSound:wind,lastHit:-Infinity}
}

// One cast owns its hazards. The encounter discards them on death, seek or a boss change.
export class GuardianBrain{
 cast?:Cast
 dodges=0
 private connected=false
 private successiveHits=0
 get danger(){return this.successiveHits*bossStreak.step}
 index=0
 next=0
 constructor(readonly chapter:number,readonly leadEvery=0,readonly lockRadius=0,readonly difficulty=0){}
 feedback(boss:Body,p:Position,v:Position,t:number,sound:(hz:number)=>void){
  if(this.cast||boss.id!==10||boss.hp<=0)return
  this.cast=feedbackCast(this.chapter,this.difficulty,boss,p,v,t)
  this.next=t+this.cast.skill.cycle
  sound(combatCue.telegraph+this.chapter)
 }
 tick(boss:Body,p:Position,v:Position,t:number,canCast:boolean,hurt:(n:number)=>boolean|void,sound:(hz:number)=>void,slot=this.index%2){
  if(this.cast&&t-this.cast.started>this.cast.ends+.18){
   // A skill with several strikes still counts as a single pattern.
   if(!this.cast.mini&&!this.connected)this.dodges++
   this.successiveHits=!this.cast.mini&&this.connected?Math.min(bossStreak.limit,this.successiveHits+1):0
   this.connected=false
   this.cast=undefined
  }
  if(canCast&&!this.cast&&t>=this.next&&distance(boss,p)<(boss.id===9?368:402)){
   // Only bosses which already lead shots gain more forecasts on enrage.
   // Keep the full telegraph and let the player turn after the lock.
   const every=boss.hp<=boss.max*.5?rageInterval(this.chapter,this.difficulty,this.leadEvery):this.leadEvery
   const predict=boss.id===10&&every>0&&(this.index+1)%every===0
   const cast=this.cast=choreography(this.chapter,this.index++,boss,p,v,t,predict?this.lockRadius:undefined,slot,this.difficulty)
   this.next=t+cast.skill.cycle+(cast.mini?.8:(cast.rage?-.52:0)-this.difficulty*.065)
   sound(combatCue.telegraph+this.chapter)
  }
  const cast=this.cast
  if(!cast)return false
  const age=t-cast.started
  if(age>=cast.nextSound){sound(combatCue.strike+this.chapter);cast.nextSound=Infinity}
  for(const s of cast.strikes){
   if(s.tracking){
    s.x=p.x;s.y=p.y
    if(age>=warningAge(s,cast))s.tracking=false
   }
   if(s.shape==='rush'&&age>=s.start&&age<=s.start+s.duration){
    const q=tip(s,age)
    boss.x=q.x;boss.y=q.y
   }
   if(s.hit||age-cast.lastHit<.64||!within(s,age,p))continue
   s.hit=true;cast.lastHit=age
   if(hurt(Math.round(cast.skill.damage*(cast.mini?.64:1+this.danger/100))))this.connected=true
  }
  return age<=cast.lockedUntil
 }
}

// Auto battles condense each pattern into timed hits with an equivalent damage budget.
export class LaneSkill{
 index=0
 started=-Infinity
 next=0
 beat=0
 struck=-Infinity
 skill:BossSkill
 constructor(readonly chapter:number){this.skill=skills[chapter][0]}
 get charge(){return this.skill.wind*.62}
 get ends(){return this.started+this.charge+this.skill.beats.at(-1)!+.41}
 phase(t:number){return (t-this.started)/this.charge}
 tick(t:number,hurt:(scale:number)=>void){
  if(t>=this.next){
   this.skill=skills[this.chapter][this.index++%2]
   this.started=t;this.next=t+this.skill.lane;this.beat=0
  }
  const {lane,beats}=this.skill
  if(this.beat>=beats.length||t-this.started<this.charge+beats[this.beat])return false
  this.beat++;this.struck=t
  hurt(lane/1.65/beats.length)
  return true
 }
}
