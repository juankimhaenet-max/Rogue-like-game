import {stageMap} from './stageMap'
import {openDetail} from './dock'
import {traitText,canEquipWeapon,canEquipSkill} from '../domain/traits'
import {encounter,weaponOf} from '../domain/encounter'
import {sprite} from './monsters'
import weapons from '../data/weapons.json'
import {grades,heroes,skills,gear,type Profile} from '../meta'
import {ability} from '../ability'
import {endStage,rules,rebirth,tier} from '../domain/campaign'
import {status} from '../application/expedition'
import {portrait} from '../render'



export function city(){
 return `<div class="operation"><div class="identity"><b></b><small></small></div><div class="meter"><div></div></div></div>
 <div class="city-run">
 <div class="horizon"></div><div class="rack"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="trackway"></div>
 <header><button class="map-open" data-action="map" aria-label="스테이지 맵"><small></small><h2></h2><span>지도 ›</span></button><p></p></header>
 <div class="pilot-unit"><img alt=""><div class="nameplate"></div><div class="pilot-life"><div class="life-fill"></div></div></div>
 <div class="mobs"></div><canvas width="1280" height="640" class="battle-layer"></canvas>
 <div class="route"><div></div><div class="meter"><div></div></div></div>
 </div>
 <div class="command"><button data-action="story">작전 기록</button><button data-action="skills">스킬 연구</button><button data-action="rebirth">환생</button></div>
 <div class="brief"><div class="mission"><b></b><small></small></div><p aria-live="polite"></p></div>`
}
function setText(el:Element,str:string){if(el.textContent!==str)el.textContent=str}
export function update(root:HTMLElement,s:Profile,message:string){
 const r=s.run,t=status(s),done=r.cleared===endStage
 const find=(selector:string)=>root.querySelector<HTMLElement>(selector)!
 const num=(n:number)=>n.toLocaleString('ko-KR')
 const fight=encounter(s)
 const panel=find('.city-run')
 panel.classList.toggle('server',t.part===30&&!done&&!r.stuck)
 panel.dataset.area=String(t.chapter)

 panel.style.setProperty('--signal',t.story[3])
 panel.classList.toggle('boss',t.boss&&!r.stuck)
 const hero=heroes[r.pilot]
 const picture=(selector:string,url:string)=>{
  const img=find(selector) as HTMLImageElement
  if(img.getAttribute('src')!==url)img.src=url
 }
 picture('.pilot-unit img',portrait(hero.id))
 setText(find('.nameplate'),hero.name)
 panel.dataset.weapon=String(hero.weapon)
 setText(find('.identity b'),'Lv.'+t.lv+'　전투력 '+num(t.power))
 setText(find('.identity small'),'EXP '+num(t.xp)+' / '+num(t.need))
 find('.operation .meter div').style.width=100*t.xp/t.need+'%'
 setText(find('.city-run header small'),done?'SYSTEM RESTORED':'CH. '+(t.chapter+1)+'-'+t.part)
 setText(find('.city-run h2'),done?'세계 제어권 복구 완료':t.story[0])
 setText(find('.city-run header p'),done?'AI의 지배가 끝났다. 이제 우리가 결정한다.':t.n===1?'AI가 세상을 지배한다고? 내가 막을게!':t.story[2])
 const counter=fight?(t.boss?'보스 '+Math.ceil(30-r.attempt)+'초 · HP '+Math.ceil(100*(1-r.progress))+'%':'처치 '+fight.g.kills+' / '+fight.goal):''
 setText(find('.route>div:first-child'),done?'전 구역 해방 · 자동 사냥':r.stuck?'돌파 실패 · '+Math.ceil(fight?.retry||0)+'초 후 재도전':weapons[weaponOf(s)].name+'　 /　'+counter)
 find('.route .meter div').style.width=(done?100:r.progress*100)+'%'
 const grade=tier(r.peak),next=rules.thresholds[grade+1]
 setText(find('.mission b'),grades[grade]+' 장비 파밍')
 setText(find('.mission small'),next?grades[grade+1]+'까지 '+num(next-r.peak):'합성으로 초월 획득')
 setText(find('.brief p'),message||'서바이벌 · 5분 생존 + 보스 2분 / 상위 장비 도전')
 setText(find('[data-action="rebirth"]'),r.cleared<rules.rebirthAt?'8장 후 환생':'환생 가능 ×'+r.cycles)
 const short=(n:number)=>n<10000?num(n):Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n)
 for(const [key,n] of [['blue',s.alloy],['red',s.core]] as const){
  const el=find('.wallet-'+key)
  setText(el,short(n))
  el.title=(key==='blue'?'다이아 ':'레드다이아 ')+num(n)
 }
 const coin=find('.lobby-top b')
 coin.title='골드 '+num(s.gold)
 if(coin.lastChild?.nodeType===3)coin.lastChild.textContent=short(s.gold)+' G'
}

export function details(action:string,s:Profile,save:()=>void,back:()=>void){
 const r=s.run,t=status(s)
 const dialog=document.createElement('dialog')
 dialog.className='story-detail'
 const button=(label:string,fn:()=>void)=>{
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;dialog.append(b);return b
 }
 if(action==='wallet'){
  dialog.innerHTML='<h2>내 재화</h2><div class="log">골드　'+s.gold.toLocaleString()+'<br><small>영구 강화 · 장비와 대원 성장</small></div><div class="log">다이아　'+s.alloy.toLocaleString()+'<br><small>장비 강화 · 대원 승성 · 유물 복원</small></div><div class="log">레드다이아　'+s.core.toLocaleString()+'<br><small>고급 합성 · 특수 제작 · 각성 · 유물 승급</small></div>'
 }else if(action==='map'){stageMap(dialog,r)}else if(action==='story'){
 dialog.innerHTML='<small>NEON RUSH　 /　작전 기록</small><h2>AI의 세계 지배를 막아라!</h2><p>“뭐? AI가 세계를 지배하기 직전이라고? 내가 구하지!”<br>오픈아이에이, 엠트로픽, Y의 서버를 돌파해 통합 명령을 멈춰라.</p><b>최고 기록 '+r.best+' / '+endStage+'　기본 전투력 '+t.base+'</b><p>지금까지 가장 높은 기본 전투력 '+r.peak+' 기준으로 장비가 나옵니다. 환생 배율은 제외됩니다.</p>'+
 rules.chapters.map(([title,boss],i)=>'<div class="log">'+sprite(i,true,rules.chapters[i][3])+(i+1)+'. '+title+'　'+(r.cleared>=(i+1)*rules.length?'해방':i===t.chapter?'진행 중':'대기')+'<br><small>보스 · '+boss+'</small></div>').join('')+
 '<p>접속을 종료해도 최대 12시간 동안 70% 효율로 보상을 모읍니다. 다시 접속하면 자동 수령합니다.</p>'
 }else if(action==='skills'){
 const gun=s.bag.find(x=>x.uid===s.load[0])
 dialog.innerHTML='<h2>자동 전투 편성</h2><p>'+traitText[r.pilot]+'<br>주 무기 · '+weapons[weaponOf(s)].name+'<br>손도구 · '+(gun?gear[gun.id].name+' +'+gun.lv:'미장착')+'<br>무기 하나를 선택하세요. 손도구는 홈런볼을 추가하거나 강화해요.</p><div class="weapon-grid"></div><h3>연구 스킬 '+r.skills.length+' / 3</h3><p>서바이벌 습득 +10, 3단계 +20, 5단계 +40, 진화 +80. 연구 50마다 한 단계씩 실전 효과가 적용됩니다.</p>'
 const arms=dialog.querySelector('.weapon-grid')!
 weapons.forEach((w,i)=>{
 const pick=button(w.name,()=>{r.weapon=i;save();dialog.close();details(action,s,save,back)})
 pick.insertAdjacentHTML('afterbegin',ability(i))
 pick.disabled=!canEquipWeapon(r.pilot,i)
 if(weaponOf(s)===i)pick.className='primary'
 arms.append(pick)
 })
 button('대원 기본 무기로 복귀',()=>{r.weapon=-1;save();dialog.close();back()})
 skills.forEach((d,i)=>{
 const n=r.research[i],on=r.skills.includes(i)
 const blocked=!canEquipSkill(r.pilot,i)
 const b=button(d.name+'　'+n+'/250　'+(blocked?(on?'근접 비활성 · 해제':'근접 불가'):on?'해제':n>=50?'장착':'연구 중'),()=>{
 r.skills=on?r.skills.filter(x=>x!==i):[...r.skills,i]
 save();const scroll=dialog.scrollTop;dialog.close();details(action,s,save,back)
 const next=document.querySelector('dialog[open]');if(next)next.scrollTop=scroll
 })
 b.insertAdjacentHTML('afterbegin',ability(12+i))
 b.insertAdjacentHTML('beforeend','<small class="skill-caption">'+d.desc+'</small>')
 b.disabled=n<50||!on&&(blocked||r.skills.length>=3)
 if(on)b.className='primary'
 })
 }else{
 dialog.innerHTML='<h2>환생 · '+r.cycles+'회</h2><p>8장 마지막 보스까지 돌파하면 환생할 수 있습니다. 매 회차 240구역 돌파가 필요합니다.</p><b>현재 '+r.cleared+' / 240　최종 피해 +'+r.cycles*10+'%</b><p>1-1로 돌아가고 최종 피해가 영구적으로 10%p 증가합니다. 레벨, 장비, 연구, 유물과 최고 기록은 유지됩니다. 이미 깬 구간은 최대 8배속으로 돌파합니다.</p>'
 button('1-1로 돌아가고 환생하기',()=>{if(confirm('현재 스토리 구간을 초기화하고 환생할까요?')&&rebirth(r)){save();dialog.close();back()}}).disabled=r.cleared<rules.rebirthAt
 }
 button('닫기',()=>dialog.close())
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog);openDetail(dialog)
}
