import data from './data/gearIcons.json'
import gear from './data/gear.json'
import keys from './presentation/gear-key.webp'
import ink from './presentation/gear-ink.webp'
import riff from './presentation/gear-riff.webp'
import unique from './presentation/gear-rare.webp'
import encore from './presentation/gear-plus.webp'
import {crafted} from './domain/gearCatalog'
import recipes from './data/craft.json'

// Keep one copy of each WebP even in the self-contained build. The wardrobe never
// consumes a bag sprite. These views are only for items, recipes and rewards.
const images=[keys,ink,riff,unique,encore]
const clips=data.flatMap(({rect},i)=>rect.map(([x,y,w,h],j)=>`<clipPath id="item-box-${i}-${j}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`)).join('')
function register(){
 if(document.getElementById('item-atlases'))return
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.id='item-atlases'
 svg.setAttribute('aria-hidden','true')
 svg.style.cssText='position:fixed;width:0;height:0;overflow:hidden;pointer-events:none'
 svg.innerHTML='<defs>'+clips+images.map((src,i)=>`<image id="item-sheet-${i}" width="${data[i].w}" height="${data[i].h}" href="${src}"/>`).join('')+'</defs>'
 document.body.append(svg)
}
const sets=[[0,0],[1,0],[2,0],[1,8],[0,8],[2,8],[4,0],[4,8],[4,16]]
const pictures=gear.map(({id,slot,set})=>{
 const [page,idx]=crafted(id)?[3,recipes.findIndex(r=>r.out===id)]:[sets[set][0],sets[set][1]+slot]
 const box=data[page].rect[idx]
 return `<svg class="gear-art" aria-hidden="true" width="56" height="56" overflow="hidden" viewBox="${box.join(' ')}" preserveAspectRatio="xMidYMid meet"><use href="#item-sheet-${page}" clip-path="url(#item-box-${page}-${idx})"/></svg>`
})
export function gearArt(id:number){
 register()
 return pictures[id]
}
