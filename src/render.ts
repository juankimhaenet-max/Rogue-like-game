import {enemyStamp,floorPlan} from './presentation/arena'
import {powerPainter} from './presentation/powerField'
import {bossPainter} from './presentation/bossField'
import {Application,Texture,Sprite} from 'pixi.js'
export const app=new Application()
await app.init({width:640,height:1100,preference:'webgl',autoStart:false,background:0x091222})
document.querySelector('main')!.prepend(app.canvas)
function texture(n:number,paint:(c:CanvasRenderingContext2D)=>void){
 const a=document.createElement('canvas');a.width=a.height=n
 paint(a.getContext('2d')!);let t=Texture.from(a);t.source.scaleMode='linear';return t
}
const tile=texture(384,c=>{
 c.fillStyle='#181c34';c.fillRect(0,0,384,384)
 for(let i=0;i<16;i++){
  const x=i%4*96,y=Math.floor(i/4)*96
  c.fillStyle=['#292e50','#282d4b','#262b49'][i%3]
  c.beginPath();c.roundRect(x+1,y+1,94,94,7);c.fill()
  c.fillStyle='#393e61';c.fillRect(x+8,y+2,80,2)
  for(const dx of [9,84])for(const dy of [10,84])c.fillRect(x+dx,y+dy,3,3)
  if(i%5===0){
   c.fillStyle='#1b203b';c.fillRect(x+19,y+20,58,56)
   for(let j=0;j<6;j++){c.fillStyle='#343959';c.fillRect(x+20,y+23+j*8,56,5)}
   c.fillStyle='#468394';c.fillRect(x+26,y+80,14,3)
  }
 }
 c.fillStyle='#191e38';c.fillRect(182,0,20,384)
 for(const x of [184,196]){
  c.fillStyle='#454775';c.fillRect(x,0,4,384)
  c.fillStyle='#567f9a';c.fillRect(x,42,4,36)
 }
 c.fillStyle='#484e73';c.font='bold 32px monospace';c.fillText('07',315,347)
 c.fillStyle='#706246'
 for(let j=0;j<4;j++){c.save();c.translate(306+j*14,356);c.transform(1,0,-.5,1,0,0);c.fillRect(0,0,8,7);c.restore()}
})
import {bot,effects} from './art'
import atlasURL from './crew.png'
const atlas=new Image()
atlas.src=atlasURL
await Promise.all([atlas.decode(),wardrobeReady])
const avatar=(id:number)=>texture(384,c=>{
 const w=atlas.naturalWidth/3
 c.imageSmoothingQuality='high'
 c.drawImage(atlas,id*w,0,w,atlas.naturalHeight,0,0,384,384)
})
const icons=[...Array.from({length:11},(_,i)=>texture(160,c=>bot(c,i))),avatar(0),texture(32,c=>{c.translate(16,16);c.rotate(Math.PI/4);c.fillStyle='#fff';c.fillRect(-9,-9,18,18);c.fillStyle='#aaa';c.fillRect(0,0,9,9)}),texture(32,c=>{c.fillStyle='#ffb632';c.fillRect(1,5,30,23);c.fillStyle='#582947';c.fillRect(3,14,26,4);c.fillStyle='#fff';c.fillRect(13,13,6,8)})]
icons.push(avatar(1),avatar(2))
icons.push(texture(128,c=>{
 c.strokeStyle='white';c.lineWidth=3;c.beginPath();c.arc(64,64,61,0,Math.PI*2);c.stroke();c.fillStyle='#ffffff28';c.fill()
 c.setLineDash([9,8]);c.beginPath();c.arc(64,64,54,0,Math.PI*2);c.stroke()
}))
const sea=texture(384,c=>{
 c.fillStyle='#1b2341';c.fillRect(0,0,384,384)
 for(let x=0;x<384;x+=96)for(let y=0;y<384;y+=96){
 c.strokeStyle='#303e60';c.lineWidth=2;c.strokeRect(x+3,y+3,90,90)
 c.fillStyle='#435987';c.fillRect(x+9,y+10,16,3)
 }
 c.strokeStyle='#286077';c.lineWidth=4
 for(let i=0;i<3;i++){c.beginPath();c.moveTo(0,220+i*9);c.lineTo(120,220+i*9);c.lineTo(200,140+i*9);c.lineTo(300,140+i*9);c.lineTo(384,220+i*9);c.stroke()}
 c.fillStyle='#407a99';c.font='bold 19px monospace';c.fillText('B-12',30,166)
 for(let k=0;k<30;k++){c.fillStyle='#3ab4bb55';c.fillRect(k*71%380,k*139%380,3,3)}
})
export enum Art { EnemyShot=17, Pulse, Blade, Bolt, Gravity, Mine, Target, Spark, KitFrame=100, KitIcon=112 }
icons.push(...effects.map(fn=>texture(128,fn)))
import kitURL from './presentation/kit.webp'
const kitSheet=new Image()
kitSheet.src=kitURL
await kitSheet.decode()
const frame=texture(72,c=>{
 c.beginPath();c.roundRect(2,2,68,68,15);c.fillStyle='#fff';c.fill()
})
const pickupIcons=Array.from({length:12},(_,i)=>texture(72,c=>{
 const w=kitSheet.naturalWidth/6,h=kitSheet.naturalHeight/3
 c.beginPath();c.roundRect(7,7,58,58,11);c.fillStyle='#202036';c.fill()
 c.drawImage(kitSheet,i%6*w,Math.floor(i/6)*h,w,h,7,7,58,58)
}))
// Bake the glow once. Each burst reuses the sprite pool and never advances combat RNG.
const shaft=icons.push(texture(128,c=>{
 const h=c.createLinearGradient(0,0,128,0)
 for(const [offset,alpha] of [[0,0],[.32,.35],[.5,1],[.68,.35],[1,0]])h.addColorStop(offset,'rgba(255,255,255,'+alpha+')')
 c.fillStyle=h;c.fillRect(0,0,128,128)
 c.globalCompositeOperation='destination-in'
 const v=c.createLinearGradient(0,0,0,128)
 v.addColorStop(0,'transparent');v.addColorStop(.85,'white')
 c.fillStyle=v;c.fillRect(0,0,128,128)
}))-1
const glint=icons.push(texture(96,c=>{
 c.fillStyle='#fff';c.beginPath();c.moveTo(48,0)
 for(const [x,y] of [[96,48],[48,96],[0,48],[48,0]])c.quadraticCurveTo(48,48,x,y)
 c.fill()
}))-1
export function lootBeam(x:number,y:number,age:number,tint:number,tier:number){
 const t=age/.85,fade=Math.min(1,(1-t)*2),rise=1-(1-Math.min(1,t*5))**3
 const h=(158+tier*65)*rise,w=66+12*tier
 draw(shaft,x,y-h/2,w*1.7,h,tint,0,fade*.72)
 draw(shaft,x,y-h/2,w*.6,h,tint,0,fade)
 draw(shaft,x,y-h*.42,12,h*.84,0xffffff,0,fade)
 for(let i=1;i<=tier;i++){
  const side=i%2?1:-1,len=h*(.52+.08*i)
  draw(shaft,x+side*(14+6*i),y-len/2,8,len,tint,0,fade*.94)
 }
 const radius=w*(.55+1.2*t)
 draw(16,x,y,radius,radius*.38,tint,0,fade)
 draw(glint,x,y,2*w,w*.47,0xffffff,0,fade)
 for(let i=0;i<5+tier*3;i++){
  const phase=(t+i*.618)%1,a=i*2.4+4*t
  const size=(10+tier*2)*Math.sin(phase*Math.PI)
  draw(glint,x+Math.cos(a)*w*.58,y-phase*h*.79,size,size*1.65,i%3?tint:0xffffff,a*.15,fade)
 }
}
const images=new Map<number,string>()
function picture(id:number){
 if(!images.has(id))images.set(id,(icons[id].source.resource as HTMLCanvasElement).toDataURL())
 return images.get(id)!
}
export const portrait=(id:number)=>picture(id?13+id:11)
export const enemyPortrait=picture
export const view={width:640,height:1100}
export const powerField=powerPainter(fn=>icons.push(texture(160,fn))-1,draw,view)
const bossTextures:Texture[]=[]
const skillBase=200
export const bossField=bossPainter((size,fn)=>skillBase+bossTextures.push(texture(size,fn))-1,draw)
const surface=document.querySelector('main')!
function resize(){
 const {width,height}=surface.getBoundingClientRect()
 if(!width||!height)return
 const worldHeight=Math.round(view.width*height/width)
 if(worldHeight!==view.height){view.height=worldHeight;app.renderer.resize(view.width,view.height)}
}
new ResizeObserver(resize).observe(surface)
resize()
type Field={floor:Texture,enemy:Texture,boss:Texture,arm:Texture}
const fields=new Map<number,Field>()
let field:Field
let pool:Sprite[]=[],used=0,X=0,Y=0
export function draw(id:number,x:number,y:number,w:number,h=w,color=0xffffff,r=0,a=1){
 x-=X;y-=Y
 const width=Math.abs(w),pad=r?Math.max(width,h):0
 if(x< -(pad||width)||x>view.width+(pad||width)||y< -(pad||h)||y>view.height+(pad||h))return
 let s=pool[used++];if(!s){s=new Sprite();s.anchor.set(.5);pool.push(s);app.stage.addChild(s)}
 s.visible=true
 s.texture=id>=skillBase?bossTextures[id-skillBase]:id>=Art.KitIcon?pickupIcons[id-Art.KitIcon]:id>=Art.KitFrame?frame:
  id===-6?field.arm:id===-5?field.boss:id===-4?field.enemy:id===-2?field.floor:id<0?Texture.WHITE:icons[id]
 s.position.set(x,y);s.rotation=r;s.width=width;s.height=h;s.tint=color;s.alpha=a
 if((s.scale.x<0)!==(w<0))s.scale.x=-s.scale.x
}
export function begin(x:number,y:number,stage=0){
 if(!fields.has(stage))fields.set(stage,{
  floor:stage===0?tile:stage===3?sea:texture(384,c=>floorPlan(c,stage)),
  enemy:texture(160,c=>enemyStamp(c,stage,false)),boss:texture(160,c=>enemyStamp(c,stage,true,'body')),
  arm:texture(160,c=>enemyStamp(c,stage,true,'arm'))
 })
 field=fields.get(stage)!
 used=0;X=x-view.width/2;Y=y-view.height/2
 for(let i=Math.floor(X/384);i*384<X+view.width;i++)for(let j=Math.floor(Y/384);j*384<Y+view.height;j++)draw(-2,i*384+192,j*384+192,384)
}
export function end(){for(let i=used;i<pool.length&&pool[i].visible;i++)pool[i].visible=false;app.render()}

import type {Profile} from './meta'
import {wardrobe,wardrobeReady} from './presentation/wardrobe'
let current=''
export function dress(s:Profile){
 const key=s.load.map(uid=>{const g=s.bag.find(a=>a.uid===uid);return g?g.id+'-'+g.rank:'x'}).join('/')
 if(key===current)return
 current=key
 for(const [i,id] of [11,14,15].entries()){
  const texture=icons[id],canvas=texture.source.resource as HTMLCanvasElement
  const c=canvas.getContext('2d')!
  c.clearRect(0,0,384,384);wardrobe(c,atlas,i,s)
  texture.source.update();images.delete(id)
 }
}
