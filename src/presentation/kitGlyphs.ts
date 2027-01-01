// Vector silhouettes shared by the draft, drops, route book and in-world stamps.
// A 48-unit master keeps the dark keylines legible at phone HUD sizes.
type Layer={d:string,fill:string,w:number,ink:string}
const ink='#100c30',ice='#b5f9ff',blue='#4872ff',steel='#5e5e95',gold='#ffca3e',pink='#ff4d85',mint='#40ffd0'
const white='#fff'
export const elements=['#ff6948','#53eeff','#b9ff3c','#c08aff','#ffce39','#44ffb0']
export function glyph(id:number,evo=false){
 const out:Layer[]=[]
 const path=(d:string,fill:string,w=2.4,stroke=ink)=>out.push({d,fill,w,ink:stroke})
 const line=(d:string,stroke=white,w=2.5)=>path(d,'none',w,stroke)
 const dot=(x:number,y:number,r:number,color:string,w=2.4)=>path('M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 -'+2*r+' 0Z',color,w)
 const metal=evo?'#ffdf58':ice,light=evo?'#ff6b50':blue,edge=evo?'#ffe761':mint
 if(evo){
  path('M24 1L30 12 45 6 38 20 47 27 36 31 38 44 24 38 11 46 12 32 1 27 9 18 3 5 19 13Z','#fc6235',2)
  dot(24,24,18,'#ffef7b',0)
 }
 switch(id){
  case 3:
   dot(23,24,16,'#7336dd')
   dot(23,24,12,'#301065',1.6)
   dot(23,24,8,'#0e0a33',0)
   line('M11 19Q18 4 31 14','#ffc7ff',3)
   path('M11 20C-11 40 20 37 34 27 50 17 48 8 34 12L37 16C49 16 8 38 9 27Z',evo?gold:'#e388ff',1.7)
   path('M22 20L44 27 36 31 43 39 37 44 30 35 26 42Z',metal)
   break
  case 4:
   path('M20 26L10 42 2 26 10 9 17 19 31 19 38 9 46 26 38 42 28 26Z',light)
   path('M12 5L24 9 36 5 41 16 34 26 24 35 14 26 7 16Z',metal)
   path('M12 17Q24 12 36 17L32 25 24 30 16 25Z','#2d2866')
   line('M18 20L24 23 30 20',edge,3.5)
   path('M20 36L24 45 28 36Z',gold,1.6)
   line('M6 25L9 20M42 25L39 20')
   break
  case 5:
   path('M11 26Q2 31 2 45L12 41 11 46Q23 43 24 34Z','#ff5d27')
   path('M8 39L14 29 20 34Z','#fff57f',0)
   path('M20 13L9 13 3 25 14 24 24 35 23 45 36 38 35 26Z',pink)
   path('M10 23Q20 4 44 4Q44 27 25 38Z',metal)
   path('M29 7L41 19Q44 13 44 4Z',pink,1.8)
   dot(27,21,5.7,light,2);dot(26,19,2,white,0)
   path('M9 24L24 39 19 41 7 29Z',steel,1.7)
   break
  case 6:
   path('M24 2L43 13 43 34 24 46 5 34 5 14Z','#d7373b')
   path('M24 7L38 16 38 31 24 40 10 31 10 16Z','#ff803f')
   path('M24 9L36 20 32 32 24 36 15 31 12 20Z',gold,1.8)
   path('M24 11L26 21 34 23 26 26 24 34 21 26 14 23 21 21Z',white,0)
   line('M9 15L23 6M39 29L39 18','#fff5b9')
   break
  case 7:
   dot(24,24,21,blue);dot(24,24,17,'#163371',1.7)
   path('M22 24C-6 23 17 1 21 11L25 23C28-6 47 16 37 21L25 25C54 27 31 47 27 36L23 25C20 54 0 31 11 27Z','#51edff',1.3)
   dot(24,24,6,white,2);dot(24,24,2,blue,0)
   line('M8 17Q11 10 17 8')
   break
  case 8:
   path('M5 30L17 12 44 3 36 29 17 43 21 28Z','#5bd859')
   path('M5 30L27 17 17 43 25 24Z','#efff92',1.7)
   path('M20 13L44 3 37 17 30 16 31 10Z','#e1ff98',1.7)
   line('M5 40L13 33M4 22L12 14M25 44L34 37','#b9ff3c',3.2)
   break
  case 9:
   path('M7 11H18V28Q24 39 30 28V11H41V29C38 51 11 51 7 29Z','#a567ff')
   path('M6 7H19V17H6ZM29 7H42V17H29Z',ice)
   line('M11 22V29Q12 34 16 36','#f0b8ff',3)
   path('M24 13L27 20 32 22 26 24 24 30 21 24 16 22 21 20Z',gold,1.5)
   break
  case 10:
   path('M28 30L34 25 46 39 39 46 26 34Z',gold)
   dot(20,20,17,'#ff9c44')
   dot(20,20,13,'#52bdff')
   path('M10 22Q11 5 29 11L23 13 11 24Z',ice,0)
   path('M23 12L25 20 31 21 25 24 22 31 20 24 13 21 21 20Z',white,0)
   line('M35 32L40 37')
   break
  case 11:
   path('M13 4H35L38 10 42 14V39L37 44H11L6 39V14L10 10Z','#16bc8b')
   path('M12 4H36V12H12ZM11 38H37V43H11Z',ice)
   path('M20 14H28V21H35V29H28V36H20V29H13V21H20Z',white,1.8)
   line('M10 16V22',mint,2)
   break
  case 12:
   path('M4 28Q2 12 23 2L20 10Q32 7 43 13L35 16Q45 24 45 36L37 31Q33 43 15 46L19 38Q10 39 2 32L11 31 8 22Z',metal)
   dot(24,24,13,light);dot(24,24,9,edge,1.8);dot(24,24,5,ink,0)
   line('M16 23Q20 15 25 16')
   break
  case 13:
   path('M23 5L8 25 15 26 4 38 24 33 30 40 45 17 35 16 42 3Z',evo?pink:'#ad66ff')
   path('M26 3L11 25 21 25 13 46 40 17 28 17 37 3Z',evo?white:'#fff052')
   line('M27 8L18 21',metal,2)
   break
 }
 if(evo)path('M8 2L10 7 16 9 10 11 8 17 6 11 1 9 6 7Z',white,1.2)
 return out
}
export function paintGlyph(c:CanvasRenderingContext2D,id:number,evo=false){
 c.lineCap=c.lineJoin='round'
 for(const {d,fill,w,ink} of glyph(id,evo)){
  const p=new Path2D(d)
  if(fill!=='none'){c.fillStyle=fill;c.fill(p)}
  if(w){c.strokeStyle=ink;c.lineWidth=w;c.stroke(p)}
 }
}
const cache=new Map<number,string>()
export function kitVector(id:number,evolved=false){
 const key=id+(evolved?20:0)
 if(!cache.has(key)){
  const lines=glyph(id,evolved).map(({d,fill,w,ink})=>'<path d="'+d+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="'+w+'"/>').join('')
  cache.set(key,'<svg class="ability vector-kit" viewBox="0 0 48 48" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+lines+'</svg>')
 }
 return cache.get(key)!
}
