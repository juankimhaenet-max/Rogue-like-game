import type {BreakTask} from '../domain/bossDuel'
import {traceRules,type TraceMark} from '../domain/serverTrace'
import {bounded,progress,rayAngle,tip,waveRadius,warningAge,type Cast,type Position,type Strike} from '../domain/bossSkills'
import {palette,skillIcon} from './skillArt'
import {stamp} from './arena'
import {readability} from './readability'

type Draw=(id:number,x:number,y:number,w:number,h?:number,color?:number,angle?:number,alpha?:number)=>void
type Add=(size:number,paint:(c:CanvasRenderingContext2D)=>void)=>number
const pi=Math.PI,tau=pi*2,white=0xfffbea,ink=0x150e25,caution=0xff5267
const delta=(p:Position,a:number,d:number)=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d})

// Every asset is baked once. Neither charges nor impacts sample gameplay RNG.
export function bossPainter(add:Add,draw:Draw){
 const cache=new Map<string,number>()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function image(key:string,build:(c:CanvasRenderingContext2D)=>void,size=160){
  if(!cache.has(key))cache.set(key,add(size,c=>{
   c.fillStyle=c.strokeStyle='#fff';c.lineJoin=c.lineCap='round';build(c)
  }))
  return cache.get(key)!
 }
 const icon=(i:number)=>image('weapon'+i,c=>stamp(c,skillIcon(i)))
 const glow=()=>image('glow',c=>{
  const g=c.createRadialGradient(80,80,1,80,80,80)
  g.addColorStop(0,'#fff');g.addColorStop(.55,'#ffffff72');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.fillRect(0,0,160,160)
 })
 const rune=()=>image('rune',c=>{
  c.translate(80,80);c.lineWidth=3
  for(const radius of [52,73]){c.beginPath();c.arc(0,0,radius,0,tau);c.stroke()}
  for(let i=0;i<12;i++){
   c.rotate(tau/12)
   c.beginPath();c.moveTo(0,-74);c.lineTo(-6,-62);c.lineTo(0,-54);c.lineTo(6,-62);c.closePath()
   if(i%3===0)c.fill();else c.stroke()
   if(i%2===0){c.beginPath();c.moveTo(0,-51);c.lineTo(44,-25);c.stroke()}
  }
 })
 const arrow=()=>image('arrow',c=>c.fill(new Path2D('M18 8 142 80 18 152 54 80Z')))
 const diamond=()=>image('star',c=>c.fill(new Path2D('M80 0Q92 68 160 80Q92 92 80 160Q68 92 0 80Q68 68 80 0Z')))
 const zap=()=>image('zap',c=>c.fill(new Path2D('M0 66 48 26 72 104 113 53 160 70 160 100 118 87 62 151 38 68 0 98Z')))
 const plume=()=>image('plume',c=>c.fill(new Path2D('M85 153C36 155 14 114 27 62L52 92Q38 45 90 4C68 52 115 54 111 93L137 62C154 120 121 150 85 153Z')))
 const wave=()=>image('wave',c=>c.fill(new Path2D('M10 7Q127 80 10 153Q156 112 153 80Q154 48 10 7Z')))
 function fill(p:Position,size:number,color:number,alpha=1,id=glow(),angle=0){
  if(alpha>0&&size>0)draw(id,p.x,p.y,size,size,color,angle,alpha)
 }
 function segment(p:Position,a:number,len:number,w:number,color:number,alpha:number,id=-1){
  if(len<=0||alpha<=0)return
  const m=delta(p,a,len/2)
  draw(id,m.x,m.y,len,w,color,a,alpha)
 }
 function spark(p:Position,r:number,u:number,color:number,count=9){
  for(let i=0;i<count;i++){
   const a=i*tau/count+u*.23,pt=delta(p,a,r*(.48+.73*u)*(1-(i%3)*.12))
   const size=(1-u)*(i%2?23:32)+2
   draw(diamond(),pt.x,pt.y,size,size*1.37,i%2?white:color,a,1-u*.68)
  }
 }
 function beam(p:Position,a:number,len:number,width:number,tint:number,shine:number,alpha:number){
  segment(p,a,len,width*1.23,ink,alpha*.66)
  segment(p,a,len,width,tint,alpha*.78)
  segment(p,a,len,width*.47,shine,alpha)
  segment(p,a,len,width*.22,white,alpha)
 }
 function bolt(p:Position,a:number,len:number,w:number,tint:number,alpha:number){
  const n=Math.max(1,Math.round(len/74)),part=len/n
  for(let i=0;i<n;i++){
   const pt=delta(p,a,i*part)
   segment(pt,a,part+2,w*2.7,tint,alpha*.5,zap())
   segment(pt,a,part+2,w*1.66,tint,alpha,zap())
   segment(pt,a,part+2,w,white,alpha,zap())
  }
 }
 // A cast can reuse the same ring, wedge or annulus on every frame. All radii
 // are normalized so the texture cache remains bounded across stage changes.
 function mask(inner:number,arc:number,edge=false,hatch=false){
  const key='mask'+[inner,arc,edge,hatch].join('/')
  return image(key,c=>{
   c.translate(128,128);c.lineWidth=5
   c.beginPath();c.arc(0,0,125,-arc,arc)
   if(inner>0){
    if(arc===pi)c.moveTo(-125*inner,0)
    c.arc(0,0,125*inner,arc,-arc,true)
   }
   else if(arc<pi)c.lineTo(0,0)
   if(arc<pi)c.closePath()
   if(hatch){
    c.clip();c.lineWidth=7;c.beginPath()
    for(let x=-342;x<150;x+=23){c.moveTo(x,130);c.lineTo(x+260,-130)}
    c.stroke()
   }else if(edge)c.stroke();else c.fill()
  },256)
 }
 function field(p:Position,r:number,inner:number,arc:number,a:number,color:number,alpha:number,border:number){
  const d=2.048*r
  fill(p,d,color,alpha,mask(inner,arc),a)
  if(readability.marks&&color===caution)fill(p,d,white,.48,mask(inner,arc,false,true),a)
  fill(p,d,border,.98,mask(inner,arc,true),a)
 }
 function trail(p:Position,a:number,len:number,r:number,wind:number,tint:number,fake=false,escape=false){
  if(fake){
   for(let d=0;d<len;d+=47)segment(delta(p,a,d),a,25,7,0xdebfff,.65)
   return
  }
  segment(p,a,len,2*r,0x301022,.52)
  segment(p,a,len,2*r,caution,.18+.24*wind)
  if(readability.marks){
   const hatch=image('danger-bars',c=>{
    c.lineWidth=6;c.beginPath()
    for(let x=-150;x<160;x+=24){c.moveTo(x,160);c.lineTo(x+136,0)}
    c.stroke()
   })
   // Match the lane's actual bounds. Never mark a decoy or a safe center.
   const pieces=Math.max(1,Math.round(len/Math.max(100,3*r)))
   for(let i=0;i<pieces;i++)segment(delta(p,a,len*i/pieces),a,len/pieces,2*r,white,.54,hatch)
  }
  for(const sign of [-1,1]){
   const edge=delta(p,a+pi/2,sign*r)
   segment(edge,a,len,5,ink,.94);segment(edge,a,len,3,wind>.76?white:caution,1)
  }
  segment(p,a,len*wind,4,tint,.87)
  if(escape){
   // The safe path is across the lane. Draw exits beyond both collision edges.
   for(const side of [-1,1])for(const d of [-150,0,150]){
    const out=a+side*pi/2,at=delta(delta(p,a,len/2+d),out,r+25)
    fill(at,42,ink,.98,arrow(),out)
    fill(at,31,0x63ffdb,1,arrow(),out)
   }
  }else for(let k=36;k<len;k+=72)fill(delta(p,a,k),Math.min(22,r),white,.64,arrow(),a)
 }
 function warn(cast:Cast,s:Strike,age:number){
  const {chapter,skill}=cast,{tint,shine}=palette[chapter]
  const t=bounded(1-(s.start-age)/cast.wind),{shape,angle:a,length:len,r}=s
  const edge=t>.79?white:0xff8173
  if(shape==='lane'||shape==='rush'){
   trail(s,a,len,r,t,tint,s.fake,skill.id==='feedback')
   if(shape==='rush')fill(delta(s,a,len),r*2.1,caution,.8,rune(),age*2)
  }else if(shape==='dart'){
   const d=skill.id==='spirits'?len*.6:Math.min(177,len)
   segment(s,a,d,5,ink,.86);segment(s,a,d,3,tint,1)
   fill(delta(s,a,d),19,white,.8,arrow(),a)
   if(skill.id==='spirits'){
    fill(s,78,tint,.6);fill(s,51,0xffffff,.9,icon(chapter))
   }
  }else if(shape==='wave'){
   const rot=a+pi
   field(s,160,.71,pi-s.arc,rot,tint,.36,edge)
   fill(delta(s,a,138),39,0x62ffd3,1,arrow(),a)
  }else if(shape==='fan'||shape==='sweep'){
   const sweep=shape==='sweep',radius=sweep?len:r
   field(s,radius,0,sweep?Math.abs(s.turn)/2:s.arc,a+s.turn/2,caution,.18+t*.18,edge)
   if(sweep){
    beam(s,a,len,11,tint,shine,.86)
    for(let i=0;i<4;i++){
     const dir=a+s.turn*(i+.5)/4
     fill(delta(s,dir,174),24,white,.93,arrow(),dir+Math.sign(s.turn)*pi/2)
    }
   }else fill(delta(s,a,r*.66),76+12*t,0xffffff,.92,icon(chapter),-.52*(1-t))
  }else{
   field(s,r,s.inner/r,pi,0,caution,.18+.22*t,edge)
   if(s.inner){
    fill(s,2.13*s.inner,0x84ffde,.9,rune(),-age*.65)
    for(let k=0;k<4;k++)fill(delta(s,k*pi/2,s.inner+28),24,0x84ffde,.9,arrow(),k*pi/2+pi)
   }else{
    fill(s,r*2.04,tint,.88,rune(),age*1.12)
    fill(s,r*(.53+.24*t),0xffffff,.95,icon(chapter))
   }
  }
 }
 function active(cast:Cast,s:Strike,age:number){
  const {chapter,skill}=cast,{tint,shine,dark}=palette[chapter]
  const {shape,angle:a,length:len,r}=s,u=progress(s,age),alpha=bounded(1.4-u)
  if(s.fake)return
  if(shape==='dart'||shape==='rush'){
   const pt=tip(s,age),dash=shape==='rush'
   const tail=Math.min(len*u,dash?220:75),from=delta(pt,a,-tail)
   if(chapter===7)bolt(from,a,tail,28,tint,.98)
   else{
    beam(from,a,tail,r*1.48,tint,shine,.54)
    fill(pt,r*4.6,tint,.72)
   }
   if(dash){
    for(const sign of [-1,1])segment(delta(from,a+pi/2,32*sign),a,tail,4,white,.91)
    fill(delta(pt,a,47),92,shine,.94,wave(),a)
   }else{
    fill(pt,r*2.38,0xffffff,1,icon(chapter),chapter===1?a+pi/4:0)
   }
  }else if(shape==='wave'){
   const rad=waveRadius(s,age),n=64
   for(let k=0;k<n;k++){
    const dir=a+s.arc+(tau-2*s.arc)*(k+.5)/n,pt=delta(s,dir,rad)
    draw(-1,pt.x,pt.y,rad*(tau-2*s.arc)/n+2,r*2,tint,dir+pi/2,.51)
    if(k%4===0)fill(pt,Math.min(77,rad*.35),shine,.9,wave(),dir)
   }
   fill(delta(s,a,rad),34,0x58ffcc,1,arrow(),a)
  }else if(shape==='fan'){
   const dir=a-s.arc+2*s.arc*u
   field(s,r,0,s.arc,a,tint,.36,shine)
   for(let j=0;j<=6;j++)fill(delta(s,a-s.arc+s.arc*j/3,r*.85),r*.35,tint,.93,plume(),a-s.arc+s.arc*j/3+pi/2)
   beam(s,dir,r,35,tint,shine,1)
   fill(delta(s,dir,r*.78),115,0xffffff,1,icon(0),dir+pi/4)
   spark(s,r,u,shine,13)
  }else if(shape==='lane'||shape==='sweep'){
   const dir=rayAngle(s,age)
   beam(s,dir,len,2*r,tint,shine,alpha)
   if(chapter===4)bolt(s,dir,len,r*.92,shine,alpha)
   if(chapter===3){
    const pt=delta(s,dir,len*u)
    draw(wave(),pt.x,pt.y,r*2.2,135,white,dir,1)
   }
   if(skill.id==='edict'){
    for(const sign of [-1,1]){
     const pt=delta(s,dir,len*.5+sign*(74+195*u))
     fill(pt,86,0xffd352,.62*alpha)
     fill(pt,55,0xffffff,alpha,icon(chapter))
    }
   }
   for(let i=0;i<8;i++){
    const m=delta(delta(s,dir,len*(i+.5)/8),dir+pi/2,(i%2?1:-1)*r*(1+u*.58))
    if(chapter>=8)draw(-1,m.x,m.y,26+i%3*10,8,i%2?tint:shine,0,alpha)
    else fill(m,20,white,alpha,diamond(),dir)
   }
  }else{
   field(s,r,s.inner/r,pi,0,tint,.42*alpha,shine)
   if(s.inner){
    for(let j=0;j<16;j++){
     const dir=j*pi/8,pt=delta(s,dir,(r+s.inner)*.5)
     if(chapter===6){
      draw(icon(1),pt.x,pt.y-21,64,104,shine,-.71+.19*Math.cos(dir),alpha)
      fill(pt,40,white,alpha,diamond(),dir)
     }else fill(pt,110,tint,alpha,plume(),dir+pi/2)
    }
   }else{
    fill(s,r*3.8,tint,.95*alpha)
    if(chapter===7)bolt(delta(s,-pi/2,305),pi/2,305,49,tint,alpha)
    if(chapter===5){
     const height=r*(2.8-.98*u)
     draw(plume(),s.x,s.y-height*.36,1.98*r,height,dark,0,alpha)
     draw(plume(),s.x,s.y-height*.32,1.74*r,height*.87,tint,0,alpha)
     fill(s,r*1.4,shine,alpha,plume())
     for(const k of [-1,1]){
      const q={x:s.x+k*r*(.52+.21*u),y:s.y-r*(.56+u)}
      fill(q,r*(.82-.46*u),0xffffff,alpha,icon(chapter),k*.24)
     }
    }else if(chapter===0){
     const q={x:s.x,y:s.y-r*.46}
     fill(q,r*2.1,dark,alpha,plume())
     fill(q,r*1.8,tint,alpha,plume())
     fill(s,r*1.25,shine,alpha,plume())
    }else if(chapter===2){
     fill(s,r*1.68,white,alpha,rune(),u*1.7)
     fill(s,r*1.18,0xffffff,alpha,icon(2))
    }else if(chapter===9){
     beam(delta(s,-pi/2,445),pi/2,445,80,tint,shine,alpha*.84)
     fill(s,r,0xffffff,alpha,icon(9))
    }
    spark(s,r,u,shine)
   }
  }
 }
 function ground(c:Cast,t:number){
  const age=t-c.started,{tint,shine}=palette[c.chapter]
  if(age<c.wind){
   const u=bounded(age/c.wind)
   fill(c.origin,202,tint,.46)
   fill(c.origin,169+22*u,tint,.98,rune(),t*1.42)
   fill(c.origin,194-u*33,shine,.7,rune(),-t*1.28)
  }
  for(const s of c.strikes){
   if(s.tracking||age<warningAge(s,c))continue
   if(age<s.start)warn(c,s,age)
   else if(age<s.start+s.duration&&s.shape!=='dart')active(c,s,age)
  }
  if(c.skill.id==='echo'){
   // Each fan of projectiles has a separate projection, even during the second salvo.
   for(const i of [0,Math.floor(c.strikes.length/2)]){
    const s=c.strikes[i],fade=bounded((s.start+.76-age)/.57)
    if(!fade)continue
    const size=88,flip=s.x>=c.target.x?1:-1
    fill(s,size*1.6,tint,.58*fade)
    fill(s,size*1.23,shine,.63*fade,rune(),-age*1.45)
    draw(-5,s.x,s.y,size*flip,size,0xdbadff,0,.8*fade)
    draw(-6,s.x,s.y,size*flip,size,0xdbadff,0,.8*fade)
    for(let k=0;k<4;k++)draw(-1,s.x+(k%2?1:-1)*32,s.y+((age*54+k*21)%82)-41,34,3,shine,0,.85*fade)
   }
  }
 }
 // The hand stays at the wrist as the weapon rotates independently of the torso.
 function actor(boss:Position,n:number,shade:number,t:number,playerX:number,cast?:Cast){
  const flip=(cast?cast.origin.x>=cast.target.x:boss.x>=playerX)?1:-1
  const age=cast?t-cast.started:0,release=cast?age-cast.wind:-1
  const lift=cast?bounded(age/cast.wind)*bounded(1-release/.1):0
  const rush=cast?.strikes.some(s=>s.shape==='rush'&&age>=s.start&&age<s.start+s.duration)
  const impact=bounded(release/.09)*bounded(1-(release-.14)/.38)
  const swing=rush?1:impact
  const heavy=rush||cast?.skill.id==='cleave'||cast?.skill.id==='undertow'
  const tilt=reduced.matches?0:flip*(.036*Math.sin(t*5)+.1*lift-.14*swing)
  const arm=reduced.matches?0:tilt+flip*(.22*lift-(heavy?1.34:.78)*swing)
  const hand=(a:number)=>({x:n*(-.33*flip*Math.cos(a)-.17*Math.sin(a)),y:n*(-.33*flip*Math.sin(a)+.17*Math.cos(a))})
  const joint=hand(tilt),offset=hand(arm)
  const wrist={x:boss.x+joint.x,y:boss.y+joint.y-(reduced.matches?0:n*.065*lift)}
  draw(-5,boss.x,boss.y,n*flip,n,shade,tilt)
  draw(-6,wrist.x-offset.x,wrist.y-offset.y,n*flip,n,shade,arm)
  if(cast&&(lift||impact)){
   const {tint,shine}=palette[cast.chapter],point=delta(wrist,arm-pi/2,n*.49)
   fill(point,n*.58,tint,.56*lift)
   fill(point,n*.24,shine,lift,diamond(),t*3)
   if(!reduced.matches&&impact)spark(point,n*.34,bounded(release/.52),shine,6)
  }
 }
 function front(c:Cast,t:number){
  const age=t-c.started
  for(const s of c.strikes)if(s.shape==='dart'&&age>=s.start&&age<s.start+s.duration)active(c,s,age)
 }
 // Shift the portrait frame by at most 15% of its width. Keep collision and
 // targeting in game coordinates and ease back toward the pilot for a switch.
 let cameraBoss:Position|undefined,pan=0,lastFrame=0
 function focus(p:Position,boss:Position|undefined,t:number,width:number,switching:boolean){
  if(cameraBoss!==boss||t<lastFrame){cameraBoss=boss;pan=0;lastFrame=t}
  if(!boss||reduced.matches||document.documentElement.dataset.rushMotion==='quiet'){pan=0;return p}
  const dx=boss.x-p.x
  const target=switching?0:Math.sign(dx)*Math.min(width*.15,Math.max(0,Math.abs(dx)-92)*.46)
  const elapsed=Math.max(0,Math.min(.1,t-lastFrame))
  pan+=(target-pan)*(1-Math.exp(-14*elapsed))
  lastFrame=t
  return Math.abs(pan)<.5?p:{x:p.x+pan,y:p.y}
 }
 function indicator(boss:Position,p:Position,chapter:number,view:{width:number,height:number}){
  const x=boss.x-p.x,y=boss.y-p.y
  if(Math.abs(x)<view.width/2&&Math.abs(y)<view.height*.36)return
  const ratio=Math.max(Math.abs(x)/(view.width/2-48),Math.abs(y)/(view.height*.28))
  const pin={x:p.x+x/ratio,y:p.y+y/ratio},a=Math.atan2(y,x)
  fill(pin,59,ink,.87,mask(0,pi))
  fill(pin,60,palette[chapter].tint,1,mask(0,pi,true))
  fill(pin,48,0xffffff,1,icon(chapter))
  fill(delta(pin,a,37),21,white,1,arrow(),a)
 }
 function trace(a:TraceMark,t:number){
  const r=traceRules.radius
  if(!a.resolved){
   const u=bounded((t-a.born)/traceRules.wind)
   field(a,r,0,pi,0,0xe31d55,.16+.17*u,0xffb9be)
   fill(a,2.048*r,caution,.92,mask(.944,pi))
   fill(a,2.048*r*(1-u),0xfff4c5,.84,mask(.946,pi))
   for(let i=0;i<4;i++){
    const angle=pi/2*i
    const p=delta(a,angle,r+12)
    draw(-1,p.x,p.y,42,12,ink,angle,.86)
    draw(-1,p.x,p.y,37,6,0xff5267,angle)
   }
   fill(a,62,ink,1,mask(0,pi))
   fill(a,59,caution,1,mask(.89,pi))
   draw(-1,a.x,a.y-6,8,21,white)
   draw(-1,a.x,a.y+12,8,7,white)
   return
  }
  const u=bounded((t-a.impact)/.38),tone=a.dodged?0x4cffe2:0xff5257
  fill(a,2.048*r,tone,.44*(1-u),mask(0,pi))
  fill(a,2.048*r*(.9+.3*u),tone,1-u,mask(.92,pi))
  if(!reduced.matches){
   beam(a,-pi/2,860,(1-u)*42,tone,white,1-u)
   spark(a,r,u,tone)
  }
 }
 const mint=0x4effde,gold=0xffd455
 const stepNumber=(n:number)=>image('node'+n,c=>{
  c.textAlign='center';c.textBaseline='middle';c.font='900 119px sans-serif';c.fillText(String(n),80,88)
 })
 const broken=()=>image('fracture',c=>{
  c.lineWidth=12
  c.stroke(new Path2D('M37 38L70 21 68 57 89 66 74 101 100 113 84 143M50 126Q18 101 20 47L37 38M97 20L141 44Q146 101 110 128'))
 })
 function fracture(boss:Position,t:number,left:number){
  const q={x:boss.x,y:boss.y-96}
  fill(boss,213,mint,.29,rune(),reduced.matches?0:t*.94)
  fill(q,48,ink,.94,mask(0,pi));fill(q,47,mint,1,broken())
  for(let n=0;n<3;n++){
   const a=(reduced.matches?0:t*3)+n*tau/3
   fill({x:q.x+62*Math.cos(a),y:q.y+13*Math.sin(a)},18,gold,1,diamond(),a)
  }
  if(left>3.45&&!reduced.matches)spark(boss,109,(.55-left%1+1)%1,mint)
 }
 function objective(task:BreakTask,p:Position,t:number,view:{width:number,height:number},center=p){
  const r=task.radius,q=task.marker,dx=q.x-p.x,dy=q.y-p.y
  const dist=Math.hypot(dx,dy),a=Math.atan2(dy,dx),age=t-task.started
  const bob=reduced.matches?0:Math.sin(age*6)
  const small=(t+.004)>=task.leftAt-1.5
  const path=task.path
  if(task.rule.id==='orbit'){
   for(let j=0;j<32;j++)fill(delta(task.center,j*tau/32,139),5,mint,.82,mask(0,pi))
  }
  for(let i=1;i<path.length;i++){
   const src=path[i-1],dst=path[i],d=Math.hypot(src.x-dst.x,src.y-dst.y),dir=Math.atan2(dst.y-src.y,dst.x-src.x)
   segment(src,dir,d,8,ink,.73);segment(src,dir,d,3,i<=task.step?mint:0x91b2cb,.87)
  }
  for(const node of task.nodes){
   if(node.kind==='goal')continue
   if(node.kind==='decoy'){
    fill(node,2*r,ink,.53,mask(0,pi))
    for(let j=0;j<12;j++)segment(delta(node,j*tau/12,r),j*tau/12+pi*.545,13,5,0xb4b5ee,.94)
    fill(node,31,0xd0d4ef,.64,diamond())
   }else if(node.kind==='danger'){
    field(node,r,.1,pi,0,caution,.43,caution);fill(node,r*1.5,white,.87,zap())
   }else if(node.kind==='next'){
    fill(node,r*1.74,ink,.86,mask(0,pi));fill(node,r*1.76,white,.55,mask(0,pi,true))
    fill(node,r*1.32,white,.83,stepNumber(node.order))
   }else fill(node,r,mint,.71,diamond())
  }
  if(dist>r+40){
   for(let k=54+(reduced.matches?0:age*96%42);k<dist-r-2;k+=42){
    fill(delta(p,a,k),25,ink,.9,arrow(),a);fill(delta(p,a,k),18,mint,1,arrow(),a)
   }
  }
  const limit=Math.max(1,Math.abs(q.x-center.x)/(view.width/2-60),Math.abs(q.y-center.y)/(view.height*.30))
  const loc=limit>1?{x:center.x+(q.x-center.x)/limit,y:center.y+(q.y-center.y)/limit}:q
  const size=limit>1?33:r
  fill(loc,3.4*size,mint,.31)
  fill(loc,2.1*size,ink,dist<r?.39:.88,mask(0,pi))
  fill(loc,2.05*size,mint,1,mask(.88,pi))
  fill(loc,2.24*size,white,.78,mask(0,pi,true))
  const holding=task.holdTime>0&&task.hold>0
  if(holding){
   // Progress is drawn with segments, never one cached texture per fraction.
   for(let j=0;j<36*bounded(task.hold/task.holdTime);j++){
    const dir=(j/36-.25)*tau
    segment(delta(loc,dir,size+9),dir+pi*.528,(size+9)*tau/35,7,gold,1)
   }
  }else if(dist>r*.69){
   fill(loc,size*1.44,mint,1,path.length>1?stepNumber(task.step+1):diamond())
  }
  const pin=limit>1?delta(loc,a,size+13):delta(loc,-pi/2,size+18+4*bob)
  const rot=limit>1?a:pi/2
  fill(pin,33,ink,.92,arrow(),rot);fill(pin,25,small?gold:mint,1,arrow(),rot)
 }
 return {ground,actor,front,indicator,trace,objective,fracture,focus}
}
