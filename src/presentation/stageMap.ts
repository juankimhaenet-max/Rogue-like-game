import {rules,sector,endStage,difficulties,clearedAt,canEnter} from '../domain/campaign'
import type {Profile} from '../meta'
import {chapterGift,crewGates} from '../domain/crewAccess'
import {portrait} from '../render'
import {sprite} from './monsters'
import {concertScene,stub} from './concertBook'
import {routeSummary,scout} from './scout'
import {chapters} from '../domain/concert'


// Route and station buttons have one source of coordinates. The chapter art
// stays under the route so it cannot intercept a tap or imply a false exit.
function district(points:string[],open:number){
 const path=points.join(' ')
 return `<svg aria-hidden="true" viewBox="0 0 400 528" preserveAspectRatio="none" fill="none" stroke-linejoin="round" stroke-linecap="round">
  <polyline stroke="#081426" stroke-width="14" points="${path}"/>
  <polyline stroke="#94acc6" stroke-width="5" stroke-dasharray="5 10" points="${path}"/>
  ${open>1?`<polyline class="linked" stroke="#48efd1" stroke-width="7" points="${points.slice(0,open).join(' ')}"/>`:''}
 </svg>`
}
export function stageMap(dialog:HTMLDialogElement,s:Profile,go:(d:number,n:number)=>void){
 const run=s.run,current=sector(run)
 let chapter=current.chapter,d=run.difficulty
 dialog.classList.add('stage-map')
 dialog.setAttribute('aria-label','스테이지 맵')
 const view=document.createElement('div')
 dialog.append(view)
 function draw(){
  const [name,boss,,color]=rules.chapters[chapter]
  const start=chapter*rules.length,cleared=clearedAt(run,d)
  const count=Math.max(0,Math.min(rules.length,cleared-start))
  const nodes=Array.from({length:rules.length},(_,i)=>{
   const row=Math.floor(i/5),col=row%2?4-i%5:i%5
   return {id:start+i+1,x:40+80*col+[0,5,-3,5,-3,0][row],y:Math.round(50+85.6*row+6*Math.sin(col*1.4+row+chapter))}
  })
  const next=Math.min(run.best+1,endStage*difficulties.length)
  const frontier=Math.floor((next-1)/endStage)
  const pilot=d===0?crewGates.findIndex(g=>g.easyChapter===chapter+1):-1
  const gate=crewGates[pilot]
  const title=gate&&(s.run.best>=gate.required?'✓ '+gate.name+' 합류 완료':(chapter+1)+'-'+rules.length+' '+gate.name+' '+chapterGift(s,pilot).replace('레드다이아','레드'))
  const badge=gate?'<div class="map-recruit"><img alt="" src="'+portrait(pilot)+'">'+title+'</div>':''
  view.innerHTML=`<div class="map-summary landscape" data-area="${chapter}">${concertScene(chapter,count===rules.length)}
    <div class="map-marquee"><small>${difficulties[d].name}　${cleared} / ${endStage} 구역 해방</small><strong>${chapters[chapter].title}</strong></div>${badge||stub}</div>
   <div class="difficulty-list">${difficulties.map((item,i)=>'<button data-d="'+i+'" aria-pressed="'+(i===d)+'" '+(canEnter(run,i,1)?'':'disabled')+'>'+item.name+'</button>').join('')}</div>
   <div class="map-title"><button aria-label="이전 챕터">‹</button><select aria-label="챕터 선택">${rules.chapters.map(([title],i)=>'<option value="'+i+'" '+(i===chapter?'selected':'')+'>'+(i+1)+'장 · '+title+'</option>').join('')}</select><button aria-label="다음 챕터">›</button></div>
   <button class="map-key" data-scout aria-label="구역 난이도와 돌파 보상">${routeSummary(s,d,start+Math.min(count+1,rules.length))}</button>
   <div class="trail" style="--sector-x:${chapter%5*25}%;--sector-y:${Math.floor(chapter/5)*100}%">${district(nodes.map(p=>p.x+','+p.y),Math.min(rules.length,count+1))}
   ${nodes.map(({id,x,y},i)=>{
    const state=d===run.difficulty&&id===current.n&&run.cleared<endStage?'현재':id<=cleared?'해방':canEnter(run,d,id)?'도전':'잠김'
    return '<button data-node="'+id+'" style="left:'+x/4+'%;top:'+y/5.28+'%" data-state="'+state+'" '+(state==='현재'?'aria-current="step" ':'')+'aria-label="'+(i+1)+'구역 '+state+(id%5?'':' 보스')+'" '+(state==='잠김'||state==='현재'?'disabled':'')+'>'+(i+1)+(id%5?'':'<svg aria-hidden="true" class="boss-pin" viewBox="0 0 26 22"><path fill="#ffc246" stroke="#391c2d" stroke-linejoin="round" stroke-width="2.3" d="M4.5 19 1.5 5 9 10 13 2 17 10 24.5 5 21.5 19Z"/><path fill="#fff3af" d="m4 9 5 3 4-6 4 6 5-3-3 6H7Z"/><path fill="#ff4459" d="m13 10 2.6 3.5L13 17l-2.6-3.5Z"/></svg>')+'</button>'
   }).join('')}</div>
   <div class="map-boss">${sprite(chapter,false,color)}${sprite(chapter,true,color)}<div>${name}<br>보스 · ${boss}</div><button data-here>내 위치</button></div>
   <button class="frontier">${next===run.best?'마지막 구역 재도전':'최고 도전 구역'} · ${difficulties[frontier].name} ${Math.floor((next-1)%endStage/rules.length)+1}-${(next-1)%rules.length+1}</button>`
  view.querySelector<HTMLButtonElement>('[data-scout]')!.onclick=()=>scout(s,d,start+Math.min(count+1,rules.length))
  if(gate)view.querySelector('[data-node="'+gate.required+'"]')!.setAttribute('aria-description',title)
  const [prev,after]=view.querySelectorAll<HTMLButtonElement>('.map-title button')
  prev.disabled=chapter===0;after.disabled=chapter===rules.chapters.length-1
  prev.onclick=()=>{chapter--;draw()}
  after.onclick=()=>{chapter++;draw()}
  view.querySelector('select')!.onchange=e=>{chapter=Number((e.target as HTMLSelectElement).value);draw()}
  view.querySelectorAll<HTMLButtonElement>('[data-d]').forEach((b,i)=>b.onclick=()=>{
   d=i;chapter=Math.min(rules.chapters.length-1,Math.floor(clearedAt(run,d)/rules.length));draw()
  })
  view.querySelectorAll<HTMLButtonElement>('[data-node]').forEach(b=>b.onclick=()=>go(d,Number(b.dataset.node)))
  view.querySelector<HTMLButtonElement>('[data-here]')!.onclick=()=>{chapter=current.chapter;d=run.difficulty;draw()}
  view.querySelector<HTMLButtonElement>('.frontier')!.onclick=()=>{
   if(run.difficulty===frontier&&current.n===(next-1)%endStage+1&&run.cleared<endStage)dialog.close()
   else go(frontier,(next-1)%endStage+1)
  }
 }
 draw()
}
