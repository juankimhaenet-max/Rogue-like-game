import {fieldMotion} from './presentation/fieldMotion'
import {paintPilot,portraitPose,pilotReady} from './presentation/runner'
import {costumes} from './presentation/wardrobe'
import {outfitRank} from './domain/gearCatalog'
import {surgePainter} from './presentation/surgeArt'
import {items} from './domain/arsenal'
import {signaturePainter} from './presentation/signatureArt'
import {paintGlyph} from './presentation/kitGlyphs'
import floorURL from './presentation/rush-floors.webp'
import instrumentURL from './presentation/signature-icons.webp'
import {enemyStamp,floorPlan} from './presentation/arena'
import {powerPainter} from './presentation/powerField'
import {bossPainter} from './presentation/bossField'
import {Application,Texture,Sprite} from 'pixi.js'
import {bootImage} from './presentation/bootArt'
// Start loading all required sprites together. Texture creation still waits
// for the renderer and for the respective images to finish decoding.
const [floors,instruments]=[floorURL,instrumentURL].map(bootImage)
export const app=new Application()
await Promise.all([
 app.init({width:640,height:1100,preference:'webgl',autoStart:false,background:0x091222}),
 pilotReady,floors.decode(),instruments.decode()
])
document.querySelector('main')!.prepend(app.canvas)
function texture(n:number,paint:(c:CanvasRenderingContext2D)=>void){
 const a=document.createElement('canvas');a.width=a.height=n
 paint(a.getContext('2d')!);let t=Texture.from(a);t.source.scaleMode='linear';return t
}
import {bot,effects} from './art'
const avatar=(id:number)=>texture(384,c=>portraitPose(c,id,costumes[id][0]))
const icons=[...Array.from({length:11},(_,i)=>texture(160,c=>bot(c,i))),avatar(0),texture(32,c=>{c.translate(16,16);c.rotate(Math.PI/4);c.fillStyle='#fff';c.fillRect(-9,-9,18,18);c.fillStyle='#aaa';c.fillRect(0,0,9,9)}),texture(32,c=>{c.fillStyle='#ffb632';c.fillRect(1,5,30,23);c.fillStyle='#582947';c.fillRect(3,14,26,4);c.fillStyle='#fff';c.fillRect(13,13,6,8)})]
icons.push(avatar(1),avatar(2))
icons.push(texture(128,c=>{
 c.strokeStyle='white';c.lineWidth=3;c.beginPath();c.arc(64,64,61,0,Math.PI*2);c.stroke();c.fillStyle='#ffffff28';c.fill()
 c.setLineDash([9,8]);c.beginPath();c.arc(64,64,54,0,Math.PI*2);c.stroke()
}))
export enum Art { EnemyShot=17, Pulse, Blade, Bolt, Gravity, Mine, Target, Spark, KitFrame=100, KitIcon=101 }
icons.push(...effects.map(fn=>texture(128,fn)))
const frame=texture(72,c=>{
 c.beginPath();c.roundRect(2,2,68,68,15);c.fillStyle='#fff';c.fill()
})
const pickupIcons=items.map((_,i)=>texture(72,c=>{
 c.beginPath();c.roundRect(7,7,58,58,11);c.fillStyle='#202036';c.fill()
 if(i<3)c.drawImage(instruments,i*instruments.width/3,0,instruments.width/3,instruments.height/2,8,8,56,56)
 else {c.translate(8,8);c.scale(56/48,56/48);paintGlyph(c,i)}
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
// Use the full vertical area of the equipment column. Only the transparent
// sides of the square combat texture are removed, never the feet or hair.
const fullBody=new Map<number,string>()
export function gearPortrait(hero:number){
 const cached=fullBody.get(hero)
 if(cached)return cached
 const canvas=document.createElement('canvas')
 canvas.width=324;canvas.height=384
 portraitPose(canvas.getContext('2d')!,hero,costumes[hero][current])
 const url=canvas.toDataURL()
 fullBody.set(hero,url)
 return url
}
export const enemyPortrait=picture
export const view={width:640,height:1100}
export const powerField=powerPainter(fn=>icons.push(texture(160,fn))-1,draw,view)
const bossTextures:Texture[]=[]
const skillBase=200
export const spellMask=(id:number)=>bossTextures[id-skillBase].source.resource as HTMLCanvasElement
export const surgeField=surgePainter((size,fn)=>skillBase+bossTextures.push(texture(size,fn))-1,draw,instruments)
export const bossField=bossPainter((size,fn)=>skillBase+bossTextures.push(texture(size,fn))-1,draw)
// A single reusable 300 × 200 canvas texture keeps the animated pilot in
// the same WebGL layer as weapons and foes, including in the offline build.
const actorSurface=document.createElement('canvas')
actorSurface.width=300;actorSurface.height=200
const actorContext=actorSurface.getContext('2d')!
const actorTexture=Texture.from(actorSurface)
actorTexture.source.scaleMode='linear'
const actorId=skillBase+bossTextures.push(actorTexture)-1
const calm=matchMedia('(prefers-reduced-motion: reduce)')
let lastActor:WeakRef<import('./game').Game>|undefined,actorFrame=-1,heading=1
export const signatureField=signaturePainter(fn=>skillBase+bossTextures.push(texture(256,fn))-1,draw,g=>{
 const frame=Math.floor(g.t*60+.001)
 if(frame!==actorFrame||lastActor?.deref()!==g){
  const motion=fieldMotion(g,calm.matches)
  heading=motion.facing
  paintPilot(actorContext,g,motion)
  actorTexture.source.update()
  actorFrame=frame
  if(lastActor?.deref()!==g)lastActor=new WeakRef(g)
 }
 draw(actorId,g.x,g.y+9,222*heading,148,g.inv>0?0xffaca9:0xffffff)
})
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
  floor:texture(512,c=>floorPlan(c,stage,floors)),
  enemy:texture(160,c=>enemyStamp(c,stage,false)),boss:texture(160,c=>enemyStamp(c,stage,true,'body')),
  arm:texture(160,c=>enemyStamp(c,stage,true,'arm'))
 })
 field=fields.get(stage)!
 used=0;X=x-view.width/2;Y=y-view.height/2
 const size=512
 for(let i=Math.floor(X/size);i*size<X+view.width;i++){
  for(let j=Math.floor(Y/size);j*size<Y+view.height;j++)draw(-2,(i+.5)*size,(j+.5)*size,size+.75,size+.75)
 }
}
export function end(){for(let i=used;i<pool.length&&pool[i].visible;i++)pool[i].visible=false;app.render()}

import type {Profile} from './meta'
let current=0
export function dress(s:Profile){
 const key=outfitRank(s)
 if(key===current)return
 current=key
 document.documentElement.style.setProperty('--crew-column',100*key/(costumes[0].length-1)+'%')
 fullBody.clear()
 for(const [i,id] of [11,14,15].entries()){
  const texture=icons[id],canvas=texture.source.resource as HTMLCanvasElement
  const c=canvas.getContext('2d')!
  c.clearRect(0,0,384,384)
  portraitPose(c,i,costumes[i][key])
  texture.source.update();images.delete(id)
 }
}
