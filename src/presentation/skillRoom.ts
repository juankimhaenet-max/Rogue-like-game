import {menuHeader} from './menuHeader'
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
 ${menuHeader('skills','스킬',pilot.name+' · '+pilot.job+' / 자동 전투')}
 <nav class="skill-links"><button aria-pressed="true">편성</button><button>특성</button><button>스킬 도감</button><button>진화</button></nav>
 <div class="sr-line"><b>주 무기</b><button id="sr-reset">${pilot.name} 기본 무기</button></div>
 <div class="sr-arms"></div><div class="sr-info"></div>
 <div class="sr-line"><b>자동 스킬 <em></em></b><button id="sr-sort">높은 레벨로 편성</button></div>
 <div class="sr-set"></div>
 <div class="sr-tip" aria-live="polite"></div>
 <div class="sr-train"><div><b>집중 훈련</b><small>6초마다 1점</small></div><select aria-label="자동 전투 훈련 대상"></select></div>
 <details><summary>${pilot.skill} · ${traitText[hero]} <span>설명</span></summary>
 <p>${signatures[hero].summary} 출격에서는 ${weapons[pilot.weapon].name}로 시작해요.</p>대원마다 자동 전투용 무기를 따로 기억해요. 훈련은 자동 전투에만 적용돼요. 50점마다 한 단계씩 최대 5레벨까지 성장하고, 새 스킬은 빈칸에 자동으로 들어가요.</details>
 <div class="sr-filter"><button>전체</button><button>사용 가능</button></div>
 <div class="skill-list"></div></article>`
 const el=(q:string)=>panel.querySelector<HTMLElement>(q)!
 panel.querySelectorAll<HTMLButtonElement>('.skill-links button').forEach((b,i)=>b.onclick=()=>{
  if(i)open([0,4,6,7][i])
  else el('.skill-list').scrollTop=0
 })
 const target=panel.querySelector('select')!
 skills.forEach((d,i)=>{
  const option=new Option(d.name+' · '+r.research[i]+'/250'+(!allowed(i)?' (근접 불가)':level(i)===5?' (완료)':''),String(i))
  option.disabled=!allowed(i)||level(i)===5
  target.add(option)
 })
 target.value=String(r.trainingTarget)
 target.onchange=()=>{r.trainingTarget=Number(target.value);save();pending=-1;draw('대기화면에서 '+skills[r.trainingTarget].name+' 훈련 중')}
 const order=skills.map(d=>d.id).sort((a,b)=>r.research[b]-r.research[a])
 const available=order.filter(i=>allowed(i)&&level(i))
 function draw(message=''){
  const w=weaponOf(s)
  el('.sr-arms').innerHTML=weapons.map((d,i)=>'<button aria-label="'+d.name+'" aria-pressed="'+(w===i)+'" '+(canEquipWeapon(hero,i)?'':'disabled')+'>'+ability(i)+'</button>').join('')
  el('.sr-info').innerHTML='<b>'+weapons[w].name+'</b><span>'+(hero===2&&w===1?'물감을 멀리 쏴요. 근접 타격은 없어요.':weapons[w].desc)+'</span>'
  el('.sr-line em').textContent=r.skills.filter(allowed).length+'/3'
  el('.sr-set').innerHTML=Array.from({length:3},(_,k)=>{
   const i=r.skills[k]
   return i===undefined?'<button disabled><span>＋</span> 빈칸</button>':'<button>'+ability(i+12)+'<div>'+skills[i].name+'<br>'+(pending>=0?'여기로 교체':allowed(i)?'Lv.'+level(i):'근접 불가')+'</div></button>'
  }).join('')
  el('.sr-tip').textContent=pending>=0?skills[pending].name+' → 바꿀 칸을 누르세요':message||(!allowed(r.trainingTarget)||level(r.trainingTarget)===5?'훈련 중지 · 다른 훈련 대상을 선택하세요':available.length?'목록에서 장착 · 위 칸을 누르면 해제':'훈련 대상을 고르고 전투 대기화면으로 돌아가세요')
  const buttons=panel.querySelectorAll('.sr-filter button')
  buttons[0].textContent='전체 '+skills.length
  buttons[1].textContent='사용 가능 '+available.length
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===Number(owned))))
  el('#sr-sort').toggleAttribute('disabled',!available.length)
  el('.skill-list').innerHTML=(owned?available:order).map(i=>{
   const d=skills[i],lv=level(i),on=r.skills.includes(i),n=r.research[i]%50
   const action=on?'해제':!allowed(i)?'근접 불가':!lv?i===r.trainingTarget?'훈련 중':'훈련':pending===i?'취소':r.skills.length===3?'교체':'장착'
   return '<button data-skill="'+i+'" data-training="'+(i===r.trainingTarget&&lv<5)+'" aria-pressed="'+on+'" '+(!on&&!allowed(i)?'disabled':'')+'>'+ability(i+12)+
   '<div><strong>'+d.name+(lv?' Lv.'+lv:'')+'</strong> <span>'+d.desc+'</span>'+
   '<div><progress max="50" value="'+(lv===5?50:n)+'"></progress> '+(lv===5?'최고 단계':(lv?'강화':'해금')+'까지 '+(50-n)+'점')+'</div></div><b>'+action+'</b></button>'
  }).join('')||'아직 배운 스킬이 없어요. 50점을 모아 해금하세요.'
  el('.sr-arms').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>arm(i))
  el('.sr-set').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{
   const next=r.skills.slice()
   if(pending<0)next.splice(k,1)
   else next[k]=pending
   equip(next)
  })
  el('.skill-list').querySelectorAll('button').forEach(b=>b.onclick=()=>{
   const i=Number(b.dataset.skill)
   if(!level(i)&&allowed(i)){
    target.value=String(i);target.dispatchEvent(new Event('change'));return
   }
   if(r.skills.includes(i))equip(r.skills.filter(x=>x!==i))
   else if(r.skills.length<3)equip([...r.skills,i])
   else {pending=pending===i?-1:i;draw()}
  })
 }
 function arm(i:number){r.primary[hero]=r.weapon=i;save();draw('주 무기를 변경했어요')}
 function equip(ids:number[]){r.skills=ids;pending=-1;save();draw('자동 전투에 적용했어요')}
 el('#sr-reset').onclick=()=>arm(-1)
 el('#sr-sort').onclick=()=>equip(available.slice(0,3))
 panel.querySelectorAll<HTMLButtonElement>('.sr-filter button').forEach((b,k)=>b.onclick=()=>{
  owned=!!k;pending=-1;draw();el('.skill-list').scrollTop=0
 })
 draw()
}
