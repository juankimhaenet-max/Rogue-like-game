import type {Bot,Game} from '../game'
import type {Stats} from '../meta'
import relics from '../data/relics.json'
import rules from '../data/relicSkills.json'

const pieces=new Map(relics.map(r=>[r.stat,r]))
const pulsePriority:Record<string,number>={
 relicRecycle:1,relicPen:1,relicScan:2,relicEcho:2,relicPrism:3,relicPlayback:4,relicCore:5,relicRestore:6,relicEncore:7
}
export type RelicPulse={id:number,stat:string,at:number,priority:number}
type Point={x:number,y:number}

// One instance per encounter or sortie. Rebuilding the outfit during a boss
// fight keeps all timers, hit counts and the once-only recovery.
export class RelicPowers{
 private readonly last:Record<string,number>={}
 private penHits=0
 private echoHits=0
 private playbackUntil=0
 private playback=0
 restored=false
 executions=0
 latest?:RelicPulse
 constructor(private g:Game,private damage:(e:Bot,n:number)=>void){}
 private ready(stat:string,period:number){
  return this.g.t-(this.last[stat]??-Infinity)>=period
 }
 private pulse(stat:string,at:Point){
  const g=this.g,item=pieces.get(stat)!,priority=pulsePriority[stat]
  this.last[stat]=g.t
  if(this.latest&&g.t-this.latest.at<.76&&priority<=this.latest.priority)return
  this.latest={id:item.id,stat,at:g.t,priority}
  if(!g.campaignMode)g.ring(at,priority>=5?5:3,Number.parseInt(item.color.slice(1),16),.36)
 }
 // A blocked or evaded attack never consumes a scan or the emergency shield.
 mitigate(v:Stats,damage:number){
  const g=this.g,c=g.circuit
  if(v.relicScan&&this.ready('relicScan',rules.relicScan.cooldown)){
   damage*=1-v.relicScan/100
   this.pulse('relicScan',g)
  }
  const core=rules.relicCore
  if(v.relicCore&&g.hp>0&&damage>c.shield&&g.hp+c.shield-damage<=g.max*core.threshold/100&&
     this.ready('relicCore',core.cooldown)){
   const old=c.shield
   c.protect(g.max*v.relicCore/100)
   if(c.shield>old)this.pulse('relicCore',g)
  }
  return damage
 }
 restore(v:Stats){
  const g=this.g
  if(g.hp>0||!v.relicRestore||this.restored)return
  this.restored=true
  g.hp=g.max*v.relicRestore/100
  g.inv=Math.max(g.inv,rules.relicRestore.invincible)
  this.pulse('relicRestore',g)
 }
 recycle(v:Stats){
  const g=this.g
  if(!v.relicRecycle||g.hp<=0||g.hp>=g.max||!this.ready('relicRecycle',rules.relicRecycle.cooldown))return
  g.circuit.heal(g.max*v.relicRecycle/100)
  this.pulse('relicRecycle',g)
 }
 pen(v:Stats,e:Bot){
  if(!v.relicPen||++this.penHits<rules.relicPen.hits)return 0
  this.penHits=0
  this.pulse('relicPen',e)
  return v.relicPen
 }
 finish(e:Bot,threshold:number){
  if(e.id<8||e.hp<=0||e.hp>e.max*threshold/100)return
  e.hp=0
  this.executions++
  this.pulse('relicEncore',e)
  this.g.circuit.flash({x:e.x+22,y:e.y-106},e,0xca93ff)
 }
 // Only direct hits advance these counters. Additional hits use the original
 // pre-defence damage, not another skill roll, so they cannot trigger a loop.
 strike(v:Stats,e:Bot,power:number){
  const g=this.g
  if(v.relicPlayback&&this.ready('relicPlayback',rules.relicPlayback.cooldown)){
   this.playbackUntil=g.t+rules.relicPlayback.duration
   this.playback=v.relicPlayback
   this.pulse('relicPlayback',g)
  }
  if(v.relicEcho&&++this.echoHits>=rules.relicEcho.hits){
   this.echoHits=0
   if(e.hp>0){
    this.damage(e,power*v.relicEcho/100)
    this.pulse('relicEcho',e)
    g.circuit.flash(g,e,0x67ffce)
   }
  }
  const prism=rules.relicPrism
  if(!v.relicPrism||!this.ready('relicPrism',prism.cooldown))return
  let left=prism.targets
  const bonus=power*v.relicPrism/100
  if(e.hp>0){this.damage(e,bonus);left--}
  for(const other of g.enemies){
   if(other===e||other.hp<=0||(e.x-other.x)**2+(e.y-other.y)**2>prism.radius**2||!g.canHit(other))continue
   this.damage(other,bonus)
   g.circuit.flash(e,other,0xffb660)
   if(!--left)break
  }
  this.pulse('relicPrism',e)
  if(g.campaignMode){
   if(g.fx.length<220)g.fx.push({x:e.x,y:e.y,w:prism.radius,a:0,c:0xffb64b,life:.23,blast:true})
  }else{
   // In the top-down view the paint spreads radially from the impact point.
   for(let i=0;i<4&&g.fx.length<220;i++){
    g.fx.push({x:e.x,y:e.y,w:prism.radius*1.35,a:i*Math.PI/4,c:[0xffb64b,0xec71ef,0x62ddff,0x65efae][i],life:.16})
   }
  }
 }
 get attackPeriod(){return this.g.t<this.playbackUntil?1-this.playback/100:1}
}
