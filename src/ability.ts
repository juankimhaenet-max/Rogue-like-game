import {kitVector} from './presentation/kitGlyphs'
import {skillMark} from './presentation/skillMarks'

// Use a single background per collection so the offline build never duplicates a raster in every button.
export function badge(kind:string,width:number,height:number,x:number,y:number,w:number,h:number){
 return '<svg class="'+kind+'" aria-hidden="true" viewBox="0 0 48 48" style="background-size:'+100*width/w+'% '+100*height/h+'%;background-position:'+100*x/(width-w)+'% '+100*y/(height-h)+'%"><rect width="48" height="48" fill="none"/></svg>'
}
const kit=Array.from({length:6},(_,i)=>badge('ability kit-art signature-art',3,2,i%3,Math.floor(i/3),1,1))
export const kitIcon=(id:number,evolved=false)=>id<3?kit[id+(evolved?3:0)]:kitVector(id,evolved)
export const ability=(id:number,evolved=false)=>id>=12?skillMark(id-12):kitIcon(id,evolved)
