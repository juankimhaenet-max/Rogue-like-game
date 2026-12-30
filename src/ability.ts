import {skillMark} from './presentation/skillMarks'

// Use a single background per collection so the offline build never duplicates a raster in every button.
export function badge(kind:string,width:number,height:number,x:number,y:number,w:number,h:number){
 return '<svg class="'+kind+'" aria-hidden="true" viewBox="0 0 48 48" style="background-size:'+100*width/w+'% '+100*height/h+'%;background-position:'+100*x/(width-w)+'% '+100*y/(height-h)+'%"><rect width="48" height="48" fill="none"/></svg>'
}
const kit=Array.from({length:18},(_,i)=>i%6<3&&(i<6||i>=12)
 ?badge('ability kit-art signature-art',3,2,i%6,Number(i>=12),1,1)
 :badge('ability kit-art',6,3,i%6,Math.floor(i/6),1,1))
// Original two-tone pictograms. The new field tools do not take an atlas cell.
const shape=[
 ['#ffab67','M4 11H44V38H4Z','M5 13L24 26L43 13M9 34L17 26M32 26L40 34'],
 ['#70eaff','M4 18Q4 12 10 12H38Q44 12 44 18V32Q44 37 38 37H10Q4 37 4 32ZM22 3H29L24 12H17Z','M12 21V27M18 21V27M30 21V27M36 21V27']
]
function symbol(id:number,evolved=false){
 const [color,d,lines]=shape[id]
 return '<svg class="ability vector-kit" viewBox="0 0 48 48" aria-hidden="true" stroke="#160e39" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'" fill="'+(evolved?'#ffe54b':color)+'"/><path d="'+lines+'" stroke-width="6" fill="none"/><path d="'+lines+'" fill="none" stroke="white"/></svg>'
}
export const kitIcon=(id:number,evolved=false)=>id>=12?symbol(id-12,evolved):kit[id+(evolved&&id<6?12:0)]
export const ability=(id:number,evolved=false)=>id>=12?skillMark(id-12):kitIcon(id,evolved)
