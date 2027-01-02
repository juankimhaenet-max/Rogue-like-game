import type {Game} from '../game'
import {spellPainter} from './spellArt'
import {canUse} from '../domain/traits'
import {elements,paintGlyph} from './kitGlyphs'

type C=CanvasRenderingContext2D
type Bake=(size:number,op:(c:C)=>void)=>number
type Draw=(id:number,x:number,y:number,w:number,h?:number,color?:number,r?:number,a?:number)=>void
const tau=Math.PI*2,white=0xffffff,lemon=0xffef88
const palettes=elements.map(color=>parseInt(color.slice(1),16))
const accents=[0x71f7ff,0xff7ccb,0xfe70ff,0xb270ff,0x6fffd4,0xff7f38,0,0,0,0,0,0,0x66e9ff,0xa468ff]
const smooth=(x:number)=>1-(1-Math.min(1,Math.max(0,x)))**3
const calm=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined
const quiet=()=>!!calm?.matches||typeof document!=='undefined'&&document.documentElement.dataset.rushMotion==='quiet'
const point=(angle:number,r:number)=>[Math.cos(angle)*r,Math.sin(angle)*r] as const
const line=(c:C,d:string,w:number,alpha=1)=>{
 c.globalAlpha=alpha;c.lineWidth=w;c.stroke(new Path2D(d));c.globalAlpha=1
}
const fill=(c:C,d:string,alpha=1)=>{
 c.globalAlpha=alpha;c.fill(new Path2D(d));c.globalAlpha=1
}
const arc=(c:C,r:number,w:number,a=0,b=tau)=>{
 c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke()
}

// White masks are tinted per live route by Pixi. Cache a small fixed vocabulary
// instead of uploading particle canvases or rebuilding geometry every frame.
export function surgePainter(bake:Bake,draw:Draw,instruments:CanvasImageSource&{width:number,height:number}){
 const stamp=(op:(c:C)=>void)=>bake(256,c=>{
  c.translate(128,128);c.lineCap=c.lineJoin='round'
  c.strokeStyle=c.fillStyle='#fff';op(c)
 })
 const aura=stamp(c=>{
  const grad=c.createRadialGradient(0,0,0,0,0,128)
  for(const [n,v] of [[0,.99],[.17,.75],[.52,.28],[1,0]])grad.addColorStop(n,'rgba(255,255,255,'+v+')')
  c.fillStyle=grad;c.fillRect(-128,-128,256,256)
 })
 const star=stamp(c=>fill(c,'M0 -126Q7 -14 32 -19L105 -64 36 -4Q20 3 120 7Q10 16 11 27L20 82 0 36 -19 91 -10 28Q-9 13 -122 7Q-18 0 -27 -8L-76 -63 -22 -21Q-8 -14 0 -126Z'))
 const shard=stamp(c=>fill(c,'M-125 0L63 -36 125 0 74 32Z'))
 const cut=stamp(c=>{
  fill(c,'M-126 0C-30 -9 12 -63 111 -13L68 -10 126 0 52 7 76 14C1 41 -43 3 -126 0Z',.76)
  fill(c,'M-126 0L43 -8 126 0 32 9Z');line(c,'M-81 22L-7 21M36 -34L91 -29',4,.8)
 })
 const fork=stamp(c=>{
  const a='M-128 0L-70 -21 -83 -7 -18 0 -32 -43 22 -9 8 -25 72 8 58 -14 127 0'
  line(c,a,24,.23);line(c,a,9);line(c,'M-71 -9L-49 34 -61 31 -12 70M22 -8L60 -57 45 -57 78 -92',5,.88)
 })
 const halo=stamp(c=>{
  c.shadowColor='#fff';c.shadowBlur=9;arc(c,106,6)
  c.globalAlpha=.6;arc(c,92,2)
 })
 const dial=stamp(c=>{
  arc(c,109,2.6);arc(c,68,2)
  for(let j=0;j<12;j++){
   arc(c,95,j%3===0?9:4,.03,.36)
   if(j%3===0)fill(c,'M72 0L103 -11 90 0 103 11Z')
   else fill(c,'M110 0L116 -4 122 0 116 4Z')
   c.rotate(tau/12)
  }
 })
 const sigil=stamp(c=>{
  for(let j=0;j<6;j++){
   line(c,'M0 -115L34 -53 -34 -53Z',4,.96)
   line(c,'M0 -98V-79M0 -44L26 -18 20 0',3)
   fill(c,'M0 -70L6 -64 0 -57 -6 -64Z')
   c.rotate(tau/6)
  }
 })
 const vortex=stamp(c=>{
  for(let j=0;j<4;j++){
   fill(c,'M-120 -23C-45 -154 90 -86 42 -8C60 -94 -64 -92 -120 -23Z')
   line(c,'M-102 -64Q-48 -117 5 -95',3,.75)
   c.rotate(tau/4)
  }
 })
 const spark=stamp(c=>{
  for(let i=0;i<13;i++){
   const r=i%2?99:122
   fill(c,'M26 -6L'+r+' 0 41 8Z',i%2?.68:1)
   c.rotate(tau/13)
  }
 })
 const emblems=palettes.map((_,p)=>stamp(c=>{
  for(let n=0;n<4;n++){
   switch(p){
    case 0:fill(c,'M-19 -52L-36 -94 -11 -73 0 -123 15 -69 37 -95 21 -53 0 -81Z');break
    case 1:line(c,'M0 -121V-42M-19 -104L0 -88 19 -104M-22 -81L0 -62 22 -81',7);break
    case 2:fill(c,'M-39 -79L2 -115 38 -79 2 -94ZM-30 -54L2 -83 29 -54 2 -65Z');break
    case 3:arc(c,93,6,-.69,.15);line(c,'M22 -102L42 -90 21 -78 4 -91Z',5);break
    case 4:fill(c,'M0 -124L9 -85 46 -73 9 -67 0 -38 -8 -67 -46 -73 -8 -85Z');break
    case 5:fill(c,'M-8 -109H8V-91H26V-75H8V-57H-8V-75H-26V-91H-8Z');break
   }
   c.rotate(tau/4)
  }
 }))
 const props=new Map<number,number>()
 // Negative keys are reserved for the modular support cards. Create a
 // texture only once a player has actually drafted that card.
 function support(id:number){
  if(!props.has(-id))props.set(-id,stamp(c=>{
   c.strokeStyle='#081534'
   const panel=(d:string,color:string,w=13)=>{
    c.fillStyle=color;fill(c,d);line(c,d,w)
   }
   if(id===33){
    for(let i=0;i<2;i++){
     panel('M-14 -17Q-6 -58 85 -91L45 -47 72 -52 10 9Z','#b2ffe9')
     c.fillStyle='#3ddfff';fill(c,'M-1 -18L49 -65 21 -24Z')
     c.rotate(Math.PI)
    }
    panel('M-30 -9L0 -32 31 -7 17 23 -14 26Z','#ffe067',9)
    panel('M-9 -4L0 -11 9 -4 6 7 -6 7Z','#64388c',5)
   }else{
    for(const x of [-1,1]){
     c.save();c.scale(x,1)
     panel('M51 -31L112 -54 95 33 57 42Z','#75a8f7')
     c.fillStyle='#ffe783';fill(c,'M72 48L91 47 76 81Z')
     c.restore()
    }
    panel('M-68 -11L-39 -66 39 -66 68 -11 54 45 0 69 -54 45Z',id===5?'#ffe784':'#d3f8ff')
    panel('M-46 -2L-34 -19 34 -19 46 -2 32 28 -32 28Z','#123161',9)
    c.fillStyle='#41ffdb'
    for(const x of [-23,10])c.fillRect(x,-9,13,25)
    if(id===5)panel('M0 -29L-26 -35 6 -96 3 -61 28 -58Z','#fff690',7)
   }
  }))
  return props.get(-id)!
 }
 const symbol=(id:number,evolved:boolean)=>{
  const key=id+Number(evolved)*16
  if(!props.has(key))props.set(key,stamp(c=>{
   if(id<3){
    const w=instruments.width/3,h=instruments.height/2
    c.drawImage(instruments,w*id,evolved?h:0,w,h,-121,-121,242,242)
   }else{c.scale(5,5);c.translate(-24,-24);paintGlyph(c,id,evolved)}
  }))
  return props.get(key)!
 }
 function burst(x:number,y:number,r:number,phase:number,alpha:number,color:number,count:number,base:number,blit=draw){
  for(let i=0;i<count;i++){
   const a=i*2.4+base,p=r*(.48+.52*smooth(phase))*(.6+.4*(i%5)/4)
   const [dx,dy]=point(a,p)
   const size=(1-phase)*r*(.18+.085*(i%4)) +3
   blit(i%4?shard:star,x+dx,y+dy,size,i%4?size*.44:size*1.3,i%3?color:lemon,i%4?a:a*.23,alpha)
  }
 }
 function beam(x:number,y:number,a:number,len:number,w:number,color:number,alpha:number,arc=false){
  const [dx,dy]=point(a,len*.5),id=arc?fork:cut
  draw(id,x+dx,y+dy,len,w*2,color,a,alpha*.35)
  draw(id,x+dx,y+dy,len,w,color,a,alpha)
  draw(id,x+dx,y+dy,len,w*.36,white,a,alpha)
 }
 function ring(x:number,y:number,r:number,a:number,alpha:number,color:number,fancy=false){
  draw(fancy?dial:halo,x,y,r*2.28,r*2.28,color,a,alpha)
  if(fancy)draw(halo,x,y,r*1.89,r*1.89,white,-a,alpha*.68)
 }
 const spell=spellPainter(stamp,draw,{aura,cut,shard,fork,star,halo,dial,sigil,vortex,spark,emblems,symbol,burst})
 function paint(g:Game,opacity=1){
  if(!g.manual)return
  const t=g.t,low=quiet()
  const color=(id:number)=>g.evolutions.has(id)?palettes[g.links.color(g,id)]:accents[id]
  const squad=g.circuit
  for(const f of squad.fog){
   const a=opacity*Math.min(.65,f.end-t)
   if(a<=0)continue
   draw(aura,f.x,f.y,270,270,0x85eb53,0,a*.69)
   draw(vortex,f.x,f.y,247,247,0x8df750,low?0:t*1.7,a)
   ring(f.x,f.y,122,0,a*.66,0xabfe80)
   if(!low)for(let i=0;i<6;i++){
    const step=(t+i*.45)%1,[x,y]=point(i*2.4,46+i*9)
    draw(halo,f.x+x,f.y+y-30*step,11+14*step,11+14*step,0xc5ff72,0,a*(1-step))
   }
  }
  const drones=squad.count
  for(let j=0;j<drones;j++){
   const p=squad.point(j),bolt=squad.evo.has(5),size=bolt?43:28+Math.min(3,squad.rank[29])*3
   if(bolt)draw(aura,p.x,p.y,76,76,lemon,0,.74*opacity)
   if(!low&&squad.rank[29]>1)draw(star,p.x,p.y+size*.27,14,19+Math.cos(t*17)*6,bolt?lemon:0x84fffd,0,.9*opacity)
   draw(support(bolt?5:29),p.x,p.y,size,size,white,low?0:Math.sin(t*3+j)*.16,Math.max(.7,opacity))
  }
  if(squad.v.orbit&&canUse(g.hero,'melee')){
   const rank=Math.min(3,Math.ceil(squad.v.orbit)),outer=squad.evo.has(11)
   for(let ringIndex=0;ringIndex<=Number(outer);ringIndex++){
    const r=ringIndex?194:84,n=ringIndex?2:rank,size=ringIndex?58:36+rank*4,c=ringIndex?lemon:0x69ffce
    if(outer)ring(g.x,g.y,r,.8*t,opacity*.28,c)
    for(let j=0;j<n;j++){
     const a=t*(ringIndex?-4:5)+tau*j/n,[dx,dy]=point(a,r)
     if(!low&&rank>1)beam(g.x+dx,g.y+dy,a+(ringIndex?1.94:-1.94),r*.58,26,c,.72*opacity)
     draw(support(33),g.x+dx,g.y+dy,size,size,ringIndex?0xffd28a:white,low?a:t*(ringIndex?-12:12),opacity)
    }
   }
  }
  for(const z of g.zones){
   if(z.kind!==3)continue
   const c=color(3),rank=g.levels[3],full=g.evolutions.has(3),r=z.r
   if(rank===1){
    draw(halo,z.x,z.y,2.17*r,2.17*r,c,0,.44*opacity)
    draw(vortex,z.x,z.y,.84*r,.84*r,c,low?0:t*2.5,.84*opacity)
    continue
   }
   draw(aura,z.x,z.y,2*r,2*r,c,0,.45*opacity)
   draw(vortex,z.x,z.y,2*r,2*r,c,low?0:t*4,opacity)
   if(rank===3)draw(vortex,z.x,z.y,1.55*r,1.55*r,white,low?0:t*4+.24,opacity*.7)
   if(rank>=3){
    ring(z.x,z.y,r,t,opacity,c,true)
    if(!low)for(let i=0;i<3;i++){
     const a=t*6+tau*i/3,[dx,dy]=point(a,r*.91)
     draw(star,z.x+dx,z.y+dy,41,56,0xffd581,a,opacity)
    }
   }
   if(full)draw(sigil,z.x,z.y,2*r,2*r,lemon,-t,opacity*.8)
   draw(symbol(3,full),z.x,z.y,28+rank*7,28+rank*7,white,0,opacity)
  }
  if(g.levels[4]){
   const c=color(4),rank=g.levels[4],full=g.evolutions.has(4)
   const group=g.field.satellites(g),r=Math.hypot(group[0].x-g.x,group[0].y-g.y)
   if(rank>1)ring(g.x,g.y,r,t,opacity*(full?.29:rank===3?.44:.19),c,rank===3)
   for(const p of group){
    const a=Math.atan2(p.y-g.y,p.x-g.x),size=17+rank*8
    if(rank>1&&!low)beam(p.x,p.y,a-1.92,r*(rank===2?.42:.71),rank===2?18:46,c,opacity*.72)
    if(rank===3)draw(halo,p.x,p.y,53,53,full?lemon:0x92ffff,a,opacity*.94)
    if(full)draw(aura,p.x,p.y,76,76,c,0,opacity*.55)
    draw(symbol(4,full),p.x,p.y,size,size,white,Math.cos(a)*.25,1)
   }
  }
  for(const p of g.field.rockets){
   const c=color(5),rank=g.levels[5],size=15+rank*9,full=g.evolutions.has(5)
   if(!low){
    if(rank>1)beam(p.x,p.y,p.a+Math.PI,rank===3?106:46,rank===3?49:24,c,opacity)
    if(rank===3){
     draw(star,p.x,p.y,61,47,lemon,p.a,opacity)
     draw(aura,p.x,p.y,78,78,0xff5c22,0,opacity*.73)
    }
   }
   draw(symbol(5,full),p.x,p.y,size,size,white,p.a+Math.PI/4,.98)
  }
  for(const p of g.field.discs){
   const c=color(12),rank=g.levels[12],full=g.evolutions.has(12),size=19+rank*12
   if(!low&&rank>1)beam(p.x,p.y,p.a+Math.PI,size*(rank===3?2.37:1.31),size,c,opacity*.84)
   if(rank===3){
    draw(dial,p.x,p.y,92,92,lemon,-t*6,opacity*.9)
    draw(vortex,p.x,p.y,size*1.5,size*1.5,c,t*10,opacity)
    draw(aura,p.x,p.y,size*1.35,size*1.35,c,0,opacity)
   }
   draw(symbol(12,full),p.x,p.y,size,size,white,low?p.a:t*(p.returning?-11:11),1)
  }
  for(const f of g.field.traces){
   const {id,x,y,angle:a,len}=f,u=(t-f.at)/f.life,c=color(id),full=g.evolutions.has(id)
   const alpha=opacity*Math.min(1,1.6*(1-u))*(low?.6:1),rank=g.levels[id]
   if(id===13||id===4){
    const [dx,dy]=point(a,len)
    if(rank===1){
     draw(id===13?fork:cut,x+dx*.5,y+dy*.5,len,id===13?23:10,c,a,alpha)
     continue
    }
    beam(x,y,a,len,rank===3?(id===13?77:51):(id===13?38:21),c,alpha,id===13)
    if(rank===3&&!low){
     draw(id===13?fork:cut,x+dx*.5,y+dy*.5,len,53,id===13?0x72faff:lemon,a+Math.PI,alpha*.95)
     draw(halo,x+dx,y+dy,72,72,c,0,alpha)
    }
    if(rank>=2)draw(star,x+dx,y+dy,45,50,full?lemon:c,a,alpha)
    if(rank>=3&&!low)burst(x+dx,y+dy,40,u,alpha,c,full?7:4,a)
   }else{
    const r=len*(.42+.68*smooth(u))
    if(rank===1){draw(star,x,y,r*.72,r*.82,c,a,alpha);continue}
    draw(spark,x,y,r*2,r*2,c,a,alpha*.84)
    draw(aura,x,y,r*1.6,r*1.6,rank>=2?lemon:c,0,alpha)
    if(rank>=2)ring(x,y,r,a,alpha,c,full)
    if(rank>=3&&!low)burst(x,y,len*1.36,u,alpha,c,full?12:7,a)
   }
  }
 }
 // Elemental attacks should read on top of the base swing, but stay
 // underneath the player, live bosses, incoming projectiles and warnings.
 function resonance(g:Game,opacity=1){
  const t=g.t,low=quiet()
  // Card procs evolve from a small impact to an elemental sigil and crest.
  for(const p of g.links.procs){
   const {x,y,tier,element}=p,full=tier>=4
   const u=(t-p.at)/(full?.47:tier===3?.34:.24)
   if(u<0||u>=1)continue
   const c=palettes[element],alpha=Math.min(1,(1-u)*1.65)*opacity*(low?.46:1)
   const r=Math.min(p.r,175)*(.37+tier*.14)*(.31+.69*smooth(u))
   if(tier===1){draw(star,x,y,22,27,c,0,alpha);continue}
   draw(aura,x,y,r*1.42,r*1.42,c,0,alpha*.48)
   draw(star,x,y,r*.53,r*.67,tier>1?white:c,u,alpha)
   if(tier>1)draw(emblems[element],x,y,r*1.66,r*1.66,c,u*.44,alpha*.92)
   if(tier>2){
    ring(x,y,r,u*.65,alpha*.73,c,full)
    if(!low)burst(x,y,r*1.16,u,alpha,c,full?10:5,u*.3)
   }
   if(full&&!low){
    if(element===4)beam(x+6,y-165,Math.PI*.51,166,69,c,alpha,true)
    else if(element===1)draw(sigil,x,y,r*1.91,r*1.91,white,-u,.65*alpha)
    else if(element===3||element===2)draw(vortex,x,y,2*r,2*r,c,u*2,alpha*.66)
    else if(!element)draw(spark,x,y,2.24*r,2.24*r,lemon,-u*.44,alpha*.72)
    else for(let i=0;i<3;i++)draw(star,x+(i-1)*r*.48,y-r*(u*.74+i%2*.28),27,47,white,0,alpha)
   }
  }
  // One geometry source for the visible head, timing and hit test.
  const live=g.links.pulses
  for(const p of live)spell(p,t,opacity,low,live.length)
  // Contract the core, lock the seal, then let two successive waves break.
  for(const b of g.links.blooms){
   const big=b.kind==='evolve'||b.kind==='combo',mid=b.kind!=='level'
   const u=(t-b.born)/(big?1.15:mid?.68:.43)
   if(u<0||u>=1)continue
   const x=b.x+(g.x-b.x)*.72,y=b.y+(g.y-b.y)*.72,c=palettes[b.passive]
   const charge=1-Math.min(1,u/.17),rise=smooth((u-.12)/.64)
   const alpha=Math.min(1,(1-u)*2.2)*opacity
   const r=big?217:mid?136:87
   if(low){
    ring(x,y,r*.58,.5,alpha*.5,c,true)
    continue
   }
   if(big&&charge>0){
    ring(x,y,56+charge*154,charge,alpha,c)
    for(let j=0;j<8;j++){
     const a=j*tau/8+charge,[dx,dy]=point(a,37+charge*164)
     draw(shard,x+dx,y+dy,86,16,j%2?c:lemon,a,alpha)
    }
   }
   const size=r*(.24+.76*rise)
   draw(aura,x,y,3*size,3*size,c,0,.67*alpha)
   if(u<.12&&big)continue
   draw(spark,x,y,2.6*size,2.6*size,c,u*.3,.55*alpha)
   if(big){
    const band=(1-rise)*260+100
    draw(aura,x,y-60,band,620,c,0,.79*alpha)
    draw(star,x,y-61,band,480,white,0,.74*alpha)
    draw(sigil,x,y,1.95*size,1.95*size,lemon,-u*.85,.86*alpha)
    draw(emblems[b.passive],x,y,1.4*size,1.4*size,white,u*1.65,.94*alpha)
    ring(x,y,r*smooth((u-.11)/.38)*1.25,u*2,alpha*(1-u),white)
   }
   ring(x,y,size,.31+u,alpha,c,mid)
   burst(b.x,b.y,r*1.24,u,alpha,c,big?32:mid?12:6,u*.34)
   if(big)for(let i=0;i<10;i++){
    const a=i*tau/10+u*.28,[dx,dy]=point(a,size*(i%2?.99:.74))
    const d=34+26*Math.sin(u*8+i)
    draw(star,x+dx,y+dy,d,d*1.3,i%2?lemon:white,a+u,alpha)
   }
   // Lift the actual evolved weapon out of the flare. The character,
   // hostile shots and all boss warnings remain on higher render layers.
   if((b.kind==='evolve'||b.kind==='switch')&&u>.12){
    const scale=smooth((u-.12)/.19)*(big?1:.71),lift=scale*(104+u*42)
    const w=scale*(81+21*Math.cos((u-.28)*5.8)),y1=y-lift
    draw(aura,x,y1,w*1.74,w*1.74,c,0,.95*alpha)
    if(big)draw(dial,x,y1,w*1.44,w*1.44,lemon,-u*2,.9*alpha)
    draw(symbol(b.weapon,true),x,y1,w,w,white,-.12+Math.sin(6*u)*.16,alpha)
    if(big)draw(star,x+w*.39,y1-w*.31,44,61,white,u*.7,alpha)
   }
  }
 }
 return {paint,resonance,spell}
}
