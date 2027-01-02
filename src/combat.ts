import {commonFor} from './domain/sharedSkills'
import {huntGoal} from './domain/hunt'
import {FieldSupport} from './domain/sharedCombat'
import {evolution as form} from './domain/arsenal'
import {effect,squadCount,volleyPower} from './domain/skillEffects'
import {bonus} from './domain/training'
import {autoPeriod} from './domain/pilotGrowth'
import {damageFactor,canUse,type AttackKind} from './domain/traits'
import {multiplier} from './domain/campaign'
import {totalImpact} from './domain/spotlight'
import {RelicPowers} from './domain/relicPowers'
import type {Game,Bot} from './game'
import {Build,Profile,fieldPower,balance as cap} from './meta'
import {draw} from './render'
type P={x:number,y:number}
const near=(a:P,b:P,r:number)=>(a.x-b.x)**2+(a.y-b.y)**2<r*r
export class Circuit extends Build{
 readonly relics:RelicPowers
 private support=new FieldSupport()
 cooldownReady=0;recoveryReady=0;propagation=4;skillGlowAt=0;attackGlow=0;shield=0;spent=0;pulse=0;timer=0;shots=0;fast=0;combo=0;quota=0;regen=0;guard=0
 fog:(P&{end:number})[]=[]
 incoming=1
 absorbed=0
 lost=0
 contacts=0
 equipmentPower:number
 private suitReady=0;private pulseReady=0
 backupReady=0;probeReady=0;iceReady=0;ghostReady=0
 constructor(p:Profile,h:number,public g:Game){
  super(p,h,g.campaignMode?5:cap.sortie.cap,g.manual&&!g.practice)
  this.relics=new RelicPowers(g,(e,n)=>this.deal(e,n))
  this.equipmentPower=g.campaignMode?0:fieldPower(p)
 }
 protected get needsGuard(){
  const g=this.g
  return g.hunting&&g.hp>0&&(g.hp<=g.max*.45||g.kills>=huntGoal*2/3&&g.hp<=g.max*.8)
 }
 allowed(id:number){
  return (!commonFor(id)||this.g.manual&&!this.g.practice)&&super.allowed(id)
 }
 // Primary strikes use the equipped build. A subsequent contact from the
 // same cast keeps armor and boss multipliers, without re-triggering cards.
 resonate(e:Bot,damage:number,kind?:AttackKind){
  if(e.hp<=0||!this.g.canHit(e))return
  if(kind){this.hit(e,damage,kind);return}
  this.deal(e,damage)
  e.flash=this.g.t+.075
 }
 private deal(e:Bot,n:number){
  if(!this.g.canHit(e))return
  const boss=e.id>=8
  const factor=this.g.campaignMode?
   (1+this.equipmentPower/100)*multiplier(this.profile.run)*(boss?1+(bonus(4,this.g.upgrades[4]||0)+(this.v.boss||0))/100:1):
   (1+this.equipmentPower/100)*(boss?1+((this.v.hunter||0)+(this.v.boss||0))/100:1)*(e.id>=9?1+this.g.power.boost/100:1)
  if(e.id===10&&this.g.finalRules)n*=(1+this.g.finalRules.percent/100)*(1+this.g.counterBonus/100)
  e.hp-=n*factor*(1+totalImpact(this.v)/100)*(this.g.campaignMode&&e.pigmentUntil>this.g.t?1.12:1)
  if(boss&&n>0&&this.v.relicEncore)this.relics.finish(e,this.v.relicEncore)
  if(!boss&&this.v.execute&&e.hp>0&&e.hp<=e.max*this.v.execute/100){e.hp=0;e.erased=true}
 }
 get c(){return this.profile.crew[this.hero]}
 get pulseInterval(){return this.g.campaignMode?autoPeriod(this.profile,this.hero,0):6-this.c.star*.28}
 get count(){return squadCount(this.v)}
 get hp(){return Math.min(cap.maxHP,Math.round(this.v.hp))+bonus(1,this.g.upgrades[1]||0)}
 get fury(){return this.v.fury&&this.g.hp<this.g.max*.35?1:0}
 get surge(){return this.v.surge&&this.g.t%12<3?1:0}
 get attack(){return Math.min(cap.attack,(this.v.attack||0)+this.fury*15*(this.v.fury||0)+this.surge*14*(this.v.surge||0)+(this.shield&&this.hero===6?10:0))}
 get haste(){return Math.min(cap.haste,(this.v.haste||0)+this.fury*12+(this.fast>this.g.t?12:0))}
 protect(n:number,periodic=false){
  // A small automatic refill cannot reduce an existing mission shield.
  if(periodic)n*=this.g.trace.recovery(this.g.t)
  const limit=this.g.max*(periodic&&!this.g.campaignMode?cap.sortie.pulseShield/100:.45)
  this.shield=Math.max(this.shield,Math.min(limit,this.shield+n))
 }
 heal(n:number){
 const g=this.g;n*=(1+(this.v.heal||0)/100)*g.trace.recovery(g.t)
 if(this.v.overflow&&g.hp+n>g.max)this.protect((g.hp+n-g.max)*Math.min(.9,(this.v.overLimit||55)/100*this.v.overflow))
 g.hp=Math.min(g.max,g.hp+n)
 }
 hurt(n:number){
 const g=this.g,v=this.v
 if(g.god||g.inv>0||g.random()*100<Math.min(cap.evade,v.evade||0))return
 const raw=Math.max(1,n*this.incoming-Math.min(cap.armor,(v.armor||0)+(v.drone||0))-bonus(9,g.upgrades[9]))*(1-bonus(5,g.upgrades[5]||0)/100)
 const dmg=this.relics.mitigate(v,raw)
 const absorb=Math.min(this.shield,dmg)
 this.contacts++;this.absorbed+=absorb;this.lost+=Math.min(g.hp,dmg-absorb)
 this.shield-=absorb;g.hp-=dmg-absorb
 if(v.reserve&&g.hp>0&&g.hp<=.30*g.max&&g.t>=this.backupReady){this.protect(v.reserve);this.backupReady=g.t+24;g.ring(g,5,0x70ebff)
  if(this.evo.has(form.backup)){g.links.fuse(g,form.backup,g,42);g.hostile=g.hostile.filter(p=>!near(g,p,185));this.heal(g.max*.12);g.ring(g,6,0x69ffcf,.6)}
 }
 g.inv=.5+effect.phase(v.phase||0);g.sound(95)
 if(v.thorns)this.blast(g,150,dmg*v.thorns*2,0xff7766,0,'melee')
 if(this.evo.has(7)&&!g.links.fuse(g,7,g,90))this.blast(g,320,90,0xffe7ad,0,'melee',4)
 if(v.barrier&&(this.guard+=dmg)>=28){this.guard=0;this.protect(12*v.barrier)}
 if(g.hp<=0&&this.spent<Math.min(2,Math.floor(v.revive||0))){this.spent++;g.hp=g.max*(.41+.04*Math.max(1,g.powerRank(this.rank[26])));g.inv=3;g.msg('자동 복원 · 다시 일어났어요')}
 if(g.hp<=0)this.relics.restore(v)
 return true
 }
 flash(a:P,b:P,c:number){
 if(this.g.fx.length<220)this.g.fx.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,a:Math.atan2(b.y-a.y,b.x-a.x),life:.13,w:Math.hypot(b.x-a.x,b.y-a.y),c})
 }
 blast(p:P,r:number,d:number,c:number,spread=0,kind:AttackKind='area',element=-1,tier=4){
 if(!canUse(this.hero,kind))return
 d*=damageFactor(this.hero,kind)
 if(this.quota++>=(this.g.campaignMode?10:4))return
 let n=0
 for(const e of this.g.enemies)if(e.hp>0&&near(p,e,r)&&this.g.canHit(e)){
 this.deal(e,d)
 if(spread===1)e.burn=this.g.t+2
 if(spread===2)e.venom=this.g.t+3
 if(n<(this.g.manual?1:5))this.flash(p,e,c)
 if(++n>=(this.g.campaignMode?26:9))break
 }
 if(this.g.campaignMode){
  if(this.g.fx.length<220)this.g.fx.push({x:p.x,y:p.y,w:r,a:0,c,life:.23,blast:true})
 }else if(this.g.manual&&element>=0)this.g.links.proc(this.g,p,element,tier,r)
 else if(!this.g.manual)for(let k=0;k<4&&this.g.fx.length<220;k++)this.g.fx.push({x:p.x,y:p.y,w:r*1.25,a:k*.785,c,life:.12})
 }
 private discharge(e:Bot,shield:number,damage:number,color:number){
  const g=this.g
  if(!shield||!g.manual||g.t<this.suitReady)return
  this.suitReady=g.t+4
  this.protect(shield,true)
  if(e.id>=8)this.deal(e,damage)
  g.ring(g,3,color,.35)
 }
 hit(e:Bot,d:number,kind:AttackKind='ranged'){
 if(!canUse(this.hero,kind))return
 const factor=damageFactor(this.hero,kind)
 if(e.hp<=0||!this.g.canHit(e))return
 const g=this.g,v=this.v,t=g.t,z=this.evo,pen=this.relics.pen(v,e)
 const crit=g.random()*100<Math.min(90,Math.min(cap.crit,v.crit||0)+bonus(6,g.upgrades[6]))||pen>0,element=1+Math.min(1,(v.element||0)/100)
 if(crit)d*=1.55+Math.min(1.5,(v.power||0)/100)+(pen+bonus(7,g.upgrades[7]))/100
 if(e.burn>t)d*=1+(v.burnBonus||0)/100
 if(e.cold>t||e.burn>t||e.venom>t||e.cut>t||e.curse>t)d*=1+(v.status||0)/100
 if(e.cold>t&&v.shatter)d*=1+.18*v.shatter
 if(e.curse>t)d*=1+effect.curse(v.curse||1)
 if(kind==='melee'&&v.push&&e.id<8&&t>=e.pushReady){
  const len=Math.hypot(e.x-g.x,e.y-g.y)||1
  e.x+=(e.x-g.x)*v.push/len;e.y+=(e.y-g.y)*v.push/len;e.pushReady=t+.75
  if(z.has(form.eject)&&!g.links.fuse(g,form.eject,e,27))this.blast(e,74,27,0xca93ff,0,'area',3)
 }
 e.direct=true;this.deal(e,factor*d);e.flash=t+.06
 if(v.relicPlayback||v.relicEcho||v.relicPrism)this.relics.strike(v,e,factor*d)
 if(e.id>=8&&z.has(form.probe)&&t>=this.probeReady){
  this.probeReady=t+2
  if(!g.links.fuse(g,form.probe,e,80)){
   this.deal(e,80);this.flash({x:e.x+18,y:e.y-112},e,0xca93ff)
  }
 }
 if(z.has(form.frost)&&this.shots%4===3&&t>=this.iceReady){
  this.iceReady=t+.5;if(!g.links.fuse(g,form.frost,e,26))this.blast(e,84,26,0x6adcff,0,'area',1)
 }
 if(v.fire){e.burn=t+2+(v.ember||0);e.heat=Math.min(4,e.heat+1)}
 if(v.cold){
  e.cold=t+1.6
  if(++e.frost>=3){
   e.stop=t+effect.cold(v.cold);e.frost=0
   this.discharge(e,v.iceShield,v.iceBreak,0x80dfff)
  }
 }
 if(v.bleed)e.cut=t+2
 if(v.poison)e.venom=t+3
 if(v.curse)e.curse=t+3
 if(v.leech&&this.regen>0){const a=Math.min(this.regen,d*effect.leech(v.leech));this.regen-=a;this.heal(a);if(z.has(4)){this.protect(a);g.links.fuse(g,4,e,15)}}
 const effectRank=g.powerRank(this.attackGlow)
 if(effectRank>=3&&!g.manual&&t>=this.skillGlowAt){
 this.skillGlowAt=t+.28
 g.ring(e,effectRank,e.cold>t?0x7deeff:e.burn>t?0xff9050:0xda9bff)
 }
 if(++this.shots%5===0&&v.burst){this.deal(e,factor*d*effect.burst(v.burst));this.flash(g,e,0xffcc74)}
 if(v.extra&&this.shots%4===0){this.deal(e,factor*d*effect.extra(v.extra));this.flash(g,e,0x88ffaa)}
 if(crit){
 if(v.critBolt)this.blast(e,120,20*v.critBolt*element,0x66baff)
 if(v.assassin&&++this.combo%2===0&&t>=this.pulseReady){
  this.pulseReady=t+(v.pulseInterval||0)
  this.blast(e,100,d*effect.assassin(v.assassin),0xff59cb,0,'area',3,this.rank[36])
 }
 if(z.has(3)&&!g.links.fuse(g,3,e,d*.32))this.blast(e,180,d*.3,0xff2244,0,'area',4)
 if(z.has(9)&&e.cut>t&&!g.links.fuse(g,9,e,42))this.blast(e,105,42,0xb83866,0,'area',0)
 }
 if(v.stack&&e.heat>=3){e.heat=0;this.blast(e,100,36*v.stack,0xff6320,0,'area',0,this.rank[37])}
 if(v.boom&&this.shots%5===0)this.blast(e,115,32*v.boom,0xffad52,0,'area',0,this.rank[15])
 if(v.splash&&this.shots%3===0)this.blast(e,94,15*v.splash,0xff8844,0,'area',3,this.rank[12])
 if(v.bolt&&this.shots%4===0)this.blast(e,148,20*element*v.bolt,0x85acff,0,'area',4,this.rank[18])
 if(z.has(1)&&e.cold>t&&this.shots%3===0&&!g.links.fuse(g,1,e,30*element))this.blast(e,145,28*element,0x5beaff,0,'area',1)
 if(z.has(8)&&e.cold>t&&e.burn>t&&t>e.shock){e.shock=t+1;if(!g.links.fuse(g,8,e,38*element))this.blast(e,105,35*element,0xffe482,0,'area',0)}
 }
 death(e:Bot){
 const g=this.g,v=this.v,z=this.evo
 if(v.relicRecycle)this.relics.recycle(v)
 if(e.erased&&z.has(form.shred)&&!g.links.fuse(g,form.shred,e,16)){this.blast(e,84,16,0x62ff8d,2,'area',2);g.ring(e,3,0x6df466)}
 if(e.direct&&this.propagation>=1){
 if(e.burn>g.t||e.venom>g.t||e.curse>g.t)this.propagation--
 if(e.burn>g.t&&(v.spread||z.has(0))&&!g.links.fuse(g,0,e,24*(v.spread||1)))this.blast(e,z.has(0)?165:95,24*(v.spread||1),0xff6745,z.has(0)?1:0,'area',0,z.has(0)?4:this.rank[16])
 if(e.venom>g.t&&z.has(2)&&this.fog.length<6){
  g.links.fuse(g,2,e,21)
  this.fog.push({x:e.x,y:e.y,end:g.t+3})
 }
 if(e.curse>g.t&&z.has(10)&&!g.links.fuse(g,10,e,16))this.blast(e,120,16,0x73ee79,2,'area',2)
 }
 if(v.rush&&g.kills%8===0){
  this.fast=g.t+effect.rush(v.rush)
  if(z.has(form.sprint)&&g.t>=this.ghostReady){this.ghostReady=g.t+6;g.inv=Math.max(g.inv,.68);g.links.fuse(g,form.sprint,g,27)}
 }
 if(v.reset&&g.kills%8===0&&g.t>=this.cooldownReady){this.cooldownReady=g.t+.4;g.cd.forEach((n,i)=>g.cd[i]=n-effect.reset(v.reset))}
 if(v.harvest&&g.kills%(g.campaignMode?5:20)===0&&g.t>=this.recoveryReady){this.recoveryReady=g.t+.65;this.heal(v.harvest);if(z.has(form.juice)){this.protect(2);g.links.fuse(g,form.juice,e,21)}}
 if(v.barrier&&g.random()<.015)this.protect(1)
 }
 status(e:Bot,dt:number){
 const t=this.g.t,v=this.v
 let dot=0
 if(e.burn>t)dot+=5*(v.fire||1)*Math.max(1,e.heat);else e.heat=0
 if(e.venom>t)dot+=7*(v.poison||1)
 dot*=damageFactor(this.hero,'magic')
 if(e.cut>t)dot+=6*(v.bleed||1)
 if(dot)this.deal(e,dot*dt*(1+Math.min(1,(v.element||0)/100)))
 if(e.id>=8)return 1
 if(e.stop>t)return 0
 const speed=e.cold>t?Math.max(.35,.7-.2*(v.slow||0)):Math.max(.8,1-.07*(v.slow||0))
 return e.bass>t?Math.min(speed,1-(v.bass||0)/100):speed
 }
 point(i:number){const a=this.g.t*2+i*6.28/Math.max(1,this.count);return {x:this.g.x+65*Math.cos(a),y:this.g.y+65*Math.sin(a)}}
 update(dt:number,first?:Bot){
 const g=this.g,v=this.v,z=this.evo
 this.propagation=Math.min(4,this.propagation+dt*6)
 this.attackGlow=Math.max(this.rank[8],this.rank[9],this.rank[12],this.rank[15],...this.rank.slice(16,23))
 this.quota=0;const leechCap=g.campaignMode?2:.9;this.regen=Math.min(leechCap,this.regen+dt*leechCap)
 if((v.regen||v.medic||g.upgrades[8])&&g.hp>0)this.heal(dt*(effect.regen(v.regen||0)+effect.medic(v.medic||0)+bonus(8,g.upgrades[8])))
 if(!first)return
 if(g.manual)this.support.update(g,first)
 if((this.timer-=dt)<=0){
 this.timer=.8/(1+Math.min(1,(v.petRate||0)/100))
 const count=this.count,shotPower=count?volleyPower(v)/count:0
 for(let j=0;j<count;j++){
 const other=j?g.enemies[Math.floor(g.random()*g.enemies.length)]:null
 const e=other&&g.canHit(other)?other:first
 this.flash(this.point(j),e,0x64ffca);this.hit(e,shotPower*(this.hero===7?1.25:1))
 if(v.elemental)e.burn=g.t+2
 if(v.mintShield&&g.canHit(e))this.discharge(e,v.mintShield,v.discharge,0x58efc2)
 if((v.petBolt||z.has(5))&&!g.links.fuse(g,5,e,22*(v.petBolt||1),this.point(j)))this.blast(e,140,21*(v.petBolt||1),0x42ceff,0,'area',4)
 }
 if(v.track||v.chain){this.flash(g,first,0xe1b5ff);this.hit(first,16*((v.track||0)+(v.chain||0)),v.chain?'magic':'ranged');if((z.has(13)||v.chain)&&!g.links.fuse(g,13,first,21))this.blast(first,z.has(13)?235:110,18,0xdab6ff)}
 if(v.orbit)this.blast(g,94,22*v.orbit,0x6dffe3,0,'melee',2,this.rank[33])
 if(z.has(11)&&!g.links.fuse(g,11,g,43))this.blast(g,220,33,0xaaffaf,0,'melee',2)
 for(const f of this.fog)if(f.end>g.t)this.blast(f,125,22,0x55ff86,0,'area',2)
 this.fog=this.fog.filter(f=>f.end>g.t)
 }
 if(g.t<this.pulse)return
 this.pulse=g.t+this.pulseInterval
 g.signature.armed=true
 if(v.shield)this.protect(effect.shield(v.shield),true)
 const pulseRank=g.powerRank(Math.max(...this.rank.slice(23,40)));if(pulseRank>=3)g.ring(g,pulseRank,0x8cffce,.45)
 if(v.ascend)this.blast(g,245,38+5*v.ascend,0xafffff)
 if(z.has(12)){this.heal(4);this.protect(5);if(!g.links.fuse(g,12,g,19))this.blast(g,150,10,0x7fffd0,0,'area',5)}
 if(z.has(14)&&this.fury&&this.surge&&!g.links.fuse(g,14,g,132))this.blast(g,400,132,0xff4477,0,'area',0)
 if(z.has(6)&&!g.links.fuse(g,6,first,29))for(let i=-2;i<=2;i++)g.shots.push({x:g.x,y:g.y,a:Math.atan2(first.y-g.y,first.x-g.x)+i*.24,life:1,left:4,hits:new Set()})

 }
 paint(){
 const g=this.g
 if(this.c.star>=5||this.c.awake)draw(16,g.x,g.y,86,86,this.c.awake?0xffb657:0xc984ff,-g.t,.65)
 if(g.manual)return // Player-controlled battles draw the squad in surgeArt.
 for(let i=0;i<this.count;i++){const p=this.point(i);draw(12,p.x,p.y,18,24,0x73ffb2,g.t)}
 for(const f of this.fog)draw(16,f.x,f.y,250,250,0x66ff77,g.t,.6)
 for(let j=0;canUse(this.hero,'melee')&&j<Math.min(4,(this.v.orbit||0)+(this.evo.has(11)?2:0));j++){
 const a=g.t*5+j*Math.PI,r=j>=(this.v.orbit||0)?194:84
 draw(12,g.x+r*Math.cos(a),g.y+r*Math.sin(a),14,28,0xc7f673,a)
 }

 }
}
