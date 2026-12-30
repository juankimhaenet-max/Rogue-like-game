import {autoKits} from '../domain/pilotGrowth'
import {moveMark} from './skillMarks'

const shape=(d:string,color:string,weight=3)=>'<path d="'+d+'" fill="'+color+'" stroke="#181234" stroke-width="'+weight+'" stroke-linejoin="round" stroke-linecap="round"/>'
const shine='<path d="m49 4 2.5 7L59 14l-7.5 3L49 24l-2.5-7L39 14l7.5-3Z" fill="#fffbd2"/>'
const gold='#ffce45',white='#fffeee',ink='#221337'
const svg=(content:string)=>'<svg viewBox="0 0 64 64" class="auto-glyph" aria-hidden="true">'+content+'</svg>'
export const moveArt=(h:number,i:number)=>moveMark(autoKits[h][i].art)
export const partIcon=svg(shape('M24 3H40L42 11 49 16 57 14 63 29 56 34 55 41 59 48 46 59 39 54 30 56 24 62 9 54 12 45 7 37 2 34 6 18 15 18 21 13Z','#ff9a32')+shape('M31 16 47 24 47 40 32 48 17 40 17 24Z',gold)+shape('M32 24 40 28V36L32 40 24 36V28Z',ink,2)+shine)
export const lockIcon=svg('<path d="M17 30V20C17 0 47 0 47 20V30" stroke="#161039" stroke-width="14" fill="none"/><path d="M17 30V20C17 0 47 0 47 20V30" stroke="#ece9ff" stroke-width="7" fill="none"/>'+shape('M9 26H55V58H9Z','#fff2a2',4)+shape('M29 37H35V46H29Z',ink))
export const homeIcon=svg(shape('M10 27V57H54V27L32 7Z','#6fdbff')+shape('M3 27 32 3 61 27 55 34 32 15 9 34Z',gold)+shape('M24 57V36H40V57Z','#7564e0'))
