import {bonus} from './domain/training'
import {damageFactor,canUse,type AttackKind} from './domain/traits'
import {multiplier} from './domain/campaign'
import type {Game,Bot} from './game'
import {Build,Profile,balance as cap} from './meta'
import {draw} from './render'
type P={x:number,y:number}
const near=(a:P,b:P,r:number)=>(a.x-b.x)**2+(a.y-b.y)**2<r*r
export class Circuit extends Build{
 cooldownReady=0;recoveryReady=0;propagation=4;skillGlowAt=0;attackGlow=0;shield=0;spent=0;pulse=0;timer=0;shots=0;fast=0;combo=0;quota=0;regen=0;guard=0
 fog:(P&{end:number})[]=[]
 constructor(p:Profile,h:number,public g:Game){super(p,h,g.campaignMode?5:cap.sortie.cap)}
 get c(){return this.profile.crew[this.hero]}
 get count(){return Math.min(cap.pet,Math.floor((this.v.pet||0)+(this.v.elemental||0)))}
 get hp(){return Math.min(cap.maxHP,Math.round(this.v.hp+15*(Math.min(5,this.g.upgrades[1]||0))))+Math.max(0,bonus(1,this.g.upgrades[1]||0)-75)}
 get fury(){return this.v.fury&&this.g.hp<this.g.max*.35?1:0}
 get surge(){return this.v.surge&&this.g.t%12<3?1:0}
 get attack(){return Math.min(cap.attack,(this.v.attack||0)+this.fury*15*(this.v.fury||0)+this.surge*14*(this.v.surge||0)+(this.shield&&this.hero===6?10:0))}
 get haste(){return Math.min(cap.haste,(this.v.haste||0)+this.fury*12+(this.fast>this.g.t?12:0))}
 protect(n:number){this.shield=Math.min(this.g.max*.45,this.shield+n)}
 heal(n:number){
 const g=this.g;n*=1+(this.v.heal||0)/100
 if(this.v.overflow&&g.hp+n>g.max)this.protect((g.hp+n-g.max)*.55)
 g.hp=Math.min(g.max,g.hp+n)
 }
 hurt(n:number){
 const g=this.g,v=this.v
 if(g.god||g.inv>0||Math.random()*100<Math.min(cap.evade,v.evade||0))return
 const dmg=Math.max(1,n-Math.min(cap.armor,Math.min(5,g.upgrades[5]||0)+(v.armor||0)+(v.drone||0)))*(1-Math.max(0,bonus(5,g.upgrades[5]||0)-5)/100)
 const absorb=Math.min(this.shield,dmg);this.shield-=absorb;g.hp-=dmg-absorb
 g.inv=.5+Math.min(.6,(v.phase||0)*.18);g.sound(95)
 if(v.thorns)this.blast(g,150,dmg*v.thorns*2,0xff7766,0,'melee')
 if(this.evo.has(7))this.blast(g,320,90,0xffe7ad,0,'melee')
 if(v.barrier&&(this.guard+=dmg)>=28){this.guard=0;this.protect(12)}
 if(g.hp<=0&&this.spent<Math.min(2,Math.floor(v.revive||0))){this.spent++;g.hp=g.max*(.41+.04*Math.max(1,g.powerRank(this.rank[26])));g.inv=3;g.msg('오뚝이 · 다시 일어났어요')}
 }
 flash(a:P,b:P,c:number){
 if(this.g.fx.length<220)this.g.fx.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,a:Math.atan2(b.y-a.y,b.x-a.x),life:.13,w:Math.hypot(b.x-a.x,b.y-a.y),c})
 }
 blast(p:P,r:number,d:number,c:number,spread=0,kind:AttackKind='area'){
 if(!canUse(this.hero,kind))return
 d*=damageFactor(this.hero,kind)
 if(this.quota++>=10)return
 let n=0
 for(const e of this.g.enemies)if(e.hp>0&&near(p,e,r)){
 e.hp-=multiplier(this.profile.run)*d
 if(spread===1)e.burn=this.g.t+2
 if(spread===2)e.venom=this.g.t+3
 if(n<5)this.flash(p,e,c)
 if(++n>=26)break
 }
 for(let k=0;k<4&&this.g.fx.length<220;k++)this.g.fx.push({x:p.x,y:p.y,w:r*1.25,a:k*.785,c,life:.12})
 }
 hit(e:Bot,d:number,kind:AttackKind='ranged'){
 if(!canUse(this.hero,kind))return
 const factor=damageFactor(this.hero,kind)
 if(e.hp<=0)return
 const g=this.g,v=this.v,t=g.t,z=this.evo,crit=Math.random()*100<Math.min(cap.crit,v.crit||0),element=1+Math.min(1,(v.element||0)/100)
 if(crit)d*=1.55+Math.min(1.5,(v.power||0)/100)
 if(e.burn>t)d*=1+(v.burnBonus||0)/100
 if(e.cold>t||e.burn>t||e.venom>t||e.cut>t||e.curse>t)d*=1+(v.status||0)/100
 if(e.cold>t&&v.shatter)d*=1.18
 if(e.curse>t)d*=1+Math.min(.35,.12*(v.curse||1))
 e.direct=true;e.hp-=multiplier(this.profile.run)*factor*d;e.flash=t+.06
 if(v.fire){e.burn=t+2+(v.ember||0);e.heat=Math.min(4,e.heat+1)}
 if(v.cold){e.cold=t+1.6;if(++e.frost>=3){e.stop=t+Math.min(1.2,.48+.17*v.cold);e.frost=0}}
 if(v.bleed)e.cut=t+2
 if(v.poison)e.venom=t+3
 if(v.curse)e.curse=t+3
 if(v.leech&&this.regen>0){const a=Math.min(this.regen,d*.008*v.leech);this.regen-=a;this.heal(a);if(z.has(4))this.protect(a)}
 const effectRank=g.powerRank(this.attackGlow)
 if(effectRank>=3&&t>=this.skillGlowAt){
 this.skillGlowAt=t+.28
 g.ring(e,effectRank,e.cold>t?0x7deeff:e.burn>t?0xff9050:0xda9bff)
 }
 if(++this.shots%5===0&&v.burst){e.hp-=multiplier(this.profile.run)*factor*d*Math.min(1.35,.55*v.burst);this.flash(g,e,0xffcc74)}
 if(v.extra&&this.shots%4===0){e.hp-=multiplier(this.profile.run)*factor*d*Math.min(1.2,.36*v.extra);this.flash(g,e,0x88ffaa)}
 if(crit){
 if(v.critBolt)this.blast(e,120,20*element,0x66baff)
 if(v.assassin&&++this.combo%2===0)this.blast(e,100,d*Math.min(1,.48*v.assassin),0xff59cb)
 if(z.has(3))this.blast(e,180,d*.3,0xff2244)
 if(z.has(9)&&e.cut>t)this.blast(e,105,42,0xb83866)
 }
 if(v.stack&&e.heat>=3){e.heat=0;this.blast(e,100,36*v.stack,0xff6320)}
 if(v.boom&&this.shots%5===0)this.blast(e,115,32*v.boom,0xffad52)
 if(v.splash&&this.shots%3===0)this.blast(e,94,15*v.splash,0xff8844)
 if(v.bolt&&this.shots%4===0)this.blast(e,148,20*element*v.bolt,0x85acff)
 if(z.has(1)&&e.cold>t&&this.shots%3===0)this.blast(e,145,28*element,0x5beaff)
 if(z.has(8)&&e.cold>t&&e.burn>t&&t>e.shock){e.shock=t+1;this.blast(e,105,35*element,0xffe482)}
 }
 death(e:Bot){
 const g=this.g,v=this.v,z=this.evo
 if(e.direct&&this.propagation>=1){
 if(e.burn>g.t||e.venom>g.t||e.curse>g.t)this.propagation--
 if(e.burn>g.t&&(v.spread||z.has(0)))this.blast(e,z.has(0)?165:95,24,0xff6745,z.has(0)?1:0)
 if(e.venom>g.t&&z.has(2)&&this.fog.length<6)this.fog.push({x:e.x,y:e.y,end:g.t+3})
 if(e.curse>g.t&&z.has(10))this.blast(e,120,16,0x73ee79,2)
 }
 if(v.rush&&g.kills%8===0)this.fast=g.t+1.2*v.rush
 if(v.reset&&g.kills%8===0&&g.t>=this.cooldownReady){this.cooldownReady=g.t+.4;g.cd.forEach((n,i)=>g.cd[i]=n-Math.min(.1,.04*v.reset))}
 if(v.harvest&&g.kills%20===0&&g.t>=this.recoveryReady){this.recoveryReady=g.t+.65;this.heal(v.harvest)}
 if(v.barrier&&Math.random()<.015)this.protect(1)
 }
 status(e:Bot,dt:number){
 const t=this.g.t,v=this.v
 let dot=0
 if(e.burn>t)dot+=5*(v.fire||1)*Math.max(1,e.heat);else e.heat=0
 if(e.venom>t)dot+=7*(v.poison||1)
 dot*=damageFactor(this.hero,'magic')
 if(e.cut>t)dot+=6*(v.bleed||1)
 if(dot)e.hp-=multiplier(this.profile.run)*dot*dt*(1+Math.min(1,(v.element||0)/100))
 return e.id>=8?1:e.stop>t?0:e.cold>t?(v.slow?.5:.7):v.slow?.93:1
 }
 point(i:number){const a=this.g.t*2+i*6.28/Math.max(1,this.count);return {x:this.g.x+65*Math.cos(a),y:this.g.y+65*Math.sin(a)}}
 update(dt:number,first?:Bot){
 const g=this.g,v=this.v,z=this.evo
 this.propagation=Math.min(4,this.propagation+dt*6)
 this.attackGlow=Math.max(this.rank[8],this.rank[9],this.rank[12],this.rank[15],...this.rank.slice(16,23))
 this.quota=0;this.regen=Math.min(2,this.regen+dt*2)
 if(v.regen||v.medic)this.heal(dt*((v.regen||0)*.65+(v.medic||0)*.55))
 if(!first)return
 if((this.timer-=dt)<=0){
 this.timer=.8/(1+Math.min(1,(v.petRate||0)/100))
 for(let j=0;j<this.count;j++){
 const e=j?g.enemies[Math.floor(Math.random()*g.enemies.length)]:first
 this.flash(this.point(j),e,0x64ffca);this.hit(e,17*(1+(v.petRate||0)/180)*(this.hero===7?1.25:1))
 if(v.elemental)e.burn=g.t+2
 if(v.petBolt||z.has(5))this.blast(e,140,21,0x42ceff)
 }
 if(v.track||v.chain){this.flash(g,first,0xe1b5ff);this.hit(first,16*((v.track||0)+(v.chain||0)),v.chain?'magic':'ranged');if(z.has(13)||v.chain)this.blast(first,z.has(13)?235:110,18,0xdab6ff)}
 if(v.orbit)this.blast(g,94,22*v.orbit,0x6dffe3,0,'melee')
 if(z.has(11))this.blast(g,220,33,0xaaffaf,0,'melee')
 for(const f of this.fog)if(f.end>g.t)this.blast(f,125,22,0x55ff86)
 this.fog=this.fog.filter(f=>f.end>g.t)
 }
 if(g.t<this.pulse)return
 this.pulse=g.t+6-this.c.star*.28
 const p=1+.12*(this.c.star-1)+this.c.awake*.25
 if(v.shield)this.protect(4*v.shield)
 const pulseRank=g.powerRank(Math.max(...this.rank.slice(23,40)));if(pulseRank>=3)g.ring(g,pulseRank,0x8cffce,.45)
 if(v.ascend)this.blast(g,245,38+5*v.ascend,0xafffff)
 if(z.has(12)){this.heal(4);this.protect(5);this.blast(g,150,10,0x7fffd0)}
 if(z.has(14)&&this.fury&&this.surge)this.blast(g,400,132,0xff4477)
 if(z.has(6))for(let i=-2;i<=2;i++)g.shots.push({x:g.x,y:g.y,a:Math.atan2(first.y-g.y,first.x-g.x)+i*.24,life:1,left:4,hits:new Set()})
 switch(this.hero){
 case 0:case 1:this.hit(first,17*p);this.flash(g,first,0x84ffe0);break
 case 2:this.blast(first,140,18*p,0xcaaaff);break
 case 3:case 4:this.blast(first,140,25*p,this.hero===3?0xff7033:0x77ccff,this.hero===3?1:0);if(this.hero===4)for(const e of g.enemies)if(near(first,e,140))e.cold=g.t+2;break
 case 5:this.hit(first,70*p);this.flash(g,first,0xff64cb);break
 case 6:this.protect(6*p);break
 case 7:this.blast(first,125,32*p,0x73ff99)
 }
 }
 paint(){
 const g=this.g
 for(let i=0;i<this.count;i++){const p=this.point(i);draw(12,p.x,p.y,18,24,0x73ffb2,g.t)}
 for(const f of this.fog)draw(16,f.x,f.y,250,250,0x66ff77,g.t,.6)
 for(let j=0;canUse(this.hero,'melee')&&j<Math.min(4,(this.v.orbit||0)+(this.evo.has(11)?2:0));j++){
 const a=g.t*5+j*Math.PI,r=j>=(this.v.orbit||0)?194:84
 draw(12,g.x+r*Math.cos(a),g.y+r*Math.sin(a),14,28,0xc7f673,a)
 }

 if(this.c.star>=5||this.c.awake)draw(16,g.x,g.y,86,86,this.c.awake?0xffb657:0xc984ff,-g.t,.65)
 }
}
