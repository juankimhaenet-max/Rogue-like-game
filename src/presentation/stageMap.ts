import {rules,sector,endStage,difficulties,clearedAt,canEnter} from '../domain/campaign'
import type {Profile} from '../meta'
import {crewGates} from '../domain/crewAccess'
import {portrait} from '../render'
import {sprite} from './monsters'


// City blocks are fixed per chapter so the same route always has the same landmarks.
function district(chapter:number,points:string[],open:number){
 const palettes=[['#699e73','#99be72'],['#a97e64','#e2b97e'],['#568e9c','#92bbc7'],['#408c9d','#68ccc4'],['#b87957','#e4a267'],['#7775ab','#b2a1ca'],['#6b8180','#9ca99c'],['#6d80ae','#9cbbe1'],['#a16b99','#daa2ba'],['#624969','#b97a89']]
 const [land,park]=palettes[chapter]
 const blocks=Array.from({length:72},(_,i)=>{
  const x=i%9*46-8,y=Math.floor(i/9)*67+4,k=(i*17+chapter*7)%11
  return '<g transform="translate('+x+' '+y+')">'+(k<4?
  '<rect width="40" height="58" rx="6" fill="'+park+'"/><g fill="#377565" stroke="#315d53" stroke-width="2"><circle cx="12" cy="17" r="8"/><circle cx="25" cy="29" r="9"/><circle cx="13" cy="39" r="7"/></g>':
  '<rect width="40" height="58" rx="4" fill="#f4dbc6" opacity=".55"/><path d="M4 6h30v20H4z M5 32h15v20H5z M24 32h11v20H24z" fill="'+(k%2?'#8c6b66':'#667387')+'"/><path d="M4 4h30v17H4z M5 30h15v17H5z M24 30h11v17H24z" fill="'+(k%2?'#e39a77':'#abc1ce')+'"/>')+'</g>'
 }).join('')
 const road=(width:number,color:string,count=points.length)=>'<polyline points="'+points.slice(0,count).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>'
 return '<svg aria-hidden="true" viewBox="0 0 400 528" preserveAspectRatio="none"><rect width="400" height="528" fill="'+land+'"/>'+blocks+
 '<path d="M-30 45 Q310 160 200 265 T440 450" fill="none" stroke="#d1ebd6" stroke-width="42"/><path d="M-30 45 Q310 160 200 265 T440 450" fill="none" stroke="#65bbdf" stroke-width="33"/>'+
 road(25,'#424963')+road(17,'#f7deb0')+road(11,'#35c695',open)+'</svg>'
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
   return {id:start+i+1,x:40+80*col+[0,7,-5,6,-4,0][row],y:44+88*row+Math.round(12*Math.sin(col*1.4+row+chapter))}
  })
  const next=Math.min(run.best+1,endStage*difficulties.length)
  const frontier=Math.floor((next-1)/endStage)
  const pilot=d===0?crewGates.findIndex(g=>g.easyChapter===chapter+1):-1
  const gate=crewGates[pilot]
  const title=gate&&(s.characters.includes(gate.name)?'✓ '+gate.name+' 합류 완료':(chapter+1)+'-'+rules.length+' '+gate.name+' 합류')
  const badge=gate?'<div class="map-recruit"><img alt="" src="'+portrait(pilot)+'">'+title+'</div>':''
  view.innerHTML=`<div class="map-summary landscape" data-area="${chapter}"><span>${difficulties[d].name}　${cleared} / ${endStage}${gate?'':' 구역 해방'}</span>${badge}</div>
   <div class="difficulty-list">${difficulties.map((item,i)=>'<button data-d="'+i+'" aria-pressed="'+(i===d)+'" '+(canEnter(run,i,1)?'':'disabled')+'>'+item.name+'</button>').join('')}</div>
   <div class="map-title"><button aria-label="이전 챕터">‹</button><select aria-label="챕터 선택">${rules.chapters.map(([title],i)=>'<option value="'+i+'" '+(i===chapter?'selected':'')+'>'+(i+1)+'장 · '+title+'</option>').join('')}</select><button aria-label="다음 챕터">›</button></div>
   <div class="map-key">${count}/30 해방 · 첫 돌파 보상 ×${d+1} · 구역을 눌러 이동</div>
   <div class="trail">${district(chapter,nodes.map(p=>p.x+','+p.y),Math.min(30,count+1))}
   ${nodes.map(({id,x,y},i)=>{
    const state=d===run.difficulty&&id===current.n&&run.cleared<endStage?'현재':id<=cleared?'해방':canEnter(run,d,id)?'도전':'잠김'
    return '<button data-node="'+id+'" style="left:'+x/4+'%;top:'+y/5.28+'%" data-state="'+state+'" aria-label="'+(i+1)+'구역 '+state+(id%5?'':' 보스')+'" '+(state==='잠김'||state==='현재'?'disabled':'')+'>'+(i+1)+(id%5?'':'<svg class="boss-pin" viewBox="0 0 24 20"><path fill="#ffce38" stroke="#71233b" stroke-width="2" d="M4 17 1 4 8 9 12 2 16 9 23 4 20 17Z"/></svg>')+'</button>'
   }).join('')}</div>
   <div class="map-boss">${sprite(chapter,false,color)}${sprite(chapter,true,color)}<div>${name}<br>보스 · ${boss}</div><button data-here>내 위치</button></div>
   <button class="frontier">${next===run.best?'마지막 구역 재도전':'최고 도전 구역'} · ${difficulties[frontier].name} ${Math.floor((next-1)%endStage/rules.length)+1}-${(next-1)%rules.length+1}</button>`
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
