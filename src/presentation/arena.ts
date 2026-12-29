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
export function floorPlan(c:CanvasRenderingContext2D,n:number){
 const {floor,line,mark}=arenas[n]
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const ring=(x:number,y:number,r:number,color:string,width=3)=>{
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 rect(0,0,384,384,floor)
 for(let i=0;i<16;i++){
  const x=i%4*96,y=Math.floor(i/4)*96
  rect(x,y,94,94,'#10132740');rect(x+1,y+2,93,92,floor)
  rect(x+5,y+5,3,3,line);rect(x+86,y+86,3,3,line)
 }
 c.globalAlpha=.65
 if(n===1){
  for(let y=0;y<384;y+=32)rect(97,y,195,13,'#1f192a')
  for(const x of [116,256]){rect(x,0,12,384,line);rect(x,0,3,384,'#9593a9')}
  for(let y=0;y<384;y+=48)rect(64,y,7,24,mark)
 }else if(n===2||n===5){
  for(let i=0;i<4;i++){
   const y=i*96+10,x=n===2?12+i%2*192:204-i%2*192
   rect(x,y,165,74,'#151c38');rect(x+4,y+4,157,66,line)
   for(let k=0;k<7;k++)rect(x+12+k*17,y+10,10,54,floor)
   rect(x+140,y+16,6,13,mark);rect(x+140,y+37,6,13,'#ffbd6e')
  }
 }else if(n===4||n===8){
  for(let i=0;i<8;i++){
   rect(100+i*24,0,4,384,line);rect(0,100+i*24,384,4,line)
  }
  rect(85,85,214,214,line);rect(94,94,196,196,floor)
  rect(118,118,148,148,'#151932');rect(125,125,134,134,line)
  for(let i=0;i<6;i++)rect(138+i*19,139,8,8,mark)
 }else if(n===6){
  for(let i=0;i<12;i++){
   const x=i%4*96+17,y=Math.floor(i/4)*122+20+i%2*23
   rect(x,y,55,68,'#162834');rect(x,y,55,58,line)
   rect(x+7,y+8,41,34,floor);rect(x+10,y+13,12,3,mark)
  }
 }else{
  for(const r of [78,105,153])ring(192,192,r,line,6)
  for(let i=0;i<12;i++){
   c.save();c.translate(192,192);c.rotate(Math.PI*i/6)
   rect(-4,114,8,26,i%3===0?mark:line);c.restore()
  }
  if(n===9){ring(192,192,44,mark);ring(192,192,18,line,14)}
  else for(let i=0;i<24;i++)rect(i*73%380,i*51%380,3,3,'#aecbff')
 }
 c.font='bold 21px monospace';c.fillStyle=mark;c.globalAlpha=.55
 c.fillText('CH-'+String(n+1).padStart(2,'0'),14,365)
}
