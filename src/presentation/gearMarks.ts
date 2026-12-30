import {gear,grades,colors,sets,type Gear} from '../meta'
import {gearArt} from '../gearArt'
import './gearMarks.css'

const shapes=[
 'M8 1C7 5 13 6 11 10Q15 8 14 5C20 13 12 19 8 19C-1 17 2 10 5 7L6 11Q4 5 8 1Z',
 'M10 1Q2 9 3 13A7 7 0 0 0 17 13Q18 9 10 1ZM5 12Q6 15 10 17Q4 17 5 12Z',
 'M10 1H17L11 8H17L5 19L8 12H3Z',
 'M10 18L2 10C-2 3 6 0 10 6C14 0 22 3 18 10Z',
 'M9 1H11V4H15Q18 4 18 7V15Q18 17 15 17H5Q2 17 2 15V7Q2 4 5 4H9ZM5 8V13H8V8ZM12 8V13H15V8Z',
 'M7 4L18 1V12C18 17 10 18 10 14Q10 11 15 11V6L9 8V15C9 19 2 20 2 16Q2 13 6 13V4Z',
 'M2 2L12 10L2 18V13L7 10L2 7ZM10 14H19V18H10Z',
 'M1 8L5 3H15L19 8L10 19ZM4 8H16L13 5H7ZM8 10L10 16L12 10Z',
 'M10 1A9 9 0 1 0 10 19A9 9 0 1 0 10 1ZM10 5A5 5 0 1 0 10 15A5 5 0 1 0 10 5ZM10 8A2 2 0 1 0 10 12A2 2 0 1 0 10 8Z'
]
const signal={up:'M10 1L19 11H14V19H6V11H1Z',down:'M10 19L1 9H6V1H14V9H19Z',same:'M2 5H18V9H2ZM2 12H18V16H2Z'}
const glyph=(d:string,color:string)=>'url("data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="${color}" fill-rule="evenodd" d="${d}"/></svg>`)+'")'
const marks=sets.map((q,i)=>{
 const color=['#ff7739','#62dfff','#df93ff','#ff80c3','#55fac4','#ffdc57','#c4ff42','#91faff','#ff526c'][i]
 return `<i class="set-stamp" data-set="${i}" aria-hidden="true" title="${q.name}" style='--set-tone:${color};--art:${glyph(shapes[i],color)}'></i>`
})
const arrows=Object.fromEntries(Object.entries(signal).map(([kind,d],i)=>{
 const tint=['#52ff94','#ff6876','#e6e9f9'][i]
 return [kind,`<i class="swap-signal" data-signal="${kind}" aria-hidden="true" style='--art:${glyph(d,tint)};--set-tone:${tint}'></i>`]
}))
export const setMark=(set:number)=>marks[set]
export const signalText=(change:number,worn:boolean)=>worn?'착용 중':change===0?'전투력 동일':'전투력 '+(change>0?'상승 ':'하락 ')+Math.abs(change).toLocaleString('ko-KR')
export const gearRanks=grades.map((_,i)=>['C','R','SR','SSR','L'][i]??'★'.repeat(i-4))
// A fixed-width emblem avoids fallback fonts stretching four stars over +45.
const starInk=gearRanks.map((_,rank)=>{
 const n=rank-4
 if(n<1)return ''
 const marks=Array.from({length:n},(_,i)=>`<path transform="translate(${i*22})" d="M11 0 14.3 7.2 22 8.5 16.2 14.2 17.9 22 11 18.1 4.1 22 5.8 14.2 0 8.5 7.7 7.2Z"/>`).join('')
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n*22} 22" preserveAspectRatio="none">${marks}</svg>`
 return ` data-stars="${n}" style='--stars:${n};--emblem:url("data:image/svg+xml,${encodeURIComponent(svg)}")'`
})
export function gearTile(g:Gear,change:number,worn=false){
 const set=gear[g.id].set,kind=change>0?'up':change<0?'down':'same'
 return `<div class="gear-pic" title="${sets[set].name} · ${grades[g.rank]} ${gear[g.id].name} · ${signalText(change,worn)}" data-rank="${g.rank}" data-change="${change}"${worn?' data-worn':''} style="--grade:${colors[g.rank]}">
  ${gearArt(g.id)}${worn?'':arrows[kind]}
  <div class="gear-flag">${marks[set]}<b class="gear-grade" title="${grades[g.rank]}"${starInk[g.rank]}>${gearRanks[g.rank]}</b><small>+${g.lv}</small></div></div>`
}
export function legend(){
 return `<div class="gear-legend"><b>교체 시 기본 전투력</b>
 <div class="arrow-row"><div>${arrows.up}상승</div><div>${arrows.down}하락</div><div>${arrows.same}동일</div><div><i class="new-gear-key" aria-hidden="true"></i>신규</div></div>
 <p>빨간 점은 새 장비를 누르면 사라져요. 하단 민트색 선은 착용 중인 장비예요. 세트 효과까지 계산해요. 전투 추가 피해는 상세 화면에서 따로 확인하세요.</p>
 <div class="set-index">${sets.map((q,i)=>`<div>${marks[i]}${q.name}</div>`).join('')}</div>
 <p>같은 세트 8부위를 착용하면 효과가 발동해요. 아래쪽에는 세트 문양, 등급, 강화 수치가 나와요.</p></div>`
}
