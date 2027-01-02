import type {Game,Bot} from '../game'
import {evolution as form} from './arsenal'
import {fuseContact} from './fusions'
import {weaponKinds} from './traits'
import {bossPaintBonus,signature} from '../data/fieldBalance.json'
import {bearing,dist,fraction,head,turn,type Pulse,type Point} from './spells'

function contact(p:Pulse,e:Bot,from:number,to:number,old:Point,tip:Point){
 const x=e.x-p.x,y=e.y-p.y,r=p.r,edge=e.id>=9?29:e.id===8?18:10
 if(p.motion==='impact'||p.motion==='pull')return x*x+y*y<=(r+edge)**2
 const w=p.width+edge
 if(p.motion==='wave')return x*x+y*y<=(to*r+w)**2&&x*x+y*y>=Math.max(0,from*r-w)**2
 if(p.motion==='sweep'){
  const d=x*x+y*y
  if(d>(r+edge)**2)return false
  if(d<=w*w)return true
  const a=(bearing(p,e)-p.a-p.spin*from)*Math.sign(p.spin)
  const phi=(a+turn*3)%turn
  const pad=w/Math.sqrt(d)
  return phi<=(to-from)*Math.abs(p.spin)+pad||phi>=turn-pad
 }
 // Sweep the segment covered since the last simulation step, including its tips.
 const dx=tip.x-old.x,dy=tip.y-old.y,ex=e.x-old.x,ey=e.y-old.y
 const k=Math.min(1,Math.max(0,(dx*ex+dy*ey)/(dx*dx+dy*dy||1)))
 return (ex-dx*k)**2+(ey-dy*k)**2<=w*w
}

function weaponHit(g:Game,e:Bot,p:Pulse,repeat:number){
 const id=p.weapon,v=g.circuit.v,forms=g.circuit.evo
 const kind=id===12?'ranged':id===13?'magic':weaponKinds[id]
 // One primary hit rolls equipment/critical/card effects. Further contacts
 // supply the identity of the combo without multiplying proc chains.
 let damage=p.damage
 if(id===0&&e.id>=8)damage*=e.id===10?signature.heavySmash:1.22
 if(id===1){
  const fresh=e.paintUntil>g.t
  if(e.id>=9)damage*=1+bossPaintBonus[g.circuit.profile.run.difficulty]/100
  if(fresh&&e.id===10)damage*=1+(g.finalRules?.recoat??0)/100
  if(fresh&&v.coat){
   damage*=1+v.coat/100
   if(!repeat&&forms.has(form.hotInk))g.links.fuse(g,form.hotInk,e,21)
  }
  e.paintUntil=g.t+2
  if(dist(g,e)<143**2)g.signature.paintGuard(g,e)
 }
 if(id===2){
  if(e.id===10)damage*=signature.duelChord
  if(v.bass&&e.id<8){
   e.bass=g.t+1.4
   if(forms.has(form.freeze))e.stop=Math.max(e.stop,g.t+.42)
  }
 }
 if(repeat)g.circuit.resonate(e,damage*(repeat===1?.24:repeat===2?.13:.08))
 else g.circuit.resonate(e,damage,kind)
}

export function playPart(g:Game,p:Pulse){
 const to=fraction(p,g.t),from=Math.max(0,p.step)
 if(p.step>=to||p.seen.size>=36)return
 if(p.anchor&&p.anchor.hp>0&&g.canHit(p.anchor)&&to<.78){
  p.x=p.anchor.x;p.y=p.anchor.y
 }
 const old=p.motion==='ray'?p:head(p,from),tip=head(p,to)
 const {cast}=p,passive=cast.element
 let first=false
 for(const e of g.enemies){
  if(e.hp<=0||!g.canHit(e)||p.seen.has(e)||!contact(p,e,from,to,old,tip))continue
  p.seen.add(e)
  const repeat=cast.hits.get(e)??0
  if(repeat>=4)continue
  cast.hits.set(e,repeat+1)
  first=true
  if(cast.combo>=0){
   fuseContact(g,e,cast.combo,!repeat)
   if(p.motion==='pull'&&e.id<8){
    e.x+=(p.x-e.x)*.56;e.y+=(p.y-e.y)*.56
   }
   g.circuit.resonate(e,p.damage*(repeat?.24:1))
   continue
  }
  if(passive===0)e.burn=Math.max(e.burn,g.t+1.4)
  if(passive===1){
   e.cold=Math.max(e.cold,g.t+1.35)
   if(e.id<8)e.stop=Math.max(e.stop,g.t+.55)
  }
  if(e.id<8&&(p.shape==='guard'||passive===3||p.motion==='pull')){
   const k=p.shape==='guard'?-.36:p.motion==='pull'?.56:.34
   e.x+=(p.x-e.x)*k;e.y+=(p.y-e.y)*k
  }
  weaponHit(g,e,p,repeat)
  if(p.seen.size>=36)break
 }
 if(p.step<0&&passive===3&&cast.combo<0)for(const gem of g.drops)if(dist(gem,p)<(p.r+60)**2){
  gem.x+=(g.x-gem.x)*.57;gem.y+=(g.y-gem.y)*.57
 }
 if(first&&passive===5&&cast.combo<0&&cast.restored<.92){
  const recovery=Math.min(.92-cast.restored,.28+.09*p.seen.size)
  g.circuit.heal(recovery)
  if(p.weapon===4&&!cast.restored)g.circuit.protect(2,true)
  cast.restored+=recovery
 }
 p.step=to
}
