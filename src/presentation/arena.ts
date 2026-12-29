import arenas from '../data/arenas.json'
import {sprite} from './monsters'
import {guardian} from './guardians'
import {rules} from '../domain/campaign'

export function enemyStamp(c:CanvasRenderingContext2D,area:number,boss:boolean,part:'full'|'body'|'arm'='full'){
 stamp(c,boss?guardian(area,part):sprite(area,false,rules.chapters[area][3]))
}
export function stamp(c:CanvasRenderingContext2D,source:string){
 const svg=new DOMParser().parseFromString(source,'image/svg+xml')
 c.scale(1.6,1.6);c.lineJoin='round';c.lineCap='round'
 svg.querySelectorAll('path').forEach(el=>{
  const path=new Path2D(el.getAttribute('d')!)
  c.fillStyle=el.getAttribute('fill')||'black'
  c.strokeStyle=el.getAttribute('stroke')||'#0b1430'
  c.lineWidth=Number(el.getAttribute('stroke-width')||el.parentElement?.getAttribute('stroke-width')||3)
  if(el.getAttribute('fill')!=='none')c.fill(path,'evenodd')
  if(el.getAttribute('stroke')!=='none')c.stroke(path)
 })
}
export function floorPlan(c:CanvasRenderingContext2D,n:number,atlas:HTMLImageElement){
 const cell=atlas.width/3,k=Math.min(8,n)
 c.drawImage(atlas,k%3*cell+1,Math.floor(k/3)*cell+1,cell-2,cell-2,0,0,512,512)
 c.fillStyle=n===9?'#34032980':'#0d0a334a';c.fillRect(0,0,512,512)
 c.strokeStyle='#100e2b';c.lineWidth=4;c.strokeRect(0,0,512,512)
 if(n===9){
  c.save();c.translate(257,251)
  for(const r of [98,113,154]){
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle='#b1346055';c.stroke()
  }
  c.fillStyle='#e7426e50'
  c.fill(new Path2D('M-70 -37L-28 -6L0 -65L28 -6L70 -37L54 26H-54ZM-53 35H53V48H-53Z'))
  c.restore()
 }
 c.font='bold 21px monospace';c.fillStyle=arenas[n].mark;c.globalAlpha=.43
 c.fillText('CH-'+String(n+1).padStart(2,'0'),20,487)
}
