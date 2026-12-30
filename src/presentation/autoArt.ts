import {autoKits} from '../domain/pilotGrowth'
import {ability} from '../ability'

const shape=(d:string,color:string,weight=3)=>'<path d="'+d+'" fill="'+color+'" stroke="#181234" stroke-width="'+weight+'" stroke-linejoin="round" stroke-linecap="round"/>'
const shine='<path d="m49 4 2.5 7L59 14l-7.5 3L49 24l-2.5-7L39 14l7.5-3Z" fill="#fffbd2"/>'
const gold='#ffce45',white='#fffeee',ink='#221337'
const star='M31 4 40 22 60 25 45 39 49 59 31 49 12 59 16 38 3 25 23 22Z'
const key=(x:number,y:number,turn:number,color:string,icon:string)=>
 '<g transform="translate('+x+' '+y+') rotate('+turn+')">'+shape('M-16 -10Q-16 -15 -11 -15H11Q16 -15 16 -10V11Q16 18 10 18H-10Q-16 18 -16 11Z',color)+shape('M-15 -9Q-15 -15 -10 -15H10Q15 -15 15 -10V6Q15 11 10 11H-10Q-15 11 -15 5Z',white,2)+shape(icon,ink,2)+'</g>'
const arrow='M9 -7V2H-4V6L-10 0L-4 -6V-2H5V-7Z'
const bolt='M35 10 19 36H29L24 55 45 27H33L39 10Z'
const drop='M31 4Q36 17 48 31C63 63 7 69 12 36Q14 25 31 4Z'
const note='M24 17 53 8V40C54 51 33 53 35 43Q36 36 46 36V21L30 26V47C31 59 9 63 11 51Q12 45 24 44Z'
const svg=(content:string)=>'<svg viewBox="0 0 64 64" class="auto-glyph" aria-hidden="true">'+content+'</svg>'
const inks=['#49f4ff','#ff4e9b','#ffe946']
const figures:Record<string,string>={
 twin:key(22,23,-14,'#50deff','M-7 -2H7M0 -9V5')+key(40,39,14,'#49e8cc',arrow),
 back:shape('M58 12V51H21L4 32 21 12Z','#51bdfb')+shape('M26 20 35 28 44 20 49 25 40 33 48 41 43 46 35 38 27 46 22 41 30 33 21 25Z',white,2)+shine,
 guard:shape('M32 3 Q46 11 57 11L54 38Q48 54 32 61Q15 54 9 38L6 11Q20 11 32 3Z','#41edbe')+shape(bolt,gold)+shine,
 keys:key(39,20,15,'#ff6d68',arrow)+key(23,36,-12,'#ffb93e',arrow)+shape('M44 38 62 27 55 44 62 51 43 56Z',gold),
 crash:shape(star,gold)+key(32,29,-14,'#fe4d60',arrow)+shine,
 drops:inks.map((color,i)=>'<g transform="translate('+(i===1?17:19*i)+' '+(i===1?23:4)+') scale(.55)">'+shape(drop,color,5)+'</g>').join('')+shine,
 mark:shape('M29 16 36 4 41 17 56 10 50 26 62 33 46 39 49 58 32 48 20 58 18 42 2 37 14 25 5 9Z','#c4ff4e')+shape('M20 30 28 37 44 19 49 26 29 46 16 36Z',white),
 rain:shape('M10 31Q1 14 17 14Q26 -3 41 11Q61 9 57 30Z','#a98cff')+inks.map((color,i)=>shape('M'+(16+i*17)+' 34l-11 18 7 5 10-18Z',color,2)).join(''),
 bomb:shape('M24 17 22 10 36 7 39 16Q58 20 55 42C50 67 9 66 7 38Q7 23 24 17Z','#ff5f89')+shape('M14 31Q20 34 24 24T39 30L50 26 48 42Q42 53 27 47T14 31Z','#67efff',2)+shine,
 prism:['#ff5670','#ffcc49','#70f197','#75caff'].map((c,i)=>'<path d="M'+(5+6*i)+' 49Q32 '+(-28+13*i)+' '+(59-6*i)+' 49" stroke="'+c+'" stroke-width="7" fill="none" stroke-linecap="round"/>').join('')+shine,
 notes:shape(note,'#59f2ff')+shape('M12 5 15 14 23 17 15 20 12 29 8 20 1 17 8 14Z',gold,2)+shine,
 bass:shape('M16 5H48Q53 5 53 10V54Q53 59 48 59H16Q10 59 10 53V11Q10 5 16 5Z','#a778f6')+'<circle cx="31" cy="36" r="17" fill="#241352"/><circle cx="31" cy="36" r="9" fill="#f679ff"/>'+shape('M21 11H42V16H21Z',white,2)+shine,
 heart:shape('M32 57Q-7 28 10 12Q21 3 32 16Q43 2 54 12Q71 27 32 57Z','#ff5289')+shape('M27 20H37V28H45V38H37V46H27V38H19V28H27Z',white,2),
 loop:shape('M49 4 62 16 49 28V21H20Q11 21 12 34L4 36Q2 12 20 12H49ZM15 60 2 48 15 36V43H44Q53 43 52 30L60 28Q62 52 44 52H15Z','#ff6abc')+'<g transform="translate(16 14) scale(.52)">'+shape(note,gold,4)+'</g>',
 meteor:shape('M16 25 43 2 39 16 61 5 45 30 56 26 35 49Z','#ff655c')+'<g transform="translate(0 17) scale(.74)">'+shape(star,gold,4)+'</g>'+shine
}
export function moveArt(h:number,i:number){
 if(!i)return ability(h)
 return svg(figures[autoKits[h][i].art])
}
export const partIcon=svg(shape('M24 3H40L42 11 49 16 57 14 63 29 56 34 55 41 59 48 46 59 39 54 30 56 24 62 9 54 12 45 7 37 2 34 6 18 15 18 21 13Z','#ff9a32')+shape('M31 16 47 24 47 40 32 48 17 40 17 24Z',gold)+shape('M32 24 40 28V36L32 40 24 36V28Z',ink,2)+shine)
export const lockIcon=svg('<path d="M17 30V20C17 0 47 0 47 20V30" stroke="#161039" stroke-width="14" fill="none"/><path d="M17 30V20C17 0 47 0 47 20V30" stroke="#ece9ff" stroke-width="7" fill="none"/>'+shape('M9 26H55V58H9Z','#fff2a2',4)+shape('M29 37H35V46H29Z',ink))
export const homeIcon=svg(shape('M10 27V57H54V27L32 7Z','#6fdbff')+shape('M3 27 32 3 61 27 55 34 32 15 9 34Z',gold)+shape('M24 57V36H40V57Z','#7564e0'))
