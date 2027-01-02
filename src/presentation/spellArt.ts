import {fraction,head,type Pulse,type Motif} from '../domain/spells'
import {commonSkills} from '../domain/sharedSkills'
import {elements} from './kitGlyphs'
type Stamp=(op:(c:CanvasRenderingContext2D)=>void)=>number
type Draw=(id:number,x:number,y:number,w:number,h?:number,color?:number,r?:number,a?:number)=>void
type Paint={
 aura:number,cut:number,shard:number,fork:number,star:number,halo:number,
 dial:number,sigil:number,vortex:number,spark:number,emblems:number[]
 symbol:(id:number,evolved:boolean)=>number
 burst:(x:number,y:number,r:number,phase:number,alpha:number,color:number,count:number,base:number,blit?:Draw)=>void
}
const fieldArt=new Map(commonSkills.map(m=>[m.stat,{tier:m.tier,color:parseInt(m.color.slice(1),16),link:parseInt(commonSkills[m.link.target].color.slice(1),16)}]))
const palette=elements.map(c=>parseInt(c.slice(1),16))
const bright=[0xffe98f,0xf2ffff,0xf7ff90,0xffbfff,0xfffece,0xbdfff7]
const white=0xffffff,tau=2*Math.PI
// Shared, immutable masks. A long-lived cast costs the same textures as a single spark.
export function spellPainter(stamp:Stamp,render:Draw,kit:Paint){
 const {aura,star,cut,fork,shard,halo,dial,vortex,sigil,spark,emblems,symbol,burst}=kit
 const glyph=(d:string)=>stamp(c=>{const path=new Path2D(d);c.strokeStyle='#131335';c.lineWidth=18;c.stroke(path);c.fill(path)})
 const key=stamp(c=>{
  c.strokeStyle='#131331';c.lineWidth=21
  c.beginPath();c.roundRect(-97,-83,194,178,33);c.stroke();c.fill()
  c.fillStyle='#241848';c.fillRect(-82,61,164,13)
  c.fill(new Path2D('M28 -56H59V9H-12V38L-67 -4 -12 -46V-21H28Z'))
  c.fillStyle='#fff';c.fillRect(-58,-64,37,6)
 })
 const notes=glyph('M-38 15V-76L90 -101V29C92 75 2 85 11 43Q21 15 61 20V-50L-13 -33V47Q-16 83 -58 85Q-107 86 -94 43Q-81 11 -38 15Z')
 const ink=glyph('M-120 8Q-71 3 5 -49C118 -112 142 55 47 66C-19 73 -19 37 -120 8Z')
 const heart=glyph('M0 98Q-162 -22 -85 -75Q-46 -110 0 -64Q43 -110 85 -75Q161 -22 0 98Z')
 const lightning=glyph('M0 -108H85L22 -8H80L-71 114 -18 24H-83Z')
 const flame=glyph('M5 -112Q97 -57 70 52L108 -9Q124 91 6 101Q-146 60 -65 -46L-49 8Q-12 -10 5 -112Z')
 const crystal=glyph('M-111 0L-28 -44 96 -11 116 0 96 11 -28 44Z')
 const slash=stamp(c=>{
  c.fill(new Path2D('M-16 -116C126 -70 138 42 29 112Q107 41 77 -20L78 -2Q73 -62 -16 -116Z'))
  c.fill(new Path2D('M-10 -89Q76 -54 62 22Q60 -34 -10 -89Z M77 78Q124 -3 66 -82Q144 6 77 78Z'))
 })
 const pentagram=stamp(c=>{
  c.lineWidth=4;c.beginPath()
  for(let i=0;i<=5;i++){
   const th=i*tau*.4-Math.PI/2
   c.lineTo(109*Math.cos(th),109*Math.sin(th))
  }
  c.stroke()
  for(let i=0;i<5;i++){c.rotate(tau/5);c.fillRect(-6,-114,12,12)}
 })
 const staff=stamp(c=>{
  for(const y of [-49,-17,16,49]){
   c.lineWidth=5;c.beginPath();c.moveTo(-124,y)
   c.bezierCurveTo(-39,y+66,44,y-66,124,y);c.stroke()
  }
 })
 const split=stamp(c=>{
  c.fill(new Path2D('M-128 12L-36 -18L-56 -3 68 -35 45 -21 125 0 23 21 49 6 -48 31 -36 17Z'))
  c.fillRect(-93,-28,45,6);c.fillRect(11,33,72,7);c.fillRect(64,-44,29,6)
 })
 const popup=stamp(c=>{
  c.beginPath();c.roundRect(-104,-82,208,164,20);c.fill()
  c.fillStyle='#302046';c.fillRect(-91,-45,182,111)
  c.fillStyle='#fff';c.fillRect(-78,-71,20,12)
  c.fill(new Path2D('M-39 -16 -23 -31 0 -8 23 -31 39 -16 16 7 39 30 23 45 0 22 -23 45 -39 30 -16 7Z'))
 })
 const shield=glyph('M0 -107 96 -77 82 26Q49 78 0 108Q-48 78 -82 26L-96 -77Z M-12 -71 -48 10H-9L-23 66 48 -11H7L34 -71Z')
 const pointer=glyph('M-74 -101 95 2 24 14 66 84 22 107 -16 32 -73 89Z')
 const meteor=glyph('M-98 12 -16 -78 -22 -32 103 -107 67 31 41 14 9 84 -63 98 -95 65Z M-22 -9 -39 20 -72 21 -47 44 -54 73 -24 58 5 69 -2 38 22 16 -11 13Z')
 const clock=glyph('M0 -102A102 102 0 1 0 0 102A102 102 0 1 0 0 -102Z M0 -77A77 77 0 1 1 0 77A77 77 0 1 1 0 -77Z M-9 -61H12V-6L55 23 39 39 -9 9Z')
 const prism=glyph('M-113 83 0 -98 113 83Z M-63 54 62 54 0 -48Z')
 const crown=glyph('M-103 -56 -50 -16 0 -84 50 -16 103 -56 71 39 -71 39Z M-64 53H64V74H-64Z M0 -32 -18 0 0 22 18 0Z')
 const mine=glyph('M-104 -21H-81L-68 -52 -83 -68 -64 -87 -44 -71 -16 -84 -14 -106 14 -106 14 -84 44 -71 64 -87 83 -68 68 -52 81 -21 104 -21 104 21 81 21 54 77 -54 77 -81 21 -104 21Z M0 -47A44 44 0 1 0 0 41A44 44 0 1 0 0 -47Z')
 // One small crest per cast. Never stamp a tier flourish on every projectile.
 function flourish(draw:Draw,tier:string,x:number,y:number,r:number,v:number,alpha:number,strong:boolean){
  if(tier==='R')return
  const gold=tier==='L',stars=gold?5:tier==='SSR'?3:2
  const accent=gold?0xffd561:tier==='SSR'?0xe1a6ff:0x86ddff
  const size=(strong?1.12:.88)*Math.min(96,Math.max(42,r))
  if(stars>2)draw(gold?sigil:dial,x,y,size*1.69,size*1.69,accent,-v*1.4,alpha*.71)
  if(gold&&strong)draw(crown,x,y-size*.82,39,34,0xffed93,-.12,alpha*.96)
  for(let i=0;i<stars;i++){
   const phi=(i/stars+.04)*tau+v*.66,d=size*(.58+v*.47),w=(strong?20:13)*(1-v*.36)
   draw(stars>2?star:shard,x+d*Math.cos(phi),y+d*Math.sin(phi),w,w*(gold?1.62:1.25),i%2?white:accent,phi+.7,alpha)
  }
 }
 function badge(m:Motif,shape:string){
  if(shape==='popup'&&m==='flame')return popup
  if(shape==='mirrorguard'&&m==='disc')return shield
  if(shape==='cursorbolt'||shape==='pixelsky'&&m==='key')return pointer
  if(shape==='pixelsky'||shape==='frostcache'&&m==='rocket')return meteor
  if(shape==='timestop'&&m==='frost')return clock
  if(shape==='prismbeam'&&m==='blade')return prism
  if(shape==='bitmine'&&m==='rocket')return mine
  switch(m){
   case 'key':return key
   case 'note':return notes
   case 'ink':return ink
   case 'flame':return flame
   case 'frost':return sigil
   case 'heart':return heart
   case 'void':return vortex
   case 'drone':return symbol(4,true)
   case 'rocket':return symbol(5,true)
   case 'disc':return symbol(12,true)
   case 'arc':return lightning
   default:return crystal
  }
 }
 function paint(p:Pulse,t:number,opacity:number,low:boolean,load:number,draw=render){
  const age=t-p.born
  if(age<0||age>=p.life)return
  const {motion,motif:m,passive:k,x,y,r,a}=p
  const art=p.cast.skillLevel?fieldArt.get(p.shape):undefined
  const base=!!art&&p.cast.branch<0,starter=base&&p.cast.skillLevel===1
  const u=fraction(p,t),v=age/p.life,c=art?.color??palette[k],hi=art&&p.cast.branch===2?art.link:art?.tier==='L'?0xffe88c:bright[k]
  const ray=m==='arc',disc=m==='disc',note=m==='note',keys=m==='key'
  const impact=motion==='impact',sweep=motion==='sweep'
  const quiet=low||load>19||opacity<.65||starter
  const alpha=opacity*(starter?.81:1)*(low?.61:1)*Math.min(1,1.66*(1-v))*(load>13?.78:1)
  const primary=p.cast.parts[0]===p
  if(art&&primary&&!low&&load<=19&&opacity>=.65){
   const spot=motion==='flight'||motion==='spin'?head(p,u):motion==='ray'?head(p,.66):p
   flourish(draw,art.tier,spot.x,spot.y,impact||motion==='wave'||motion==='pull'?r*.78:55,v,alpha,!base||p.cast.skillLevel===3)
  }
  const tint=m==='ink'&&k===4?[0xff68c4,0x43f5ff,0xffdb46][p.cast.parts.indexOf(p)%3]:c
  if(motion==='flight'||motion==='ray'||motion==='spin'||sweep){
   const tail=motion==='ray'||sweep?{x,y}:head(p,Math.max(0,u-(motion==='spin'?.16:.74)))
   const tip=head(p,u)
   const angle=motion==='ray'?a:Math.atan2(tip.y-tail.y,tip.x-tail.x)
   const len=Math.hypot(tip.x-tail.x,tip.y-tail.y)
   const midX=(tip.x+tail.x)/2,midY=(tip.y+tail.y)/2
   const w=Math.min(94,p.width*(starter?1.28:base?1.56:1.95))
   if(sweep){
    const spin=a+p.spin*u-Math.sign(p.spin)*.71
    draw(slash,x,y,2.32*r,2.32*r,c,spin,alpha*.63)
    draw(slash,x,y,2.24*r,2.24*r,hi,spin+.14,alpha*.5)
   }else if(len>5){
    const id=ray?fork:note?staff:keys||m==='blade'?split:cut
    if(!quiet)draw(id,midX,midY,len,w*1.85,tint,angle,alpha*.32)
    draw(id,midX,midY,len,w,tint,angle,alpha*.91)
    draw(id,midX,midY,len,w*(note?.8:.36),hi,angle,alpha*.87)
    if(ray&&!quiet)draw(fork,midX,midY,len*.82,w*1.4,white,angle+Math.PI,alpha*.42)
   }
   if(motion==='ray'&&(keys||note||p.shape==='wall')){
    const n=art?1:keys?5:3
    for(let i=0;i<n;i++){
     const s=(i+.5)/n,px=x+(tip.x-x)*s,py=y+(tip.y-y)*s
     const size=(keys&&!art?51:38)*(1-.42*v)
     if(k===1)draw(shard,px,py,size*2.4,size*1.55,i%2?c:hi,a+Math.PI/2,alpha)
     draw(badge(m,p.shape),px,py,size,size,i%2?c:hi,.1*Math.sin(i+v*6),alpha)
    }
    return
   }
   const size=(disc?62:m==='rocket'?48:ray?35:sweep?41:m==='ink'?48:39)*(starter?.71:base?.89:1)
   const rot=disc?t*14:ray||keys||note?Math.sin(v*6)*.22:m==='rocket'?angle+Math.PI/4:angle
   if(!quiet){
    draw(aura,tip.x,tip.y,size*2.05,size*2.05,tint,0,alpha*.58)
    if((k===0||k===1)&&!ray)draw(k===1?sigil:emblems[0],tip.x,tip.y,size*1.58,size*1.58,tint,v*2,alpha)
   }
   if(p.shape==='prismbeam'||disc||m==='rocket'||m==='drone'||note||keys||m==='ink'||m==='heart'||m==='flame'||m==='frost'){
    const color=disc||m==='rocket'||m==='drone'?white:m==='ink'?tint:hi
    draw(badge(m,p.shape),tip.x,tip.y,size,size,color,rot,alpha)
   }else draw(ray?star:shard,tip.x,tip.y,ray?54:51,ray?54:30,hi,rot,alpha)
   if(!quiet&&primary)draw(star,tip.x+12,tip.y-11,25,37,white,angle,alpha)
   return
  }
  const pull=motion==='pull'
  const size=pull?r*(1-.61*u):impact?r*(1-(1-v)**3*.63):Math.max(9,r*u)
  const spin=low?0:(pull?u*3:v*.72),dia=size*2.31
  // The edge is the advancing damage front. No opaque discs over enemies.
  if(pull){
   draw(dial,x,y,dia,dia,c,-spin*.61,alpha*.62)
   draw(vortex,x,y,dia*.71,dia*.71,c,spin,alpha*.44)
   if(!quiet)draw(vortex,x,y,dia*.46,dia*.46,hi,spin+.31,alpha*.54)
  }else{
   draw(halo,x,y,dia,dia,c,spin,alpha*.93)
   if(!quiet)draw(impact?spark:dial,x,y,dia*.91,dia*.91,hi,-spin,alpha*.68)
   if(!quiet&&impact)draw(aura,x,y,dia,dia,c,0,alpha*.48)
  }
  if(!starter&&(!quiet||primary))draw(k===1?sigil:emblems[k],x,y,dia*.89,dia*.89,c,spin+.27,alpha*(pull?.43:.71))
  if(note&&primary)draw(pentagram,x,y,dia*.94,dia*.94,hi,-spin,alpha*.8)
  if(primary||size>78&&!quiet){
   const n=starter?1:base?2:note?5:m==='ink'?4:3
   for(let i=0;i<n;i++){
    const a=i*tau/n+spin*1.5,sz=Math.min(35,size*.48)*(1-v*.34)
    draw(badge(m,p.shape),x+size*Math.cos(a)*.83,y+size*Math.sin(a)*.83,sz,sz,i%2?c:hi,note||keys?.17:a,alpha)
   }
  }
  if(!quiet&&impact)burst(x,y,size*1.45,v,alpha,tint,7,a,draw)
  if(!quiet&&p.shape==='guard')draw(sigil,x,y,dia,dia,hi,-spin,alpha*.66)
  if(!quiet&&pull)draw(star,x,y,46+39*u,46+65*u,white,-spin*.78,alpha)
 }
 return paint
}
