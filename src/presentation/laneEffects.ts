import {readability} from './readability'
import {autoHitInterval} from '../domain/autoSkills'
import type {Encounter} from '../domain/encounter'
import type {Cast} from '../domain/signature'
import {clamp,type LaneMotion} from './laneMotion'

type C=CanvasRenderingContext2D
const tau=Math.PI*2
const sky=['#20edff','#7f92ff','#fff476']
const ink=['#ff3d93','#19e8ff','#ffcf27']
const notes=['#ff8cea','#ffea7b','#a6f6ff']
const white='#fffcf2'
const dark='#1c0d48'
const spark=new Path2D('M0 -1 Q.1 -.15 .86 0 Q.12 .12 0 1 Q-.12 .12 -.86 0 Q-.1 -.15 0 -1')
const note=new Path2D('M-7 6V-6L9 -10V4C9 9 0 11 0 6Q0 2 6 2V-4L-4 -2V7Q-4 11 -10 11C-16 11 -15 5 -7 6')
const enter=new Path2D('M8 -7V3H-2V7L-10 1L-2 -5V-1H4V-7Z')
const drop=new Path2D('M-19 0 Q-5 -4 1 -8 C16 -13 18 12 2 8 Q-6 3 -19 0Z')
const splat=new Path2D('M-8 -22C-16 -56 0 -53 2 -32S20 -36 29 -34S24 -14 17 -6Q14 2 36 -1C62 -4 52 15 35 12S22 23 27 32Q32 47 23 46Q17 46 10 29Q6 20 0 33C-9 64 -20 40 -15 28Q-9 10 -30 20C-55 33 -57 11 -33 9Q-16 6 -37 -7C-54 -21 -38 -30 -25 -19Q-7 -5 -8 -22Z')
const flash=new Path2D('M-44 -7L-9 -8L-18 -36L2 -13L18 -37L11 -9L49 -16L17 1L36 17L7 9L3 39L-7 10L-32 29L-17 4Z')
const edge=new Path2D('M-91 -63 Q47 -59 28 38 Q15 56 -27 64 Q41 -9 -91 -63Z')
const bright=new Path2D('M-72 -57 Q56 -40 12 46 Q38 -34 -72 -57Z')
const bristles=new Path2D('M-93 -65C-28 -56 28 -34 26 9Q16 -14 8 -10Q10 18 -5 31Q4 -20 -93 -65Z')
function glyph(c:C,p:Path2D,x:number,y:number,s:number,color:string,angle=0,w=0,outline=dark){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
 if(w){c.strokeStyle=outline;c.lineWidth=w;c.stroke(p)}
 c.fillStyle=color;c.fill(p);c.restore()
}
function ellipse(c:C,x:number,y:number,rx:number,ry:number,color:string,w=0){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau)
 if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
function line(c:C,x:number,y:number,X:number,Y:number,color:string,width:number){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function key(c:C,x:number,y:number,size:number,angle:number,gold=false){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
 c.beginPath();c.roundRect(-14,-13,28,27,5)
 c.strokeStyle=dark;c.lineWidth=4;c.stroke();c.fillStyle=gold?'#fb842d':'#0879ec';c.fill()
 c.beginPath();c.roundRect(-13,-12,26,21,4)
 c.fillStyle=gold?'#ffe165':'#8cffff';c.fill()
 line(c,-10,-10,6,-10,'#fff',2)
 glyph(c,enter,0,-1,1,dark);c.restore()
}
function glow(c:C,x:number,y:number,r:number,color:string){
 const grad=c.createRadialGradient(x,y,1,x,y,r)
 grad.addColorStop(0,'#fffef9e0');grad.addColorStop(.38,color+'90');grad.addColorStop(1,color+'00')
 c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)
}
function star(c:C,x:number,y:number,r:number,color:string){
 glyph(c,spark,x,y,r,'#fff',.15,.35,color)
}
// Width and height of the street vary independently. Work in horizontal game units
// and project from the actual foot line, keeping round effects round on short screens.
type Street={height:number,floor:number,scale:number}
const streets=new WeakMap<HTMLCanvasElement,Street>()
export function street(canvas:HTMLCanvasElement,pilot:HTMLElement){
 let view=streets.get(canvas)
 if(!view){
  const measure=()=>{
   const ratio=640/Math.max(canvas.clientWidth,1)
   streets.set(canvas,{height:Math.max(1,canvas.clientHeight*ratio),floor:(pilot.offsetTop+pilot.offsetHeight)*ratio,scale:pilot.offsetHeight*ratio*1.88/200})
  }
  measure()
  const observer=new ResizeObserver(measure)
  observer.observe(canvas);observer.observe(pilot)
  view=streets.get(canvas)!
 }
 return view
}

// Short, heavy arcs end at the target. The back stroke travels in the opposite direction.
export function sweep(b:C,c:C,e:Cast,age:number,d:number,reverse:boolean,scale:number,reduced:boolean){
 const brush=e.kind==='stroke',u=clamp(age/e.life),sign=reverse?-1:1
 const full=e.full,power=full?1.22:e.rank>=3?1.1:1
 const fade=clamp((1-u)*2.1)
 const size=Math.min(1.25,scale*.78)*power
 b.save();c.save()
 b.translate(e.x+d,0);c.translate(e.x+d,0)
 if(!reduced){
  b.save()
  b.globalAlpha=fade
  b.scale(size,sign*size)
  b.rotate(-.42+.75*(1-(1-u)**3))
  glyph(b,edge,-13,1,1,brush?'#932aeb':'#283cda',0,4)
  glyph(b,edge,-15,-1,.98,brush?ink[0]:'#238cff')
  glyph(b,bristles,-13,-2,1,brush?ink[1]:sky[0])
  glyph(b,bright,-16,-3,.98,'#fffef6',0,3,brush?ink[2]:'#45ffff')
  if(full)glyph(b,bright,-6,-2,1.15,brush?ink[0]:'#cbffff')
  b.restore()
  // Paint flies from the bristles. Keyboard caps pop up from the impact.
  if(brush){
   b.globalAlpha=fade
   for(let i=0;i<(full?7:4);i++){
    const dx=(15+(i%3)*17)*u+5
    const dy=sign*((i%4-1.7)*24-18+u*31)
    ellipse(b,dx,dy,3+(i%3)*2,3+(i%3),ink[i%3])
   }
  }else{
   c.globalAlpha=fade
   for(let i=0;i<(full?3:e.rank>=3?2:1);i++){
    const dir=i===2?-1:1
    const x=dir*(19+u*(i?53:24)),y=(i===2?16:i===1?-4:-33)-Math.sin(u*2.7)*(i===2?-25:23)
    key(c,x,y,(i===0?1.21:.79)*(1-.38*u),dir*(u*1.8+.35),full&&i===0)
   }
   b.globalAlpha=fade
   for(let i=0;i<(full?11:6);i++){
    const a=i*2.4,r=31+u*52
    const x=Math.cos(a)*r,y=Math.sin(a)*r*.75
    b.fillStyle=sky[i%3];b.fillRect(x,y,i%2?6:11,i%2?6:4)
   }
   if(full){
    for(const dir of [-1,1]){
     b.beginPath();b.moveTo(-50,dir*16)
     for(let i=0;i<=6;i++)b.lineTo(-32+i*22,dir*(i%2?27+12*u:6+i))
     b.lineWidth=9;b.strokeStyle='#307bff';b.stroke()
     b.lineWidth=3;b.strokeStyle='#cbffff';b.stroke()
    }
   }
  }
 }
 if(!brush){
  if(!reduced)glow(b,0,0,72*size,'#00edff')
  c.globalAlpha=fade*(reduced ? .55:1)
  const s=(reduced ? .44:.74-.56*u)*size
  glyph(c,flash,-2,2,s,full?'#ffdc45':'#43edfa',.32*sign,3,'#142178')
  glyph(c,flash,-2,2,s*.62,'#ffffe8',.32*sign)
 }
 c.restore();b.restore()
}

export function paintHit(b:C,c:C,e:Cast,age:number,stretch:number,reduced:boolean){
 const u=clamp(age/e.life),color=ink[e.rank]
 const y=e.y*stretch
 b.save();c.save()
 b.globalAlpha=clamp(2.3-2.3*u)
 const size=Math.min(e.r/46,1.65)*(reduced ? .54:.65+.53*(1-(1-u)**4))
 glyph(b,splat,e.x,y,size,color,e.angle+e.rank,3)
 if(!reduced){
  for(let j=0;j<6;j++){
   const t=e.rank+j*2.4,r=(32+u*45)*size
   const dx=Math.cos(t)*r,dy=Math.sin(t)*r*.73
   glyph(b,drop,e.x+dx,y+dy,.55-u*.31,ink[(e.rank+j)%3],t,2)
  }
 }
 c.globalAlpha=clamp(1.35-1.35*u)
 glyph(c,splat,e.x+6,y+5,size*.42,color,-.4,4)
 star(c,e.x-5,y-6,15*(1-u),color)
 c.restore();b.restore()
}
export function paintShot(c:C,x:number,y:number,a:number,n:number,reduced:boolean){
 c.save();c.translate(x,y);c.rotate(a)
 if(!reduced){
  line(c,-50,0,-3,0,ink[n]+'77',7)
  line(c,-32,0,-7,0,ink[n],5)
  ellipse(c,-34,-7,4,3,ink[n])
 }
 glyph(c,drop,0,0,1.14,ink[n],0,3)
 ellipse(c,4,-3,4,2,'#fff')
 c.restore()
}

export function chord(b:C,c:C,e:Cast,age:number,full:boolean,down:number,scale:number,reduced:boolean,gap:number){
 const u=clamp(age/e.life),echo=e.kind==='echo',fade=clamp((1-u)*2.4)
 const expand=reduced?1:1-(1-u)**4
 const r=Math.min(e.r,147)*(.66+.34*expand)
 const accent=echo?'#ffcf4b':'#ff68ec'
 const base=down-5
 b.save();c.save()
 b.globalAlpha=fade;c.globalAlpha=fade
 b.translate(e.x,base)
 ellipse(b,0,0,r,r*.19,echo?'#ff87e449':'#7d3fff96')
 ellipse(b,0,0,r,r*.19,accent,4)
 ellipse(b,0,0,r*.84,r*.148,'#fff6e0',2)
 b.save();b.scale(1,.19);b.rotate(reduced?0:(echo?-u:u)*.95)
 b.beginPath()
 for(let j=0;j<=5;j++)b.lineTo(r*.8*Math.sin(j*tau*.4),r*.8*Math.cos(j*tau*.4))
 b.lineWidth=4;b.strokeStyle='#ffcbff';b.stroke()
 b.restore()
 if(!reduced){
  const n=full?13:9
  for(let j=0;j<n;j++){
   const a=j/(n-1)*2-1
   const beat=.5+.5*Math.cos(j*2.3-u*10)
   const height=(13+beat*(echo?68:full?56:35))*(1-.33*Math.abs(a))*scale
   const x=a*r*.87,w=r/n*.93
   b.fillStyle=notes[j%3]+'91'
   b.fillRect(x-w/2,-height,w,height)
   b.fillStyle='#fff6fe'
   b.fillRect(x-w/2,-height-4,w,3)
  }
  const rise=Math.min(127,scale*98)
  if(full){
   glow(b,0,-rise*.49,r,'#e935f9')
   for(let j=-1;j<=1;j++){
    const dx=r*j*.46
    const h=rise*(j ? .78:1.12)
    const grad=b.createLinearGradient(0,-h,0,0)
    grad.addColorStop(0,'#c856ff00');grad.addColorStop(1,echo?'#ffdf8acc':'#ffb2ffcc')
    b.fillStyle=grad;b.fillRect(dx-14,-h,28,h)
    line(b,dx,0,dx,-h*.8,'#fff7ffac',3)
   }
  }
  if(echo)ellipse(b,0,-rise*u,r*(.6+.4*u),r*.126,'#ffe6ac',3)
 }
 if(!reduced&&e.origin&&u<.75){
  // Notes follow the same staff that leaves the guitar, with a travelling wave crest.
  const x=e.origin.x+14-gap,span=e.x-x
  const curve=(q:number)=>Math.sin(q*6.28-u*3.2)*Math.sin(q*Math.PI)*27-8
  c.globalAlpha=clamp((.75-u)*4)
  for(let j=-2;j<=2;j++){
   c.beginPath()
   for(let i=0;i<=20;i++){
    const q=i/20
    c.lineTo(x+span*q,curve(q)+j*(2+Math.sin(q*Math.PI)*5))
   }
   c.lineWidth=j?2:3;c.strokeStyle=j?j%2?'#ff8cfa':'#83eefe':'#fffbfe';c.stroke()
  }
  for(let j=0;j<3;j++){
   const q=u*1.66-j*.26
   if(q<0||q>1)continue
   glyph(c,note,x+q*span,curve(q),1.2,notes[j],-.23,3.4)
  }
 }
 c.globalAlpha=fade
 const n=reduced?2:full?6:4
 for(let j=0;j<n;j++){
  const a=tau*j/n+(reduced?0:u*.65)
  const x=e.x+Math.cos(a)*r*.79
  const y=-.66*down+Math.sin(a)*.7*down-(reduced?0:expand*18)
  if(j%3===1)star(c,x,y,full?17:11,accent)
  else glyph(c,note,x,y,full?1.28:1.08,notes[j%3],Math.sin(a)*.48,3)
 }
 if(echo)star(c,e.x,0,Math.max(4,39*(1-u)),accent)
 b.restore();c.restore()
}


const shieldMark=new Path2D('M0 -21L18 -13V-2Q18 13 0 22Q-18 13-18-2V-13Z')
const heartMark=new Path2D('M0 15Q-25 -1 -13 -11Q-5 -17 0 -8Q5 -17 13 -11Q25 -1 0 15Z')
const backMark=new Path2D('M-28 0L-12 -18V-8H23V8H-12V18Z')
// Impact timing comes from the fight. Paint and chords travel during the windup,
// while a missed target never produces a second hit from a visual animation.
type MoveView={g:Pick<Encounter['g'],'t'|'x'|'hero'>,auto:Pick<Encounter['auto'],'kit'|'recent'>}
export function paintMoves(b:C,c:C,f:MoveView,down:number,scale:number,gap:number,reduced:boolean){
 const {g,auto}=f,unit=Math.min(1.22,scale)
 for(const e of auto.recent){
  const move=auto.kit[e.slot],color=move.color,start=e.origin-gap+36*unit
  const since=g.t-e.at,hit=g.t-e.impact
  if(reduced){
   if(hit>=0&&hit<.23)star(c,e.x,0,19*unit,color)
   continue
  }
  const slot=e.slot,first=clamp(since/(e.impact-e.at)),life=clamp(hit/.55)
  const x=e.x
  if(slot===3&&g.hero!==1&&since<.72){
   const p=since/.72,u=g.x-gap
   b.save();b.globalAlpha=1-p*p
   ellipse(b,u,down-3,50*unit,13*unit,color,4)
   const sign=g.hero?heartMark:shieldMark
   glyph(b,sign,u+33*unit,-12-45*p,unit*(1+p*.35),color,0,4)
   star(b,u+25*unit,-16-45*p,6,color)
   b.restore()
  }
  if(hit>=0&&life<1&&(move.area||slot===5)){
   b.save();b.globalAlpha=.76*(1-life)
   const r=Math.min(128,move.area*.57+28)*Math.sqrt(life)
   ellipse(b,x,down-5,r,r*.26,color,6*(1-life)+1)
   if(slot===5||g.hero===2)ellipse(b,x,down-5,r*.78,r*.2,white,2)
   b.restore()
  }
  if(g.hero===1&&slot===5&&since<.44){
   b.save();b.globalAlpha=.8*(1-clamp((since-.28)/.16))
   const reach=start+(x-start)*first+clamp(hit/.2)*78
   for(let i=0;i<7;i++){
    const y=(i-3)*6
    b.beginPath();b.moveTo(start,y*.2);b.quadraticCurveTo((start+reach)/2,-68+y,reach,y)
    b.lineWidth=7;b.strokeStyle=['#ff4c89','#ffa22e','#fff762','#82ee83','#33edff','#7678fd','#e68cfb'][i];b.stroke()
   }
   b.restore()
  }
  for(let j=0;j<move.hits;j++){
   const t=hit-j*autoHitInterval,u=clamp(1+t/(e.impact-e.at)),p=clamp(t/.39)
   if(u===0||p>=1)continue
   const delta=(j-(move.hits-1)/2)*14*unit,at=x+delta
   const angle=(j%2?1:-1)*.25
   const from=start+(at-start)*u,arc=Math.sin(u*Math.PI)
   c.save();c.globalAlpha=1-p*p
   if(g.hero===0){
    if(slot===2)glyph(c,backMark,from+26*(1-u),-8,unit*1.16,color,Math.PI,4)
    else if(slot!==3){
     const size=slot===5?1.82:slot===4?.86:1.06
     key(c,at+38*(1-u)*angle,-110*(1-u)-Math.sin(p*Math.PI)*34,size*unit,angle*(1-u+p*3),slot>=4)
    }
    if(t>=0&&t<.27){
     glyph(c,flash,at,2,(slot===5?1.35:.8)*unit*(1-p),color,angle,2)
     star(c,at,0,26*(1-p),color)
    }
   }else if(g.hero===1){
    const tone=slot===2||slot===4?color:ink[j%3]
    if(t<0&&slot!==5){
     const rain=slot===3
     glyph(c,drop,rain?at+25*(1-u):from,rain?-122*(1-u):-arc*(slot===4?92:48),unit*(slot===4?1.86:.94),tone,rain?1.9:(u-.5)*1.8,2.5)
    }else if(t>=0){
     glyph(c,splat,at,0,unit*(slot===4?1:.58)*(.68+p),tone,angle+p*.3,2)
     star(c,at,0,22*(1-p),tone)
     if(slot===2)ellipse(c,at,0,(12+p*23)*unit,(12+p*23)*unit,white,3)
    }
   }else{
    if(slot===5){
     const mx=at+71*(1-u),my=-118*(1-u)
     line(c,mx,my,mx+25,my-46,notes[j%3],6*(1-p))
     star(c,mx,my,21*(1-p),notes[j%3])
    }else if(slot===2){
     ellipse(c,from,0,14+14*p,19+25*p,color,6*(1-p))
     ellipse(c,from-16,0,10+9*p,12+17*p,white,3*(1-p))
    }else{
     const phase=(p+u)*tau+j
     const dx=slot===4?Math.cos(phase)*30:0
     glyph(c,note,from+dx,slot===4?Math.sin(phase)*21:-arc*55-p*32,unit*1.4,slot===3?color:notes[j%3],angle+p*.45,2.4)
    }
    if(t>=0)ellipse(c,at,0,12+42*p,12+42*p,color,4*(1-p))
   }
   if(t>0){
    for(let k=0;k<4;k++){
     const a=k*tau/4+.7+j
     const r=(18+43*p)*unit
     star(c,at+r*Math.cos(a),r*Math.sin(a)-p*14,8*(1-p),color)
    }
   }
   c.restore()
  }
 }
}

export function paintAttacks(b:C,c:C,view:Street,f:Encounter,m:LaneMotion,x:number,gap:number){
 if(f.retry)return
 const {g,strike}=f,{casts,burstAt}=g.signature
 const {height,floor,scale}=view
 const down=(f.stage.boss?40:33)*scale
 const stretch=Math.min(.85,scale*.49)
 for(const ctx of [b,c]){
  ctx.save();ctx.setTransform(2,0,0,640/height,0,0)
  ctx.translate(x,floor-down);ctx.lineJoin=ctx.lineCap='round'
 }
 fieldTools(b,c,f,down,Math.min(1.22,scale),gap,m.reduced)
 paintMoves(b,c,f,down,scale,gap,m.reduced)
 for(let j=0;j<casts.length;j++){
  const e=casts[j],age=g.t-e.born
  // Only the strongest of simultaneous same-tool strokes needs an outline.
  if(e.kind!=='paint'&&e.born===burstAt&&
     casts.some((other,k)=>k>j&&other.born===e.born&&other.kind===e.kind))continue
  if(e.kind==='smash'||e.kind==='stroke'){
   const brush=e.kind==='stroke',same=strike?.at===e.born
   const reach=same?strike.target-e.x:brush?146:101
   sweep(b,c,e,age,brush?Math.min(reach,91*scale-gap):reach,same&&strike.reverse,scale,m.reduced)
  }else if(e.kind==='paint')paintHit(b,c,e,age,stretch,m.reduced)
  else chord(b,c,e,age,e.full||g.hero===2&&burstAt===e.born,down,Math.min(1.3,scale),m.reduced,gap)
 }
 for(const p of g.shots){
  const px=p.x-g.x
  // Hide the part of a paint shot that is still inside the brush.
  if(p.ink!==undefined&&px<Math.min(70,48*scale))continue
  paintShot(c,p.x-gap*clamp(1-px/f.reach),p.y*stretch,p.a,p.ink??2,m.reduced)
 }
 b.restore();c.restore()
}

// Area tools and learned skills share the street perspective with the three signatures.
function marker(c:C,x:number,y:number,w:number,h:number,color:string){
 c.beginPath();c.roundRect(x,y,w,h,5)
 c.fillStyle=color;c.fill()
 c.lineWidth=3;c.strokeStyle=dark;c.stroke()
}
function minePad(c:C,x:number,y:number,scale:number){
 c.save();c.translate(x,y);c.scale(scale,scale)
 marker(c,-25,-16,50,21,'#73ce27')
 for(let i=-1;i<=1;i++){
  ellipse(c,i*15,-10,6.5,6.5,'#dfef21')
  ellipse(c,i*15-1,-12,3,2,white)
 }
 c.restore()
}
function fieldTools(b:C,c:C,f:Encounter,down:number,scale:number,gap:number,reduced:boolean){
 const {g}=f
 const project=(x:number)=>x-gap*clamp(1-(x-g.x)/f.reach)
 for(const z of g.zones){
  const wash=z.kind===3,mine=z.kind===4
  const color=wash?'#c88dff':mine?'#baff60':'#ffb239'
  const x=mine?z.x-gap*.4:z.x
  const radius=Math.min(160,z.r)
  const t=reduced?0:g.t
  const rank=g.levels[z.kind]
  ellipse(b,x,down-4,radius,radius*.148,color+'41')
  ellipse(b,x,down-4,radius,radius*.148,color,3.5)
  if(rank>=3&&!reduced)for(let j=0;j<(rank>=5?8:4);j++){
   const a=t*3+j*tau/(rank>=5?8:4)
   star(b,x+Math.cos(a)*radius,down-4+Math.sin(a)*radius*.148,7,color)
  }
  c.save()
  if(wash){
   for(let j=0;j<4;j++){
    const a=t*9+j*tau/4
    const dx=Math.cos(a)*radius*.72
    const y=down-12+Math.sin(a)*14
    b.beginPath();b.ellipse(x,y,radius*.75,13,.07,a,a+1.5)
    b.lineWidth=5;b.strokeStyle=j%2?color:'#71f6ff';b.stroke()
    ellipse(b,x+dx,y-17,7,7,'#66e8ffa6')
    ellipse(b,x+dx-2,y-19,3,3,'white')
   }
   c.translate(x-radius*.39,down-17);c.scale(scale,scale);c.rotate(Math.sin(t*14)*.15)
   marker(c,-18,-22,36,41,'#8aeaff')
   marker(c,-12,-17,11,4,white)
   ellipse(c,11,-15,3,3,'#ff52a3')
   ellipse(c,0,4,12,12,'#5a5add')
   ellipse(c,0,4,12,12,white,2)
   c.rotate(t*9)
   ellipse(c,-4,4,5,4,'#ffa4eb')
   ellipse(c,4,3,5,4,'#e7fdff')
  }else if(mine){
   minePad(c,x,down-6,scale)
  }else{
   const u=clamp(z.time/.6)
   const fall=reduced?27:16+Math.pow(u,.7)*95*scale
   const y=down-fall
   if(!reduced)for(let i=-1;i<=1;i++)line(b,x+i*12,y-40,x+i*12,y,color,5)
   c.translate(x,y)
   c.scale(scale,scale);c.rotate(reduced?0:u*2-.18)
   marker(c,-22,-16,44,35,'#f04d54')
   marker(c,-21,-18,42,31,'#ffad48')
   ellipse(c,-6,-3,12,12,white)
   ellipse(c,-7,-4,6,6,'#ffb410')
   for(let i=-1;i<=1;i++)ellipse(c,11,i*7-3,6,3.5,i?'#db4244':'#64be29')
  }
  c.restore()
 }
 for(const p of g.fx){
  const tint='#'+p.c.toString(16).padStart(6,'0')
  if(p.blast){
   const u=clamp(1-p.life/.23),r=Math.min(p.w,149)*(reduced ? .78:.36+.64*u)
   const x=p.tool===4?p.x-gap*.4:project(p.x)
   // The mine may already have gone off before the next paint. Keep its pad and
   // flying bubbles attached to the detonation rather than the short-lived zone.
   if(p.tool===4){
    c.save();c.globalAlpha=clamp((1-u)*2)
    minePad(c,x,down-6,scale*(reduced?1:1-u*.48))
    if(!reduced)for(let j=-1;j<=1;j++){
     const px=x+j*(15+u*36),py=down-18-(j?40:61)*u
     ellipse(c,px,py,8,8,tint,3);ellipse(c,px-2,py-3,3,2,white)
    }
    c.restore()
   }
   b.save();b.globalAlpha=1-u
   ellipse(b,x,down-7,r,r*.2,tint,5)
   if(!reduced){
    glow(b,x,5,r*.62,tint)
    for(let j=0;j<8;j++){
     const a=j*tau/8,dx=Math.cos(a)*r*.72,dy=Math.sin(a)*r*.37
     line(b,x+dx*.46,dy*.46,x+dx,dy,tint,5)
     star(b,x+dx,dy,10*(1-u),tint)
    }
   }
   b.restore()
  }else if(p.w>4){
   const dx=Math.cos(p.a)*p.w/2,dy=Math.sin(p.a)*p.w/2
   const start=project(p.x-dx),end=project(p.x+dx)
   const sy=(p.y-dy)*.62,ey=(p.y+dy)*.62
   b.save();b.globalAlpha=clamp(p.life*11)
   b.beginPath();b.moveTo(start,sy)
   b.lineTo(start+(end-start)*.43,sy-11);b.lineTo(start+(end-start)*.62,ey+8)
   b.lineTo(end,ey)
   b.lineWidth=7;b.strokeStyle=tint;b.stroke()
   b.lineWidth=2;b.strokeStyle=white;b.stroke();b.restore()
  }
 }
 for(let i=0;i<g.circuit.count;i++){
  const p=g.circuit.point(i),x=p.x-gap,y=p.y*.59
  if(g.hero===0)key(c,x,y,.7,.14)
  else if(g.hero===1)glyph(c,drop,x,y,.85,ink[i%3],-1.3,4)
  else glyph(c,note,x,y,1,notes[i%3],.17,3)
 }
}

// Keep the impact itself and the bar above each enemy visible. Reserve separate
// rows for delayed paint hits and echoes rather than stamping them atop one another.
export function paintDamage(c:C,f:Encounter,view:Street,x:number,reduced:boolean){
 if(f.retry||!f.numbers.length)return
 const {height,floor,scale}=view
 const size=Math.min(31,Math.max(23,scale*17))
 const rows:{left:number,right:number,y:number}[]=[]
 c.save();c.setTransform(2,0,0,640/height,0,0)
 c.font=size+'px "Black Han Sans", sans-serif';c.textAlign='center';c.lineJoin='round'
 for(let i=f.numbers.length-1;i>=0&&rows.length<(readability.simple?1:10);i--){
  const hit=f.numbers[i],age=.52-hit.life,str=String(Math.round(hit.value))
  if(str==='0')continue
  const half=Math.min(68,c.measureText(str).width/2)+5
  const px=Math.min(632-half,Math.max(8+half,x+hit.x+(f.stage.boss?54:41)*scale+half))
  let py=floor-(f.stage.boss?30:23)*scale-(reduced?0:age*57)
  for(const row of rows){
   if(px+half>row.left&&px-half<row.right&&Math.abs(py-row.y)<size)py=row.y-size
  }
  if(py<height*.39)continue
  rows.push({left:px-half,right:px+half,y:py})
  c.globalAlpha=clamp(hit.life*8)
  c.strokeStyle='#110b35';c.lineWidth=5
  c.strokeText(str,px,py,136)
  c.fillStyle=hit.ongoing?'#ff9e78':age<.08&&!reduced?'#fffde3':'#ffdf4d'
  c.fillText(str,px,py,136)
 }
 c.restore()
}
