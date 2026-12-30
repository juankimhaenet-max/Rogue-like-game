// Use a single background per collection so the offline build never duplicates a raster in every button.
export function badge(kind:string,width:number,height:number,x:number,y:number,w:number,h:number){
 return '<svg class="'+kind+'" aria-hidden="true" viewBox="0 0 48 48" style="background-size:'+100*width/w+'% '+100*height/h+'%;background-position:'+100*x/(width-w)+'% '+100*y/(height-h)+'%"><rect width="48" height="48" fill="none"/></svg>'
}
const rows=[0,217,420,623,812,992]
const skillImages=Array.from({length:40},(_,i)=>{
 const col=i%8,row=Math.floor(i/8)
 return badge('ability talent-art',1586,992,198.25*col,rows[row],198.25,rows[row+1]-rows[row])
})
const kit=Array.from({length:18},(_,i)=>i%6<3&&(i<6||i>=12)
 ?badge('ability kit-art signature-art',3,2,i%6,Number(i>=12),1,1)
 :badge('ability kit-art',6,3,i%6,Math.floor(i/6),1,1))
// Original two-tone pictograms. The new field tools do not take an atlas cell.
const shape=[
 ['#6ed2ff','M5 24L16 10H43V38H16Z','M22 18L34 30M22 30L34 18'],
 ['#46f6ff','M6 8H42V40H6Z','M35 15V24H14M22 17L14 24L22 31M27 30H35'],
 ['#ffca49','M19 5Q18 12 9 24A13 13 0 1 0 33 24Q25 12 19 5Z','M35 10V21M30 15H41M14 29L17 33'],
 ['#fba455','M4 36L7 24L27 4L35 12L15 32ZM21 40L23 30L37 16L44 23L30 37Z','M8 24L15 31M25 29L31 35'],
 ['#ff75ea','M5 18H14L26 8V40L14 30H5Z','M32 17Q38 24 32 31M38 11Q48 24 38 37'],
 ['#f58dff','M18 12L40 6V32A8 7 0 1 1 34 26V16L24 19V36A8 7 0 1 1 18 30Z','M7 10V20M2 15H12'],
 ['#ff856e','M7 24A17 17 0 1 0 41 24A17 17 0 1 0 7 24Z','M4 24H14M34 24H44M24 4V14M24 34V44M23 24H25'],
 ['#a2ff76','M10 13H38L35 42H13ZM6 7H17V4H31V7H42V13H6Z','M19 22L29 33M29 22L19 33'],
 ['#80ffe9','M10 9H18V5H30V9H38V42H10Z','M26 15L18 26H29L22 36'],
 ['#ffab67','M4 11H44V38H4Z','M5 13L24 26L43 13M9 34L17 26M32 26L40 34'],
 ['#70eaff','M4 18Q4 12 10 12H38Q44 12 44 18V32Q44 37 38 37H10Q4 37 4 32ZM22 3H29L24 12H17Z','M12 21V27M18 21V27M30 21V27M36 21V27']
]
function symbol(id:number,evolved=false){
 const [color,d,lines]=shape[id]
 return '<svg class="ability vector-kit" viewBox="0 0 48 48" aria-hidden="true" stroke="#160e39" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'" fill="'+(evolved?'#ffe54b':color)+'"/><path d="'+lines+'" stroke-width="6" fill="none"/><path d="'+lines+'" fill="none" stroke="white"/></svg>'
}
export const kitIcon=(id:number,evolved=false)=>id>=12?symbol(9+id-12,evolved):kit[id+(evolved&&id<6?12:0)]
export const ability=(id:number,evolved=false)=>id>=52?symbol(id-52):id>=12?skillImages[id-12]:kitIcon(id,evolved)
