import gear from '../data/gear.json'
import sets from '../data/sets.json'
import {variantArt} from '../domain/gearCatalog'

// These shapes live in the actor's local coordinates. Each sprite has its own
// pivot at the grip, hip, head, fist, collar, wrist, ankle or shoulder.
export const bounds=[
 [-19,-27,87,53],[-25,-32,50,46],[-46,-53,92,77],[-12,-13,23,24],
 [-14,-8,28,25],[-12,-10,24,22],[-22,-19,40,30],[-40,-41,66,76]
]
export const trims=['#ddd9f4','#86ff71','#6ad6ff','#df91ff','#ffc542','#ff5265','#3cfff0','#ff60dd','#ffe173']
const edge='#140e31',pale='#fff5d7',gold='#ffc039'
const badge=[
 'M-5 2Q-4 -2 -2 -3L-2 0L2 -7Q8 1 4 4Q0 7 -5 2Z',
 'M0 -6Q-7 1 -3 4Q0 7 3 4Q7 1 0 -6Z',
 'M0 -6L-5 1H-1L-2 6L5 -2H1L3 -6Z',
 'M0 5L-5 0C-8 -5 -2 -7 0 -3C2 -7 8 -5 5 0Z',
 'M-6 -4H6V4H-6ZM-3 -2V2H-1V-2ZM1 -2V2H3V-2Z',
 'M-3 -5L5 -6V1C4 5 -1 4 1 1L3 0V-3L-1 -2V4C-1 7 -7 6 -5 3L-3 2Z',
 'M-6 -5L1 0L-6 5V2L-3 0L-6 -2ZM0 3H6V5H0Z',
 'M-6 -2L-3 -5H3L6 -2L0 6ZM-3 -2L0 2L3 -2Z',
 'M0 -6L2 -2L6 -2L3 1L4 6L0 3L-4 6L-3 1L-6 -2L-2 -2Z'
]
const star='M0 -7L1.9 -1.9L6 0L1.8 1.8L0 7L-1.8 1.8L-6 0L-1.8 -1.8Z'
const crest=[
 '', 'M-4 0L0 3L4 0L4 3L0 6L-4 3Z','M0 -7L5 0L0 7L-5 0Z',
 'M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z','M-7 -5L-3 -1L0 -7L3 -1L7 -5L5 4H-5Z',
 'M-5 3L-7 -5L-2 -2L0 -8L2 -2L7 -5L5 3L0 7Z',
 'M-6 0L-3 -6H3L6 0L3 6H-3Z','M-7 -4L-3 -3L0 -8L3 -3L7 -4L4 1L6 6L0 4L-6 6L-4 1Z',
 'M0 -8L2 -3L7 -6L5 0L8 2L3 3L0 8L-3 3L-8 2L-5 0L-7 -6L-2 -3Z'
]
// A stitched stripe, a folded tab, a crystal, forked fins, gilded wings,
// flames, a split prism, a double pennant, then feathered wings.
const fins=[
 'M0 0L5 -2L6 2L1 3Z','M0 0L7 -4L6 2L0 4Z','M0 1L8 -7L8 0L2 4Z',
 'M0 0L10 -9L8 -2L12 -3L7 3L0 5Z','M0 0L13 -8Q14 -2 8 0L11 1Q8 5 1 5Z',
 'M0 2L0 -4L6 -2L11 -12L10 -4L15 -6L9 4L2 5Z',
 'M2 -2L12 -12L9 -3ZM2 1L16 -5L11 1L5 4ZM1 6L12 4L7 8Z',
 'M0 3L4 -4L7 -1L11 -15L14 -11L12 -4L17 -9L14 1L6 5L15 4L8 9Z',
 'M0 -1Q8 -2 18 -14Q22 -6 12 -1L18 -3Q18 3 9 4L14 5Q12 10 2 7Z'
]
type C=CanvasRenderingContext2D
export function drawWear(c:C,id:number,r:number,part:number){
 const item=gear[id],set=item.set,{main,shade,trim}=sets[set],rare=variantArt(id),rank=trims[r]
 const accent=r===0?trim:rank
 const light=r===8?'#fff8af':r===6?'#c9ffff':r===7?'#ffcef8':pale
 const dark=r===8?'#a34d16':r===6?'#157b95':r===7?'#65348e':shade
 c.lineJoin='round';c.lineCap='round'
 function fill(f:string,w=1.6,stroke=edge){
  if(f){c.fillStyle=f;c.fill('evenodd')}
  if(w){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
 }
 function p(d:string,f:string,w=1.6,stroke=edge){
  const shape=new Path2D(d)
  if(f){c.fillStyle=f;c.fill(shape,'evenodd')}
  if(w){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(shape)}
 }
 function box(x:number,y:number,w:number,h:number,rad:number,f:string,line=1.6){
  c.beginPath();c.roundRect(x,y,w,h,rad);fill(f,line)
 }
 function dot(x:number,y:number,w:number,h:number,f:string,line=1.6){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);fill(f,line)
 }
 function at(x:number,y:number,k:number,d:number,angle:number,fn:()=>void){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k*d,k);fn();c.restore()
 }
 function logo(x:number,y:number,k:number,f=trim){at(x,y,k,1,0,()=>p(badge[set],f,1.55))}
 function jewel(x:number,y:number,k:number){
  if(!r)return
  at(x,y,k,1,0,()=>{
   p(crest[r],accent,1.8)
   if(r>=2)p('M0 -4L1 0L-2 1Z',light,0)
   if(r>=5)dot(0,0,2.4,2.4,r===8?'#55f7ff':light,.85)
  })
 }
 function fin(x:number,y:number,k:number,d=1,a=0){
  at(x,y,k,d,a,()=>{
   p(fins[r],accent,1.8)
   if(r>=3)p(r===8?'M2 1Q10 -1 17 -10Q16 -4 9 -2L13 -1L7 1Z':'M2 1L9 -5L6 0Z',light,0)
   if(r===7||r===8)p('M2 3L9 4L5 6Z',r===8?'#6fffff':pale,0)
  })
 }
 function spark(x:number,y:number,k:number){at(x,y,k,1,0,()=>p(star,light,1.5,accent))}
 function head(){
  // The hairline stays clear of the eyes. Headphones, caps, bows and
  // hairbands enclose the head instead of perching a miniature hat on it.
  if(set===0||set===2){
   p('M-26 2Q-31 -26 1 -26Q30 -26 26 2L22 2Q23 -21 0 -20Q-25 -20 -22 2Z',shade,2.3)
   p('M-22 -14Q-6 -30 15 -21','',2.3,main)
   for(const d of [-1,1])at(23*d,1,1,d,-.1*d,()=>{
    if(set===2)p('M1 -6L10 -15L8 -6L12 -7L5 2Z',trim)
    else p('M3 -7L9 -17L10 -9L14 -12L8 -2Z',main)
    box(-4,-9,10,19,4,shade,2.3)
    box(-2,-7,9,15,4,main,1.6)
    box(0,-5,6,11,2,edge,.8)
    logo(3,0,.69,rare?'#ff83ef':trim)
   })
   if(!set)p('M-23 8Q-21 16 -11 16','',2.8)
   if(rare)for(let i=-2;i<=2;i++)box(i*6-2.6,-40+Math.abs(i)*3,5,12-Math.abs(i)*1.7,1,'#fa7afe')
  }else if(set===1||set===4||set===5){
   if(set===4)for(const d of [-1,1]){p('M'+(d*10)+' -22l'+(d*3)+' -11','',2.6);dot(d*13,-34,3,3,trim)}
   p(set===1?'M-22 -9Q-35 -20 -22 -28Q-13 -35 10 -30Q28 -26 22 -11L17 -8L-17 -5Z':
    set===5?'M-19 -7L-25 -22Q-24 -28 -2 -30Q20 -31 25 -25L20 -9Z':
    'M-23 -8Q-20 -31 0 -31Q21 -29 22 -9Z',main,2.4)
   p('M-21 -15Q-16 -27 -3 -28L-11 -25Q-15 -22 -16 -16Z',pale,0)
   p('M-21 -11Q-1 -17 21 -13L20 -8Q1 -11 -21 -5Z',shade,1.9)
   if(set!==1)p('M-12 -9Q12 -14 26 -10Q32 -6 22 -5L1 -5Z',shade,1.9)
   if(set===1){
    p('M-18 -17L-9 -32L-8 -25L-15 -14Z',gold)
    dot(-12,-33,3,2.4,main)
   }
   if(set===4)box(-10,-25,20,12,4,edge)
   logo(set===1?-13:set===4?0:-5,set===4?-19:-15,1.2)
   if(set===5)for(const d of [-1,1])at(d*14,-13,.9,d,0,()=>p(fins[4],pale))
  }else if(set===7){
   p('M-22 -10L-24 -21L-11 -16L-9 -25L0 -18L10 -26L12 -16L23 -22L20 -10Q3 -15 -22 -7Z',gold,2)
   logo(0,-18,2.1,main);logo(-14,-14,.9,shade);logo(15,-16,.9,shade)
  }else{
   if(set===6)p('M-17 -13Q-38 -17 -38 -3L-27 -6L-35 5L-14 -6Z',shade)
   p('M-23 -12Q-5 -24 22 -16L24 -8Q2 -12 -23 -3Z',main,2)
   p('M-22 -5Q1 -13 23 -10','',2,shade)
   if(set===6){box(-10,-18,22,10,2,'#d2defe');box(-7,-17,16,8,1,shade,0);logo(1,-13,.8,main)}
   if(set===3)p('M-10 -10Q10 -18 25 -12L31 -8Q25 -6 5 -6Z',main,1.9)
   if(set!==6){
    p('M-12 -13Q-27 -31 -28 -13L-25 -8L-15 -10Q-10 -1 -6 -7L-2 -17Q-6 -23 -12 -13Z',set===3?trim:main,1.7)
    logo(-14,-13,1.1,set===3?main:trim)
   }
  }
  if(r===1)p('M-9 -23Q0 -26 10 -23','',2.6,accent)
  if(r>=2)for(const d of [-1,1])fin(d*19,-13,.97,d,-d*.11)
  if(r>=3)jewel(set===1?10:0,-25,r===8?1.54:1.19)
  if(r===6||r===8){
   c.save();c.translate(0,-39);c.rotate(-.12)
   dot(0,0,19,4,'',4.3);c.lineWidth=2.6;c.strokeStyle=accent;c.stroke()
   c.lineWidth=.85;c.strokeStyle=light;c.stroke();c.restore()
   spark(-14,-39,.86)
  }
  if(r===7||r===8)for(const d of [-1,1])spark(27*d,-28,1)
 }

 function coat(){
  if(rare||set===7)p('M-11 -23Q-20 -12 -22 9L-5 5L1 9L16 5L20 11Q19 -9 12 -22Z',shade,2)
  if(r>=2)for(const d of [-1,1])fin(9*d,-18,.62,d)
  if(r>=4)p('M-14 -5L-21 9L-10 5L-5 10L0 2L7 9L11 4L18 7L13 -6Z',dark,2)
  p('M-14 -21Q-6 -26 12 -22L15 1Q1 5 -15 1Z',main,2.2)
  p('M-7 -23L8 -22L4 -1H-3Z',set===5||set===6?shade:pale,1.6)
  if(set===3||set===1){
   p('M-9 -21H-5L-4 -14H6L7 -22H10L11 0H-10Z',set===1?pale:main)
   box(-6,-12,13,8,2,main,1.25)
   dot(-7,-18,1.6,1.6,gold,1);dot(8,-18,1.6,1.6,gold,1)
  }else if(set===4||set===6){
   p('M-15 -22Q-9 -30 -1 -20Q9 -29 15 -20L3 -12L0 -18L-5 -12Z',shade,1.7)
   box(-10,-9,20,7,2,shade)
   for(const d of [-1,1])p('M'+4*d+' -17l'+d+' 6','',1.6,pale)
  }else if(set===5){
   for(const y of [-16,-11,-6]){box(-7,y,14,1.4,.5,gold,.6);dot(-6,y,1.8,1.8,trim,.8)}
  }else{
   p('M-13 -21L-5 -24L0 -7L-12 -15L-8 -17ZM11 -22L7 -23L3 -7L12 -15L9 -16Z',shade,1.4)
   if(set===8)for(let i=0;i<3;i++)box(-11,-10+i*3,3,3,0,i%2?pale:edge,0)
  }
  box(-14,-3,28,5,1,shade,1.8)
  box(-4,-3,8,5,1,accent,.95)
  if(r>=1)for(const d of [-1,1])p('M'+12*d+' -17L'+13*d+' -5','',r>=4?2.6:1.5,accent)
  if(r>=5)p('M-9 -1L0 5L9 -1','',2.1,accent)
  logo(set===3?0:7,-9,.82);jewel(0,1,.77)
 }
 function pack(){
  if(rare||r>=3)fin(-12,-8,rare?1.14:1.04,-1,.22)
  if(r>=6)fin(-9,4,.92,-1,.24)
  if(set===1||set===7||set===8){
   for(const i of [-1,1])at(i*4,-15,1,1,i*.27,()=>{
    box(-2,-14,4,17,1.5,'#efa24d')
    if(set!==8){box(-2.7,-14,5,5,1,gold);dot(0,-17,3,5,i>0?main:'#ff537e')}
   })
  }
  if(set===2||set===6)at(-6,-10,1,1,-.21,()=>{box(-4,-24,9,27,3,main);box(-4,-21,8,3,1,shade,0)})
  if(set===4){
   box(-9,-28,3,13,1,shade)
   dot(-7,-28,12,2.6,trim)
   dot(-7,-28,3,4,main)
  }
  const round=rare&&set===3||set===8
  box(-12,-18,23,33,round?10:6,shade,2.2)
  box(-16,-15,22,29,round?9:4,main,2.1)
  box(-16,-14,21,11,3,shade)
  box(-15,0,20,11,3,dark,1.4)
  if(set===5||set===8||set===2){dot(-6,2,8,8,shade);dot(-6,2,5,5,edge);logo(-6,2,.7,accent)}
  else logo(-6,-8,1.01)
  if(r||rare){box(-16,-5,20,3,1,accent,.9);jewel(-6,-4,.82)}
  if(r>=4||rare)p('M-16 8L-9 13L-2 9','',2.1,accent)
  if(r>=7)spark(-19,-12,.82)
 }
 function shoe(){
  if(set===3){dot(-5,5,3.4,3.4,trim);dot(7,5,3.4,3.4,trim)}
  if(r||set===5||rare)fin(-6,-4,rare?.78:.66,-1,.2)
  p('M-8 3L-8 -8L2 -7L6 -3Q14 -3 13 4L10 6H-6Z',main,2.4)
  p('M-7 1L-1 2Q3 -1 7 0Q10 -2 13 0V4H-7Z',pale,1.25)
  box(-8,-8,10,3,1,shade,1)
  p('M1 -5L6 -4M2 -3L7 -2','',1.55,trim)
  p('M-7 4H12','',r>=4?2.4:1.7,accent)
  if(rare)p('M-9 1L-20 2L-17 -1L-20 -3L-10 -3Z',gold,1.2)
  jewel(-4,-3,.64)
 }
 function glove(){
  if(r>=1||rare)fin(-3,-3,.39,-1)
  box(-7,-6,13,13,5,shade,1.9)
  box(-5,-6,10,11,4,main,1.3)
  for(let i=0;i<3;i++)box(1,-4+i*3,5.4,3.6,1.7,rare?['#5ff8ff',trim,'#f66dcd'][i]:trim,1)
  box(-3,-6,7,4,2,main,1)
  if(r)jewel(-2,-.2,.68)
  else logo(-2,0,.59)
 }
 function necklace(){
  p('M-10 -3Q-8 2 0 6Q9 2 10 -3','',3.5)
  p('M-10 -3Q-8 2 0 6Q9 2 10 -3','',1.8,rare?gold:accent)
  if(r>=2||rare)for(const d of [-1,1])fin(4*d,6,.47,d,-d*.15)
  dot(0,6,5.7,5.7,main,1.6)
  if(r)jewel(0,6,.8)
  else logo(0,6,.73)
 }
 function watch(){
  if(r>=1)fin(-2,-1,.43,-1)
  box(-5,-6,10,12,2,shade,1.85)
  box(-4,-5,8,10,2,main,1.2)
  if(rare||set===1||set===8)dot(0,0,5,5,edge,1.25)
  else box(-4,-4,8,8,1.8,edge,.8)
  if(r)jewel(0,0,.66)
  else logo(0,0,.51)
 }
 function tool(){
  // The equip is an attachment. The hand and silhouette always retain the
  // hero's own keyboard, paintbrush or guitar.
  if(part===0){
   box(-4,7,54,4,1.6,shade,1)
   box(10,2,26,5,1.3,main,1)
   box(39,-7,9,9,1,main,1.2)
   logo(44,-3,.6)
   if(r>0)box(-3,-11,53,2.5,1,accent,1)
   if(r>=3||rare)fin(48,-5,.78)
   jewel(24,5,.67)
   if(rare)fin(49,8,.55,1,.35)
  }else if(part===1){
   box(6,-3,19,6,1.3,shade,1.1);box(22,-6,12,12,2.4,main,1.5)
   for(const i of [8,18,23])box(i,-3.5,2,7,.6,accent,.55)
   if(r>=1||rare)for(const d of [-1,1])fin(25,d*4,.61,-1,-d*.66)
   p('M37 -4Q44 -10 51 1L46 0Q43 6 39 3L42 -2Z',main,.65)
   if(rare){
    // A variant ferrule fans out like two paint streaks around the nib.
    p('M30 -4Q34 -15 44 -12L39 -9L45 -8L34 -2ZM31 4Q39 14 45 9L40 8L46 5L34 2Z',gold,1.25)
    p('M33 -4L39 -10L38 -6ZM33 4L40 7L37 4Z',light,0)
    logo(12,0,.55)
   }
   if(r)jewel(28,0,.8)
   else logo(28,0,.7)
  }else{
   p('M-10 -15L4 -8L13 -10L11 -3H1L-2 -5L-6 -2ZM-11 14L-2 1L6 4L13 3L16 11L3 8Z',main,1.2)
   p('M38 -4L49 -5L48 2L39 4Z',main,1.16)
   if(r>=1||rare)fin(44,-1,.76)
   if(rare){
    // Matching metal pickguard and lower wing on the guitar headstock.
    fin(46,2,.58,1,.95)
    p('M-10 -13L3 -6L10 -9L6 -3H1L-3 -6L-8 -5Z',gold,1.1)
    p('M-9 11L-1 4L4 6L-3 7Z',light,.9)
   }
   jewel(43,0,.67)
   p('M-9 13L2 7L14 11','',1.75,accent)
   logo(4,7,.62)
  }
 }
 ;[tool,coat,head,glove,necklace,watch,shoe,pack][item.slot]()
}

// Legacy per-slot art export utility. The active character rig uses complete costumes.
export type WearImage={surface:HTMLCanvasElement,bounds:number[]}
const cache=new Map<string,WearImage>()
export function wearImage(id:number,rank:number,part:number){
 const slot=gear[id].slot
 const key=[id,rank,slot===0?part:0].join('/')
 const existing=cache.get(key)
 if(existing)return existing
 const rect=bounds[slot]
 const [x,y,w,h]=rect
 const surface=document.createElement('canvas'),k=4
 surface.width=w*k;surface.height=h*k
 const c=surface.getContext('2d')!
 c.scale(k,k);c.translate(-x,-y)
 drawWear(c,id,rank,part)
 const image={surface,bounds:rect}
 if(cache.size>=72)cache.delete(cache.keys().next().value!)
 cache.set(key,image)
 return image
}
