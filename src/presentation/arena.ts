import arenas from '../data/arenas.json'
import {sprite} from './monsters'
import {guardian} from './guardians'
import {rules} from '../domain/campaign'

export function enemyStamp(c:CanvasRenderingContext2D,area:number,boss:boolean,part:'full'|'body'|'arm'='full'){
 if(boss){stamp(c,guardian(area,part));return}
 // Bake a narrow reflected edge once per district. No filters or extra draws
 // during a wave, even when hundreds of instances share this texture.
 const color=rules.chapters[area][3]
 c.save()
 c.translate(6.4,6.4);c.scale(.92,.92)
 stamp(c,sprite(area,false,color),color)
 c.restore()
}
export function stamp(c:CanvasRenderingContext2D,source:string,rim?:string){
 const svg=new DOMParser().parseFromString(source,'image/svg+xml')
 c.scale(1.6,1.6);c.lineJoin='round';c.lineCap='round'
 svg.querySelectorAll('path').forEach(el=>{
  const path=new Path2D(el.getAttribute('d')!)
  c.fillStyle=el.getAttribute('fill')||'black'
  c.strokeStyle=el.getAttribute('stroke')||'#0b1430'
  c.lineWidth=Number(el.getAttribute('stroke-width')||el.parentElement?.getAttribute('stroke-width')||3)
  if(el.getAttribute('fill')!=='none')c.fill(path,'evenodd')
  if(el.getAttribute('stroke')!=='none')c.stroke(path)
  if(rim){
   c.save();c.globalCompositeOperation='destination-over'
   c.lineWidth+=9;c.strokeStyle=rim;c.stroke(path)
   c.restore()
  }
 })
}
export function floorPlan(c:CanvasRenderingContext2D,n:number,atlas:HTMLImageElement){
 const cell=atlas.width/3,k=Math.min(8,n)
 c.drawImage(atlas,k%3*cell+1,Math.floor(k/3)*cell+1,cell-2,cell-2,0,0,512,512)
 // Keep painted floor features below the contrast of actual hazard telegraphs.
 c.save()
 c.fillStyle=arenas[n].floor;c.globalCompositeOperation='color';c.globalAlpha=.52;c.fillRect(0,0,512,512)
 c.restore()
 c.fillStyle=n===9?'#2609229c':'#06112d6b';c.fillRect(0,0,512,512)
 c.strokeStyle='#090e22';c.lineWidth=3;c.strokeRect(0,0,512,512)
 if(n===9){
  // The final server has a shield-shaped inlay. Circles are reserved for attacks.
  c.save();c.translate(264,253);c.lineJoin='round'
  const inlay=new Path2D('M-115 -59L-80 -94H80L115 -59V36L0 119L-115 36Z')
  c.fillStyle='#230f29a6';c.fill(inlay);c.lineWidth=7;c.strokeStyle='#87365c60';c.stroke(inlay)
  c.strokeStyle='#ff57804a';c.lineWidth=4
  c.stroke(new Path2D('M-115 -30H-171L-220 19H-264M115 -30H174L223 19H248M-264 40H-217L-167 -10H-115M115 -10H170L220 40H248'))
  const crest=new Path2D('M-74 -36L-30 -10L0 -65L30 -10L74 -36L54 26H-54ZM-53 36H53V47H-53ZM0 -26L-12 -5L0 13L12 -5Z')
  c.fillStyle='#e5487866';c.fill(crest,'evenodd')
  c.fillStyle='#fd798251';c.fill(new Path2D('M-34 58H34L0 83Z'))
  c.restore()
 }
 c.font='bold 21px monospace';c.fillStyle=arenas[n].mark;c.globalAlpha=.34
 c.fillText('CH-'+String(n+1).padStart(2,'0'),20,487)
}
