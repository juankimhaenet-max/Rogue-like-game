import {gear,type Profile} from '../meta'
import {gearArt,palette as colors} from '../gearArt'
export const sprites=gear.map(g=>{
 const image=new Image()
 image.width=image.height=168
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(gearArt(g.id).replaceAll('="56"','="168"'))
 return image
})
export const wardrobeReady=Promise.all(sprites.map(i=>i.decode()))
const anchors=[
 [[23,54],[66,58],[61,16],[67,75],[54,52],[68,74],[50,91],[73,61]],
 [[27,55],[51,62],[59,18],[66,65],[50,56],[65,65],[49,91],[72,63]],
 [[39,69],[42,57],[45,18],[71,60],[49,55],[70,59],[51,91],[71,65]]
]
export function wardrobe(c:CanvasRenderingContext2D,atlas:HTMLImageElement,hero:number,s:Profile){
 const w=atlas.naturalWidth/3
 c.save();c.scale(3.84,3.84);c.lineJoin='round';c.lineCap='round'
 function path(d:string,fill:string,width=1.6){
  const p=new Path2D(d);c.fillStyle=fill;c.fill(p)
  c.strokeStyle='#341f21';c.lineWidth=width;c.stroke(p)
 }
 function layer(slot:number,draw:(color:string,trim:string,stamp:(size:number,x?:number,y?:number)=>void)=>void){
  const item=s.bag.find(g=>g.uid===s.load[slot])
  if(!item)return
  const [x,y]=anchors[hero][slot]
  c.save();c.translate(x,y)
  draw(colors[gear[item.id].set],item.id>=48||item.rank>=4?'#ffe554':'#fff6dd',
   (size,x=0,y=0)=>c.drawImage(sprites[item.id],x-size/2,y-size/2,size,size))
  c.restore()
 }
 layer(7,(_,__,stamp)=>stamp(33,4,0))
 c.drawImage(atlas,hero*w,0,w,atlas.naturalHeight,0,0,100,100)
 layer(1,(color,trim,stamp)=>{
  c.scale(.54,.54)
  path('M-12 -8 -6 -10 0 -3 7 -10 12 -8 11 10 -10 10Z',color)
  path('M-10 -9 -3 -6 0 3 4 -6 10 -9 6 1 0 6 -6 1Z',trim,1)
  stamp(10,6,5)
 })
 layer(2,(_,__,stamp)=>{c.rotate(-.12);stamp(20,0,-6)})
 layer(3,(_,__,stamp)=>stamp(12))
 layer(4,(_,__,stamp)=>stamp(10,0,1))
 layer(5,(_,__,stamp)=>stamp(8,-5,5))
 layer(6,(_,__,stamp)=>{
  for(const dir of [-1,1]){
   c.save();c.scale(dir,1);stamp(14,15,0);c.restore()
  }
 })
 layer(0,(_,__,stamp)=>{c.scale(-1,1);stamp(17,8,3)})
 c.restore()
}
