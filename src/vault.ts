import {menuHeader} from './presentation/menuHeader'
import {badge} from './ability'
import {relics,grades,fmt,add,relic,type Profile} from './meta'
import './vault.css'

// Individual cell bounds account for the different widths of each illustration.
const rows=[0,245,486,715,930,1145]
const cuts=[[0,254,463,688,912,1148,1374],[0,236,494,690,907,1129,1374],[0,240,470,661,896,1146,1374],[0,224,447,669,902,1146,1374],[0,224,440,677,901,1129,1374]]
export function glyph(i:number){
 const r=Math.floor(i/6),k=i%6,x=cuts[r][k],y=rows[r],w=cuts[r][k+1]-x,h=rows[r+1]-y
 return badge('keepsake',1374,1145,x,y,w,h)
}
export function readyRelic(s:Profile){
 return s.alloy>=3?s.vault.findIndex(v=>!v.lv):-1
}
export function vault(s:Profile,save:()=>void,exit:()=>void){
 const panel=document.querySelector('section')!
 panel.hidden=false;panel.className='vault rush-panel'
 let id=s.focusRelic,message=''
 const affordability=()=>{
  const v=s.vault[id]
  return [s.alloy>=3,s.gold>=30*v.lv&&s.alloy>=4*v.lv,s.gold>=50&&s.alloy>=4&&s.core>=1].join('/')
 }
 let state=''
 
 function render(){
 state=affordability()
 const scroll=panel.querySelector('.collection')?.scrollTop||0
 const d=relics[id],v=s.vault[id],start=id-id%3,group=relics.slice(start,start+3)
 const equipped=s.active.includes(id),goal=s.focusRelic===id
 const complete=group.every(a=>s.vault[a.id].lv),pair=group.filter(a=>s.active.includes(a.id)).length>=2
 panel.innerHTML=`<article>
 ${menuHeader('vault','유물','자동 전투 전용 · 복원 '+s.vault.filter(x=>x.lv).length+' / '+relics.length,s)}
 <div class="vault-tools"><b>장착 유물 ${s.active.length}/3</b><button data-do="exit">복귀 ×</button></div>
 <div class="equipped">${Array.from({length:3},(_,slot)=>{
  const i=s.active[slot]
  return i===undefined?'<div>＋ 빈칸</div>':'<button data-slot="'+i+'">'+glyph(i)+'<span>'+relics[i].name+'<br>Lv.'+s.vault[i].lv+'</span></button>'
 }).join('')}</div>
 <button class="track" data-do="focus">${glyph(s.focusRelic)}<span>목표 · ${relics[s.focusRelic].name}</span><small>출격 보상으로 복원 ›</small></button>
  <div class="collection">${relics.map((item,i)=>{
 const r=s.vault[i]
 return `<button data-id="${i}" data-owned="${!!r.lv}" class="${i===id?'selected':''} tier${item.grade}" aria-pressed="${i===id}">
 ${glyph(i)}${item.name}<small>${s.active.includes(i)?'장착 · ':''}${r.lv?'Lv.'+r.lv:s.alloy>=3?'복원 가능':'다이아 3'}</small></button>`
 }).join('')}</div>
 <div class="record"><div class="record-title">${glyph(id)}<div><b>${d.name} · ${grades[[0,2,3,4,5][d.grade]]} ${v.lv?'Lv.'+v.lv+' ★'+v.rank:''}</b><br>${d.desc}</div><button data-do="goal" ${goal?'disabled':''}>${goal?'목표 지정됨':'목표 지정'}</button></div>
 <div class="stat-block"><div><b>보유</b> ${fmt(add({},d.own,.4+.1*Math.max(1,v.lv)+.15*v.rank))}</div>
 <div><b>장착</b> ${fmt(add({},d.equip,1+.1*Math.max(0,v.lv-1)+.2*v.rank))}</div></div>
 <details class="group"><summary>세트 ${1+start/3} · ${group.map(a=>s.vault[a.id].lv?'✓'+a.name:a.name).join(' / ')}</summary>
 ${complete?'✓':'○'} 전체 복원 시 체력 +2 · 공격 +0.5%<br>${pair?'✓':'○'} 2개 장착 시 속성 +12% · 가속 +3%</details>
 <div class="actions"><button data-do="lv" class="primary" ${v.lv===5||(!v.lv?s.alloy<3:s.gold<30*v.lv||s.alloy<4*v.lv)?'disabled':''}>${!v.lv?'복원 · 다이아 3':v.lv===5?'최대 강화':'강화 · '+30*v.lv+' G / 다이아 '+4*v.lv}</button>
 <button data-do="equip" ${!v.lv?'disabled':''}>${equipped?'해제':'장착'}</button></div>
 ${v.lv?'<button data-do="rank" '+(v.rank>=4||s.gold<50||s.alloy<4||s.core<1?'disabled':'')+'>'+(v.rank>=4?'최대 승급':'승급 · 50 G / 다이아 4 / 레드다이아 1')+'</button>':''}
 <div role="status">${message||'자동 전투와 출격 정산에서 다이아 획득'}</div></div></article>`
 const list=panel.querySelector('.collection')!
 list.scrollTop=scroll
 panel.querySelectorAll('button').forEach(b=>b.onclick=()=>{
 const action=b.dataset.do
 message=''
 if(action==='exit')return exit()
 const reveal=action==='focus'||b.dataset.slot!==undefined
 if(reveal)id=b.dataset.slot===undefined?s.focusRelic:Number(b.dataset.slot)
 else if(!action)id=Number(b.dataset.id)
 else if(action==='goal'){s.focusRelic=id;message=d.name+' 복원 목표로 지정했습니다.';save()}
 else if(!relic(s,id,action))message=action==='equip'?'장착 중인 유물을 먼저 해제하세요.':'재료가 부족합니다.'
 else {message=d.name+' · '+b.textContent!.split(' · ')[0]+' 완료';save()}
 render()
 if(reveal)panel.querySelector('.collection .selected')?.scrollIntoView({block:'nearest'})
 })
 }
 render()
 panel.querySelector('.collection .selected')?.scrollIntoView({block:'nearest'})
 return ()=>{
  if(state===affordability())return
  const group=panel.querySelector<HTMLDetailsElement>('details.group')!.open
  render()
  panel.querySelector<HTMLDetailsElement>('details.group')!.open=group
 }
}
