import sheet from './crew-outfits.webp'
import shoesUrl from './crew-footwear.webp'
import faceUrl from './crew-expression.webp'
import weaponsUrl from './crew-tools.webp'
import type {Costume} from './wardrobe'

const [clothing,shoes,faces,weapons]=[sheet,shoesUrl,faceUrl,weaponsUrl].map(url=>{
 const image=new Image()
 image.src=url
 return image
})
export const pilotReady=Promise.all([clothing,shoes,faces,weapons].map(img=>img.decode()))
type C=CanvasRenderingContext2D
const ink='#170f28',cream='#fff7e4',white='#fffaff'
const shapes=new Map<string,Path2D>()
function shape(c:C,d:string,fill:string,width=0,edge=ink){
 let p=shapes.get(d)
 if(!p){p=new Path2D(d);shapes.set(d,p)}
 c.fillStyle=fill;c.fill(p)
 if(width){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
}
const twinkle='M0 -7L1.7 -1.7L5.5 0L1.7 1.7L0 7L-1.7 1.7L-5.5 0L-1.7 -1.7Z'
const petal='M0 1C-9 -5 -4 -11 0 -8C5 -12 9 -4 0 1'
const square='M-4 -5H4Q5 -5 5 -4V4Q5 5 4 5H-4Q-5 5 -5 4V-4Q-5 -5 -4 -5Z'
const note='M-3 -5L6 -7V3C5 8 -3 6 1 2Q2 1 4 1V-3L-1 -2V5C-3 10 -10 7 -6 4Q-5 3 -3 3Z'

// Render cloth behind the arms, in the same moving local axes as the waist.
// Keep the coat hem at the hip so the knees and feet retain their full stride.
export function coatBack(c:C,o:Costume,flutter:number){
 const {hero,rank,trim,light}=o
 if(!hero&&rank<2){
  shape(c,'M-8 -19Q-23 -22 -22 -7Q-22 4 -9 3Z',rank?'#223a64':'#068595',2)
  shape(c,'M-20 -14Q-18 -19 -13 -17L-14 -12Z',light)
  if(!rank){
   c.save();c.translate(-4,-18);c.rotate(flutter)
   shape(c,'M4 -2Q-15 1 -23 -5Q-32 -8 -39 1L-32 1L-30 8Q-23 4 -17 6Q-1 8 4 -2Z','#f52b3e',2)
   shape(c,'M-2 1Q-18 2 -26 -3L-33 -1Q-25 -1 -21 3Z','#ff9062')
   c.restore()
  }
 }
 if(rank<3)return
 for(const side of [-1,1]){
  c.save();c.scale(side,1);c.translate(8,-12);c.rotate(flutter*side)
  if(!hero){
   if(rank!==6)shape(c,'M-6 -6L8 -2Q9 11 17 20L8 18L4 22L-5 6Z',o.sleeve,2)
   if(rank>=5)shape(c,'M4 5L6 1L15 16L10 15L6 11Z',trim)
  }else if(hero===1){
   shape(c,'M-2 -2Q8 -8 15 -4L12 1L17 6L6 5L2 7Z',trim,1.7)
   if(rank>=4)shape(c,'M2 1Q13 -1 21 11L16 10L13 16L6 7Z',rank===8?'#f3549c':o.sleeve,1.6)
  }else if(rank>=4){
   shape(c,'M-5 -6L7 -4Q8 3 19 12L10 12L7 17L2 13Z',rank===8?'#f32f89':o.sleeve,1.8)
   shape(c,'M6 4L15 10L11 11Z',trim)
  }
  c.restore()
 }
}
export function jacket(c:C,{hero,rank}:Costume){
 const w=[37,35,35][hero]+(rank>=6?4:rank>2?2:0)
 const h=[29,rank>2?33:30,rank>=7?31:29][hero]
 // The neckline sits slightly behind the chin. Its center stays fixed across tiers.
 c.drawImage(clothing,rank*192,hero*176,192,176,-w/2,-24.5,w,h)
}

export function sneakers(c:C,{hero,rank}:Costume){
 c.drawImage(shoes,rank*112,hero*88,112,88,-9,-8,21.5,14.9)
}

// The three rows have separate chin registration points. Hats, headphones and
// hair tips must not influence face size or move the neck when grades change.
export function expression(c:C,{hero,rank}:Costume){
 const size=[60,61,62][hero]
 c.save();c.scale(-1,1)
 c.drawImage(faces,rank*216,hero*216,216,216,-size/2,22-[.95,.90,.865][hero]*size,size,size)
 c.restore()
}

const height=[
 [24,24,24,24,24,26,24,27,28],
 [18,18,19,18,18,19,19,19,21],
 [29,28,29,29,31,29,29,30,31]
]
export function instrument(c:C,hero:number,rank:number){
 // One grip and reach per weapon. The ornament silhouette can vary in height.
 const h=height[hero][rank]
 const x=[-5,-7,-15][hero],w=[58,63,65][hero]
 c.drawImage(weapons,rank*224,hero*128,224,128,x,-h/2,w,h)
}

// Silhouettes and small glints sit behind the rig. Bound them to the character
// so that even a maximum-grade runner cannot hide a hazard or touch the HUD.
export function ambience(c:C,o:Costume,time:number){
 const {rank,hero,light,trim}=o
 if(rank<3)return
 c.save()
 if(rank>=6){
  c.save();c.translate(0,-50)
  for(const d of [-1,1]){
   const pulse=Math.sin(time*2.6+d)
   c.save();c.scale(d,1);c.translate(0,pulse*1.3)
   if(!hero){
    // Two tilted floating terminal windows behind the shoulders.
    c.translate(29,-3+d*4);c.rotate(.13+.025*pulse);c.scale(d,1)
    shape(c,'M-11 -10L-8 -13H10L12 -11V8L9 11H-9L-11 9Z','#0a193bdf',1,light)
    shape(c,'M-11 -8V-10L-8 -13H10L12 -11V-8Z',light+'bc')
    shape(c,'M-8 -5L-3 -2L-8 1V-1L-6 -2L-8 -3ZM-1 -2H7V0H-1Z',white)
    shape(c,'M-8 4H2V6H-8ZM5 4H8V6H5Z',trim)
    if(rank===8)shape(c,'M-10 -14L-6 -18H6L10 -14Z',trim)
   }else if(hero===1){
    c.rotate(.043*pulse)
    shape(c,'M12 11Q23 -11 41 -15Q43 4 12 11Z',light+'c9',1.1,cream)
    shape(c,'M17 8Q34 -2 38 -10Q33 8 17 8Z',trim)
    shape(c,'M35 -11Q26 -8 21 4Q27 -2 35 -11Z',white)
    if(rank>6)shape(c,'M14 8Q27 2 38 8Q33 19 14 8Z',light,1,trim)
   }else{
    c.rotate(.035*pulse)
    shape(c,'M13 -1L42 -15L33 0L38 -1L25 12L17 12Z',light,1.3,ink)
    shape(c,'M22 -1L39 -12L29 0ZM22 8L35 1L27 9Z',white)
    if(rank===8)shape(c,'M24 4L33 -2L26 6L30 5L22 12Z',trim,.75,cream)
   }
   c.restore()
  }
  c.restore()
 }
 const motif=hero===0?square:hero===1?petal:note
 for(let j=0;j<rank-1;j++){
  const a=time*2+j*2.3,u=34+Math.sin(a)*3
  c.save();c.translate((j%2?1:-1)*u,-13-(j*29)%75+Math.sin(a)*2.2)
  const k=(.29+.13*Math.cos(a))*(rank>=6?1.3:1)
  c.scale(k,k);c.rotate(Math.sin(a)*.35)
  shape(c,j%3?twinkle:motif,j%3?trim:light,1.6,cream)
  c.restore()
 }
 c.restore()
}
