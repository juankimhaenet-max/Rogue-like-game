import type {Gear,Profile} from '../meta'
import {wornPieces} from '../domain/gearCatalog'
import sets from '../data/sets.json'
import gear from '../data/gear.json'
import {bounds,drawWear} from './wearArt'

// Rasterize only the selected layers. Generating every outfit on startup would
// allocate hundreds of unused mobile textures, including all the upper ranks.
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
export function wardrobe(s:Pick<Profile,'bag'|'load'>,h:number){
 return costume(wornPieces(s),h)
}
export function costume(pieces:(Gear|undefined)[],h:number){
 const layers=pieces.map(g=>g&&wearImage(g.id,g.rank,h))
 const shirt=pieces[1]
 return {layers,shirt:shirt?sets[gear[shirt.id].set]:null}
}
export type Costume=ReturnType<typeof costume>
export function wear(c:CanvasRenderingContext2D,layers:Costume['layers'],slot:number,x=0,y=0){
 const img=layers[slot]
 if(!img)return
 const [dx,dy,w,h]=img.bounds
 c.drawImage(img.surface,x+dx,y+dy,w,h)
}
