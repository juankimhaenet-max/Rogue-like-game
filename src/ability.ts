import {skillMark} from './presentation/skillMarks'

// Use a single background per collection so the offline build never duplicates a raster in every button.
export function badge(kind:string,width:number,height:number,x:number,y:number,w:number,h:number){
 return '<svg class="'+kind+'" aria-hidden="true" viewBox="0 0 48 48" style="background-size:'+100*width/w+'% '+100*height/h+'%;background-position:'+100*x/(width-w)+'% '+100*y/(height-h)+'%"><rect width="48" height="48" fill="none"/></svg>'
}
const kit=Array.from({length:18},(_,i)=>i%6<3&&(i<6||i>=12)
 ?badge('ability kit-art signature-art',3,2,i%6,Number(i>=12),1,1)
 :badge('ability kit-art',6,3,i%6,Math.floor(i/6),1,1))
// The field tools use the same ink weight at small HUD sizes. Inline paths keep
// their evolved silhouettes visible without a second texture or global SVG IDs.
function symbol(id:number,evolved=false){
 const gold=evolved?'#fff066':'#ffb951'
 const accent=evolved?'#ff5064':'#37d8fd'
 const sparks=evolved?'<path d="M4 10l6-1 2-6 2 6 5 1-5 2-2 5-2-5zM35 36l5-2 2-4 1 4 4 2-4 1-1 5-2-5z" fill="#fff086" stroke-width="1.4"/>':''
 const mail=`<g transform="rotate(-18 24 24)">
  <path d="M5 18h8M1 24h13M4 30h10" stroke="#fff185" stroke-width="2.4"/>
  ${evolved?'<rect x="4" y="16" width="31" height="23" rx="4" fill="#fb496b"/>':''}
  <rect x="9" y="11" width="34" height="24" rx="4" fill="${gold}"/>
  <path d="M11 14l12 10q3 3 6 0l12-10M12 32l10-9m8 0 10 9" fill="#fff3b2" stroke-width="2"/>
  <path d="M13 13h26L26 23Z" fill="#fff" stroke="none"/>
  <circle cx="26" cy="24" r="6" fill="#fb4162" stroke-width="2"/>
  <path d="M23 24h6m-3-3 3 3-3 3" stroke="#fff" stroke-width="1.8"/></g>`
 const power=`<path d="M9 24C-3 8 19 3 23 16" fill="none" stroke-width="5"/>
  <path d="M9 24C-3 8 19 3 23 16" fill="none" stroke="${accent}" stroke-width="2.4"/>
  <g transform="rotate(-22 24 25)"><rect x="4" y="15" width="40" height="24" rx="7" fill="${accent}"/>
  <rect x="4" y="13" width="40" height="21" rx="7" fill="${evolved?'#ffe47b':'#d9fcff'}" stroke-width="2"/>
  <path d="M10 16h27" stroke="white" stroke-width="2"/>
  <circle cx="14" cy="24" r="6" fill="#45528c" stroke-width="2"/>
  <circle cx="34" cy="24" r="6" fill="#45528c" stroke-width="2"/>
  <path d="M12 23v2m4-2v2m16-2v2m4-2v2" stroke="white" stroke-width="2"/></g>
  <path d="M29 3L16 23l7-1-5 14 17-20-9 1 8-14Z" fill="#ffed44" stroke-width="2"/>
  <path d="M29 8l-7 11" stroke="#fff" stroke-width="1.5"/>`
 return `<svg class="ability vector-kit" viewBox="0 0 48 48" aria-hidden="true" stroke="#150d37" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${id?power:mail}${sparks}</svg>`
}
export const kitIcon=(id:number,evolved=false)=>id>=12?symbol(id-12,evolved):kit[id+(evolved&&id<6?12:0)]
export const ability=(id:number,evolved=false)=>id>=12?skillMark(id-12):kitIcon(id,evolved)
