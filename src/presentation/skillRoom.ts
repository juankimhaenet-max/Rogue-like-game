import {menuHeader} from './menuHeader'
import {skillText} from './skillText'
import {slotted,nextTraining} from '../domain/training'
import signatures from '../data/signatures.json'
import {heroes,skills,type Profile} from '../meta'
import {ability} from '../ability'
import weapons from '../data/weapons.json'
import {weaponOf} from '../domain/encounter'
import {canEquipSkill,canEquipWeapon,traitText} from '../domain/traits'

export function skillRoom(panel:HTMLElement,s:Profile,save:()=>void,open:(tab:number)=>void){
 const r=s.run,hero=r.pilot
 const level=(i:number)=>Math.floor(r.research[i]/50)
 const allowed=(i:number)=>canEquipSkill(hero,i)
 let pending=-1,owned=false
 panel.className='skill-room rush-panel'
 const pilot=heroes[hero]
 panel.innerHTML=`<article>
 ${menuHeader('skills','스킬',pilot.name+' · 훈련과 편성은 자동 전투 전용')}
 <nav class="skill-links"><button aria-pressed="true">자동 편성</button><button>출격 특성</button><button>스킬 도감</button><button>진화</button></nav>
 <div class="sr-line"><b>주 무기 · 자동 전투</b><button id="sr-reset">${pilot.name} 기본 무기</button></div>
 <div class="sr-arms"></div><div class="sr-info"></div>
 <div class="sr-line"><b>자동 스킬 <em></em></b><button id="sr-sort">높은 레벨로 편성</button></div>
 <div class="sr-set"></div>
 <div class="sr-tip" aria-live="polite"></div>
 <div class="sr-train"><div><b>집중 훈련</b><small></small></div><select aria-label="자동 전투 훈련 대상"></select></div>
 <details><summary>${pilot.skill} · ${traitText[hero]} <span>설명</span></summary>
 <p>${signatures[hero].summary} 출격에서는 ${weapons[pilot.weapon].name}로 시작해요.</p>대원마다 자동 전투용 무기를 따로 기억해요. 자동 전투 중 6초마다 1점씩 얻고, 50점마다 한 단계씩 최대 5레벨까지 성장해요. 새 스킬은 빈칸에 자동으로 들어가요. 출격에서는 매 판 새로 배워요.</details>
 <div class="sr-filter"><button>전체</button><button>사용 가능</button></div>
 <div class="skill-list"></div></article>`
 const el=(q:string)=>panel.querySelector<HTMLElement>(q)!
 panel.querySelectorAll<HTMLButtonElement>('.skill-links button').forEach((b,i)=>b.onclick=()=>{
  if(i)open([0,4,6,7][i])
  else el('.skill-list').scrollTop=0
 })
 const target=panel.querySelector('select')!
 function optionText(i:number){
  const option=target.options[i]
  option.text=skills[i].name+' · '+r.research[i]+'/250'+(!allowed(i)?' (근접 불가)':level(i)===5?' (완료)':'')
  option.disabled=!allowed(i)||level(i)===5
 }
 skills.forEach((_,i)=>{target.add(new Option('',String(i)));optionText(i)})
 target.value=String(r.trainingTarget)
 target.onchange=()=>{r.trainingTarget=Number(target.value);save();pending=-1;draw(skills[r.trainingTarget].name+' 훈련 중 · 메뉴에서도 계속돼요')}
 const order=skills.map(d=>d.id)
 let available:number[]=[],points=-1
 function countdown(){
  const i=r.trainingTarget,seconds=Math.ceil((50-r.research[i]%50)*6-r.seconds%6)
  const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  const text=!allowed(i)?'대상 변경':level(i)===5?'훈련 완료':(level(i)?'강화 ':'해금 ')+time
  const label=el('.sr-train small')
  if(label.textContent!==text)label.textContent=text
 }
 function draw(message=''){
  order.sort((a,b)=>r.research[b]-r.research[a]||a-b)
  available=order.filter(i=>allowed(i)&&level(i))
  points=r.research[r.trainingTarget]
  countdown()
  const w=weaponOf(s)
  el('.sr-arms').innerHTML=weapons.map((d,i)=>'<button title="'+(i<3?heroes[i].name+' 전용':d.name)+'" aria-label="'+d.name+'" aria-pressed="'+(w===i)+'" '+(canEquipWeapon(hero,i)?'':'disabled')+'>'+ability(i)+'</button>').join('')
  el('.sr-info').innerHTML='<b>'+weapons[w].name+'</b><span>'+(w===hero?pilot.name+' 전용 · ':'')+weapons[w].desc+'</span>'
  const equipped=slotted(r)
  el('.sr-line em').textContent=equipped.length+'/3'
  el('.sr-set').innerHTML=Array.from({length:3},(_,k)=>{
   const i=equipped[k]
   return i===undefined?'<button disabled><span>＋</span> 빈칸</button>':'<button>'+ability(i+12)+'<div>'+skills[i].name+'<br>'+(pending>=0?'여기로 교체':'Lv.'+level(i))+'</div></button>'
  }).join('')
  const suggestion=nextTraining(r),tip=el('.sr-tip')
  const help=equipped.length<r.skills.length?'리프가 쓸 수 없는 근접 스킬은 제외했어요':available.length?'목록에서 장착 · 위 칸을 누르면 해제':'6초마다 1점 · 50점에 첫 스킬 자동 장착'
  tip.textContent=pending>=0?skills[pending].name+' → 바꿀 칸을 누르세요':message||help
  if(suggestion>=0&&pending<0){
   const next=document.createElement('button')
   next.id='sr-next'
   next.textContent=(!allowed(r.trainingTarget)?'근접 훈련 불가':'훈련 완료')+' · '+skills[suggestion].name+' 훈련 시작 ›'
   next.onclick=()=>{target.value=String(suggestion);target.dispatchEvent(new Event('change'))}
   tip.replaceChildren(next)
  }
  const buttons=panel.querySelectorAll('.sr-filter button')
  buttons[0].textContent='전체 '+skills.length
  buttons[1].textContent='사용 가능 '+available.length
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===Number(owned))))
  el('#sr-sort').toggleAttribute('disabled',!available.length)
  el('.skill-list').innerHTML=(owned?available:order).map(i=>{
   const d=skills[i],lv=level(i),on=equipped.includes(i),n=r.research[i]%50
   const action=on?'해제':!allowed(i)?'근접 불가':!lv?i===r.trainingTarget?'훈련 중':'훈련':pending===i?'취소':equipped.length===3?'교체':'장착'
   return '<button data-skill="'+i+'" data-training="'+(i===r.trainingTarget&&lv<5&&allowed(i))+'" aria-pressed="'+on+'" '+(!allowed(i)?'disabled':'')+'>'+ability(i+12)+
   '<div><strong>'+d.name+(lv?' Lv.'+lv:'')+'</strong> <span>'+skillText(i,lv||1,5)+'</span>'+
   '<div><progress max="50" value="'+(lv===5?50:n)+'"></progress> '+(lv===5?'최고 단계':(lv?'강화':'해금')+'까지 '+(50-n)+'점')+'</div></div><b>'+action+'</b></button>'
  }).join('')||'아직 배운 스킬이 없어요. 50점을 모아 해금하세요.'
  el('.sr-arms').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>arm(i))
  el('.sr-set').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{
   const next=equipped.slice()
   if(pending<0)next.splice(k,1)
   else next[k]=pending
   equip(next)
  })
  el('.skill-list').querySelectorAll('button').forEach(b=>b.onclick=()=>{
   const i=Number(b.dataset.skill)
   if(!level(i)&&allowed(i)){
    target.value=String(i);target.dispatchEvent(new Event('change'));return
   }
   if(equipped.includes(i))equip(equipped.filter(x=>x!==i))
   else if(equipped.length<3)equip([...equipped,i])
   else {pending=pending===i?-1:i;draw()}
  })
 }
 function arm(i:number){if(i!==-1&&!canEquipWeapon(hero,i))return;r.primary[hero]=r.weapon=i;save();draw('주 무기를 변경했어요')}
 function equip(ids:number[]){r.skills=ids;pending=-1;save();draw('자동 전투에 적용했어요')}
 el('#sr-reset').onclick=()=>arm(-1)
 el('#sr-sort').onclick=()=>equip(available.slice(0,3))
 panel.querySelectorAll<HTMLButtonElement>('.sr-filter button').forEach((b,k)=>b.onclick=()=>{
  owned=!!k;pending=-1;draw();el('.skill-list').scrollTop=0
 })
 draw()
 return ()=>{
  countdown()
  const i=r.trainingTarget,next=r.research[i]
  if(next===points)return
  optionText(i)
  if(Math.floor(points/50)!==level(i)){
   const result=level(i)===5?'훈련 완료 · 다음 대상을 골라주세요':skills[i].name+' Lv.'+level(i)+(r.skills.includes(i)?' · 전투에 적용됨':' · 장착할 수 있어요')
   draw(result)
   return
  }
  points=next
  const meter=panel.querySelector<HTMLProgressElement>('[data-skill="'+i+'"] progress')
  if(meter){
   meter.value=next%50
   meter.nextSibling!.textContent=' '+(level(i)?'강화':'해금')+'까지 '+(50-next%50)+'점'
  }
 }
}
