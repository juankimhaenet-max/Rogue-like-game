import {elements} from './kitGlyphs'
import {instrument} from './costumeArt'
import {paintGuard} from '../data/fieldBalance.json'
import type {Game} from '../game'
import type {Cast} from '../domain/signature'

type C=CanvasRenderingContext2D
type Stamp=(c:C)=>void
type Draw=(id:number,x:number,y:number,w:number,h?:number,color?:number,r?:number,a?:number)=>void
const tau=2*Math.PI
const ink='#120d38'
const paint=['#ff46ab','#17edff','#ffce39']
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined
const path=(c:C,d:string,fill:string,outline=0,color=ink)=>{
 const shape=new Path2D(d)
 if(outline){c.lineWidth=outline;c.strokeStyle=color;c.stroke(shape)}
 c.fillStyle=fill;c.fill(shape)
}
const rounded=(c:C,x:number,y:number,w:number,h:number,r:number,color:string,outline=0)=>{
 c.beginPath();c.roundRect(x,y,w,h,r)
 if(outline){c.lineWidth=outline;c.strokeStyle=ink;c.stroke()}
 c.fillStyle=color;c.fill()
}
function swoosh(c:C,brush:boolean){
 const core=brush?'#ff3f95':'#147bff'
 c.shadowColor=core;c.shadowBlur=9
 path(c,'M-29 -114C110 -101 153 20 78 92Q39 119 -8 115C89 79 116 -43 -29 -114Z',core+'cc')
 c.shadowBlur=0
 path(c,'M-18 -113C114 -82 136 45 43 106C105 48 114 -64 -18 -113Z',brush?'#37f2ff':'#49f9ff')
 path(c,'M11 -104Q167 -31 64 89Q143 -36 11 -104Z','#ffffff')
 path(c,'M38 -70Q95 -36 69 42Q110 -23 38 -70Z',brush?'#ffde49':'#b2f5ff')
}
// Tint a neutral blade instead of multiplying one hue with a blue sprite.
// A separate white edge stays luminous on every elemental route.
function poweredArc(c:C){
 c.shadowColor='#fff';c.shadowBlur=12
 path(c,'M-59 -103C13 -130 110 -76 113 5L119 -9C116 52 68 114 -33 116C76 80 75 -47 -59 -103Z','#ffffffc0')
 c.shadowBlur=0
 path(c,'M-33 -107C87 -105 163 59 11 110L49 79 39 85C94 47 94 -49 -33 -107Z','#fff')
 path(c,'M0 -72Q114 -9 20 74Q94 -6 0 -72Z','#ffffffeb')
}
function arcGlint(c:C){
 path(c,'M-44 -106Q89 -116 108 -8Q78 -108 -44 -106ZM108 19Q92 90 12 107Q83 95 108 19Z','#fff')
 path(c,'M89 -42L96 -11 116 -6 97 -4 91 26 88 -2 64 -9 85 -12Z','#ffffe3')
 path(c,'M-5 -99L12 -98 7 -91ZM40 87L58 68 56 82Z','#fff')
}
function magic(c:C){
 const r=115,g=c.createRadialGradient(0,0,10,0,0,r)
 g.addColorStop(0,'#ec7cfc09');g.addColorStop(.72,'#914fff42');g.addColorStop(1,'#f89cffb3')
 c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,tau);c.fill()
 c.shadowColor='#f353ff';c.shadowBlur=7
 for(const [radius,width] of [[r,4],[100,2],[65,3]]){
  c.strokeStyle=radius===100?'#ff5bdf':'#fcedff';c.lineWidth=width;c.beginPath();c.arc(0,0,radius,0,tau);c.stroke()
 }
 c.strokeStyle='#ffacf9';c.lineWidth=2;c.beginPath()
 for(let i=0;i<=5;i++){const a=i*tau*.4;c.lineTo(98*Math.cos(a),98*Math.sin(a))}
 c.stroke()
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  path(c,'M-5 -108L0 -118L5 -108L0 -98Z',i%3?'#ffe779':'#fff')
 }
}
const star='M0 -101L22 -24L91 0L21 19L0 100L-19 23L-95 0L-21 -22Z'
const note='M-35 29V-70L74 -90L74 38Q68 73 34 71Q-13 67 8 31Q19 16 50 17V-43L-12 -30V50Q-22 92 -61 86Q-105 77 -76 41Q-61 27 -35 29Z'
// Only the top-down sortie uses these pooled sprites.
export function signaturePainter(bake:(paint:Stamp)=>number,draw:Draw,actor?:(g:Game)=>void){
 const sprite=(paint:Stamp)=>bake(c=>{c.translate(128,128);c.lineCap=c.lineJoin='round';paint(c)})
 const swing=[false,true].map(brush=>sprite(c=>swoosh(c,brush)))
 // The first strike is intentionally ink-thin. Its actual arc stays visible
 // without drawing the full charged weapon over a starter character.
 const speedLine=sprite(c=>path(c,'M-125 0L58 -9 124 0 58 9Z','#fff'))
 const contact=sprite(c=>{
  path(c,'M-4 0L26 -98 21 -21 98 -44 35 3 86 67 12 25 -58 98 -25 16 -114 -2 -25 -14 -64 -64Z','#fff')
 })
 const pitch=sprite(c=>{
  c.strokeStyle='#fff';c.lineWidth=4
  for(let i=0;i<3;i++){
   c.beginPath();c.arc(0,0,112,.09,1.96);c.stroke();c.rotate(tau/3)
  }
 })
 const radiant=sprite(poweredArc),glint=sprite(arcGlint)
 const stageRing=sprite(c=>{
  c.strokeStyle='#fff';c.shadowColor='#fff';c.shadowBlur=6
  for(let i=0;i<16;i++){
   c.rotate(tau/16);c.beginPath();c.arc(0,0,105,.07,.36);c.lineWidth=6;c.stroke()
   path(c,i%2?'M-5 -92L0 -111 5 -92Z':'M-9 -83L0 -122 9 -83 0 -91Z','#fff')
  }
 })
 const props=new Map<number,number>()
 function prop(hero:number,rank:number){
  const key=rank*2+hero
  let id=props.get(key)
  if(id===undefined){
   id=sprite(c=>{c.scale(3.9,3.9);c.translate(-24,0);instrument(c,hero,rank)})
   props.set(key,id)
  }
  return id
 }
 const keys=[0,1].map(i=>sprite(c=>{
  rounded(c,-94,-84,188,179,30,'#187aff',23);rounded(c,-86,-79,172,133,22,i?'#ffe275':'#a6fbff')
  path(c,'M40 -55V-7H-13V-32L-59 1L-13 34V11H58V-55Z',ink)
 }))
 const droplets=paint.map(color=>sprite(c=>{
  path(c,'M-121 0Q-27 -40 47 -62C141 -77 139 73 49 62Q-14 52 -121 0',color,17)
  path(c,'M7 -26Q57 -62 77 -32Q61 -25 7 -26Z','#fff')
 }))
 const splats=paint.map(color=>sprite(c=>{
  path(c,'M-65 6Q-167 -78 -54 -46Q-21 -40 -36 -87Q-45 -125 -16 -113Q4 -111 12 -58Q19 -28 74 -77Q120 -103 85 -41Q48 2 96 7Q119 7 111 27Q110 42 66 38Q26 36 51 79Q63 107 42 105Q15 102 7 66Q-9 34 -53 89Q-88 115 -69 62Q-43 30 -86 42Q-114 46 -110 29Q-111 13 -65 6',color,6,'#312067')
  path(c,'M-48 -15Q-7 -49 16 -15Q-13 -27 -48 5Z','#ffffffb5')
 }))
 const rune=sprite(magic)
 // Keep the short-lived coat at Tint's feet so it's distinct from her shots.
 const coat=sprite(c=>{
  const glaze=c.createLinearGradient(-112,0,112,0)
  paint.forEach((tone,i)=>glaze.addColorStop(i/2,tone))
  c.beginPath();c.moveTo(-103,-38)
  c.bezierCurveTo(-123,14,-87,87,0,100)
  c.bezierCurveTo(87,87,123,14,103,-38)
  c.bezierCurveTo(97,9,85,50,0,72)
  c.bezierCurveTo(-85,50,-97,9,-103,-38)
  c.lineWidth=8;c.strokeStyle=ink;c.stroke();c.fillStyle=glaze;c.fill()
  path(c,'M-96 13 Q-78 59 -22 72 Q-87 65 -96 13','#fff')
  path(c,'M85 1 L92 15 L108 21 L92 27 L85 44 L79 27 L63 21 L79 15Z','#fff')
 })
 const strings=sprite(c=>{
  // Curved staff lines travel from the guitar to the selected cluster.
  c.shadowBlur=6;c.shadowColor='#ff55ef'
  for(let i=-1;i<=1;i++){
   c.beginPath();c.moveTo(-124,i*3)
   c.bezierCurveTo(-49,-95+i*25,48,41+i*20,124,i*4)
   c.lineWidth=i?4:7;c.strokeStyle=i?'#ff9dee':'#fff8ed';c.stroke()
  }
 })
 const notes=['#ff81ed','#98fdff','#ffe86d'].map(fill=>sprite(c=>path(c,note,fill,19)))
 const sparkle=sprite(c=>path(c,star,'#fff9ae',12,'#fc73be'))
 const shadow=sprite(c=>{c.fillStyle='#110c37b0';c.beginPath();c.arc(0,0,120,0,tau);c.fill()})
 // Short, directional marks replace the old opaque fan. Keep the contact
 // readable in a crowd without covering the weapon on the actor sprite.
 function keyboard(e:Cast,u:number,level:number,fade:number,low:boolean){
  const {x,y,angle:a,r,full}=e
  const count=level===1?1:level===2?2:3
  const entry=Math.min(1,u*2.9)
  const reach=Math.min(123,r*.81)
  if(full){
   const n=level===3?7:level===2?4:2
   for(let i=0;i<n;i++){
    const b=a+i*tau/n+(low?0:entry*.38)
    const d=reach*(.62+.36*entry),len=level===3?42:28
    draw(speedLine,x+d*Math.cos(b),y+d*Math.sin(b),len,22,level===3?0xffd258:0x7ceaff,b+.7,fade*.68)
   }
  }
  if(level===1){
   const d=reach*(.76+entry*.16)
   draw(speedLine,x+Math.cos(a)*d,y+Math.sin(a)*d,54,19,0xb2f8ff,a-.85,fade)
   draw(contact,x+Math.cos(a)*d,y+Math.sin(a)*d,22,24,0xfcffff,a,fade)
   return
  }
  for(let i=0;i<count;i++){
   const k=i-(count-1)*.5,theta=a+k*(level===2?.54:.69)
   const rise=low?1:Math.min(1,Math.max(0,(u-i*.051)*4.8))
   const d=reach*(.46+.54*rise),dx=Math.cos(theta),dy=Math.sin(theta)
   const px=x+dx*d,py=y+dy*d
   const alpha=fade*rise
   const size=level===2?27:36
   const color=level===2?0x62ddff:i===1?0xffde64:0x64f5ff
   draw(speedLine,px-dx*27,py-dy*27,58,level===2?21:37,color,theta,alpha)
   if(level===3&&!low){
    draw(speedLine,px-dx*21-dy*8,py-dy*21+dx*8,51,15,0xf3fffc,theta,alpha*.87)
    draw(contact,px+dx*11,py+dy*11,37,31,color,theta+u,alpha*.72)
   }
   draw(keys[Number(level===3&&i===1)],px,py,size,size,0xffffff,k*.29+u*.32,alpha)
  }
 }
 function effect(e:Cast,t:number,opacity:number,outfit:number,level=3,evolved=false,tint=0xffffff,manual=false){
  const u=Math.min(1,(t-e.born)/e.life),reducedMotion=reduced?.matches||document.documentElement.dataset.rushMotion==='quiet'
  const fade=opacity*Math.min(1,(1-u)*2)*(reducedMotion?.58:1)*(evolved?1:level===1?.72:level===2?.84:.96)
  const {angle:a,x,y,rank,full}=e
  const progress=reducedMotion?.64:1-(1-u)**3
  const r=e.r*(.65+.35*progress)
  if(manual&&e.kind==='smash'){keyboard(e,u,level,fade,reducedMotion);return}
  if(manual&&e.kind==='stroke'){
   // Pigment is the projectile. The brush leaves only a few flecks at the tip.
   for(let i=0;i<level;i++){
    const b=a+(i-(level-1)*.5)*.56,d=54+21*progress-6*(i%2)
    const size=level===1?12:level===2?15:17
    draw(droplets[i],x+Math.cos(b)*d,y+Math.sin(b)*d,size,size,0xffffff,b,fade*.77)
   }
   return
  }
  if(manual&&e.kind==='paint'){
   const d=r*(level===1?.57:level===2?.78:1.03)
   draw(splats[rank],x,y,d,d,0xffffff,a,fade*.81)
   if(level===3&&!reducedMotion)draw(contact,x,y,d*.69,d*.69,0xfff8d9,a+.72,fade*.75)
   return
  }
  if(level===1&&!evolved){
   draw(pitch,x,y,r*2.21,r*2.21,0xff98e6,progress*.3,fade*.8)
   draw(notes[0],x,y-19*progress,34,34,0xffffff,.24,fade)
   return
  }
  if(e.kind==='smash'||e.kind==='stroke'){
   const i=Number(e.kind==='stroke'),rot=a+(progress-.66)*1.4
   if(evolved){
    for(let j=0;j<(!i&&full?2:1);j++){
     const angle=rot+j*Math.PI
     draw(swing[i],x,y,r*1.7,r*1.7,0xffffff,angle-.36,fade*.47)
     draw(radiant,x,y,r*2.42,r*2.42,tint,angle,fade)
     draw(glint,x,y,r*2.42,r*2.42,0xffffff,angle,fade)
    }
   }else{
    draw(swing[i],x,y,r*2.19,r*2.19,0xffffff,rot,fade)
    if(!i&&full)draw(swing[i],x,y,r*2.19,r*2.19,0xffffff,rot+Math.PI,fade)
   }
   const theta=a+(progress-.54)*2
   if(!actor)draw(prop(i,outfit),x+Math.cos(theta)*r*.54,y+Math.sin(theta)*r*.54,r*.94,r*.94,0xffffff,theta,fade)
   if(!reducedMotion)for(let j=0;j<(evolved?10:level===3?6:level===2?3:1);j++){
    const theta=a+(j*.52-1),d=r*(.72+.45*u),s=(level===2?17:i?27:24)*(1-u*.48)
    draw(i?droplets[j%3]:keys[j%2],x+Math.cos(theta)*d,y+Math.sin(theta)*d,s,s,0xffffff,theta+u*2,fade)
   }
  }else if(e.kind==='paint'){
   if(evolved)draw(splats[(rank+1)%3],x,y,2.3*r,2.3*r,tint,a+1.52,fade*.86)
   const d=level===2?1.35:1.78
   draw(splats[rank],x,y,d*r,d*r,0xffffff,a,fade*.63)
   if(level>=3&&!reducedMotion)draw(glint,x,y,d*r,d*r,0xffffff,a+u,fade)
  }else{
   if(e.origin&&level>=3&&!reducedMotion&&u<.62){
    const dx=x-e.origin.x,dy=y-e.origin.y,distance=Math.hypot(dx,dy)
    if(distance>68){
     const alpha=opacity*Math.min(1,3*(.62-u))
     draw(strings,x-dx*.5,y-dy*.5,distance,Math.min(195,distance*.7),0xffffff,a,.9*alpha)
     const q=Math.min(1,u*1.8)
     draw(notes[rank%3],e.origin.x+q*dx,e.origin.y+q*dy-13,38,38,0xffffff,.34,alpha)
    }
   }
   if(level>=3||evolved){
    draw(stageRing,x,y,r*2.63,r*2.63,evolved?tint:0xff72ce,-progress,fade)
    draw(rune,x,y,r*2.19,r*2.19,0xffffff,progress*.6,fade*(full?1:.86))
    draw(sparkle,x,y,r*.86,r*1.22,0xffffff,u*.38,fade*.9)
   }else{
    draw(pitch,x,y,r*2.24,r*2.24,0xff7ddd,progress,fade)
    draw(pitch,x,y,r*1.98,r*1.98,0x99edff,-progress,fade*.8)
   }
   const n=reducedMotion?3:evolved?10:level===3?7:3
   for(let j=0;j<n;j++){
    const theta=j*tau/n+progress*1.3,s=30
    draw(j%3?notes[j%3]:sparkle,x+r*.82*Math.cos(theta),y+r*.82*Math.sin(theta)-progress*32,s,s,0xffffff,Math.sin(theta)*.4,fade)
   }
  }
 }
 return {
  paint(g:Game,opacity=1){
   const evo=g.evolutions.has(g.hero),rank=g.manual?g.levels[g.hero]:3
   const tint=evo?parseInt(elements[g.links.color(g,g.hero)].slice(1),16):0xffffff
   for(const e of g.signature.casts)effect(e,g.t,opacity,g.circuit.outfitRank,rank,evo,tint,g.manual)
   for(const p of g.shots){
    if(p.ink===undefined){
     // Macro and shortcut volleys fire Enter keys, including when the
     // shared shortcut card is drafted by a different crew member.
     const angle=Math.sin(g.t*8+p.a)*.35
     if(!reduced?.matches&&document.documentElement.dataset.rushMotion!=='quiet'){
      draw(keys[0],p.x-Math.cos(p.a)*19,p.y-Math.sin(p.a)*19,28,28,0x63eeff,angle-.24,opacity*.54)
     }
     draw(keys[1],p.x,p.y,39,39,0xffffff,angle,opacity)
     continue
    }
    const size=rank===1?23:rank===2?30:evo?35:34
    if(rank>1&&!reduced?.matches&&document.documentElement.dataset.rushMotion!=='quiet'){
     const col=[0xff5bac,0x41e7ff,0xffd13b][p.ink],len=rank===3?51:24
     draw(speedLine,p.x-Math.cos(p.a)*len*.56,p.y-Math.sin(p.a)*len*.56,len,rank===3?34:19,col,p.a,opacity*.72)
    }
    draw(droplets[p.ink],p.x,p.y,size,size,0xffffff,p.a,opacity)
   }
  },
  hero(g:Game){
   const guard=g.signature.coating(g)
   if(guard)draw(coat,g.x,g.y+21,104,47,0xffffff,0,.35+.46*guard/paintGuard.reduction)
   if(actor){actor(g);return}
   const recoil=reduced?.matches?0:Math.max(0,1-(g.t-g.signature.last)*5.5)
   const step=reduced?.matches?0:Math.sin(g.t*(g.moving?16:6))*(g.moving?1:.28)
   const facing=g.facing
   draw(shadow,g.x,g.y+33,79,22)
   draw(g.hero?13+g.hero:11,g.x+facing*6*recoil,g.y-5-Math.abs(step)*4,92*facing,92+step*3,g.inv>0?0xff929c:0xffffff,facing*(recoil*.17+step*.05))
  }
 }
}
