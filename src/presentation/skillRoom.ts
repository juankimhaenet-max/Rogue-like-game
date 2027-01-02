import {reviewSkills} from '../application/summon'
import {dot} from './actionDots'
import {newBadge,skillFrame,gradeChip,clearNewBadge} from './skillBadges'
import {newMoves} from './drawCatalog'
import {rewardMoment} from './celebrations'
import {celebrate,amber} from './feedback'
import {allCombos,commonRecipe,commonBranch,fieldSkills} from '../domain/arsenal'
import {canPin,pinned} from '../domain/evolutionGoals'
import {unlockTime,duration} from '../domain/discovery'
import {bindPins,pinButton} from './evolution'
import {commonFor,commonCard,commonIndex,commonSkills,remainingCommon} from '../domain/sharedSkills'
import {sharedPreview} from './sharedPreview'
import {commonCount,commonFacts,commonGrid} from './sharedView'
import {skillMark} from './skillMarks'
import {movePreview} from './movePreview'
import {openBlacksmith} from './blacksmith'
import {amount,menuHeader,payout} from './menuHeader'
import {lockIcon,moveArt,partIcon} from './autoArt'
import {heroes,train,type Profile} from '../meta'
import {portrait} from '../render'
import {ability} from '../ability'
import weapons from '../data/weapons.json'
import {encounter} from '../domain/encounter'
import {autoOpen,gates,reached,stageGoal,stageName} from '../domain/progression'
import {autoBonus,skillId,moveMultiplier} from '../domain/summons'
import {autoKits,autoPeriod,canForge,canLevel,crewPrice,forgeWeapon,hasteBonus,milestones,unlockedCount,upcoming,weaponDamage,weaponPrice,weaponRules} from '../domain/pilotGrowth'

export const levelHint=(s:Profile,h:number,i:number)=>{
 const needs=[]
 if(s.crew[h].lv<milestones[i])needs.push('대원 Lv.'+milestones[i])
 if(!reached(s,gates.auto[i]))needs.push(stageGoal(gates.auto[i]))
 return needs.join(' + ')
}

import {pilotGoal,type Goal} from '../domain/shopPlan'
export function skillRoom(panel:HTMLElement,s:Profile,save:()=>boolean,open:(tab:number)=>void,crewPopup:()=>void,ask:(g:Goal)=>void,drawSkill:(shared:boolean)=>void,focus?:number,remember?:(id?:number)=>void){
 const h=s.run.pilot,hero=heroes[h],kit=autoKits[h],crew=s.crew[h],arm=s.armory
 panel.className='skill-room rush-panel'
 panel.innerHTML='<article>'+menuHeader('skills','스킬','로비에서 자동 발동',s)+
  '<nav><button class="selected" aria-current="page">자동 스킬</button><button data-common-tab>공용 스킬</button><button>전투 특성</button></nav><div class="move-book"></div><div class="move-feedback" role="status"></div></article><button class="to-draw-skill footer-jump">자동 스킬 뽑기　›</button>'
 const jump=panel.querySelector<HTMLButtonElement>('.to-draw-skill')!
 const tabs=panel.querySelectorAll<HTMLButtonElement>('nav button')
 const target=allCombos[pinned(s)]?.a
 const unread=s.draws.unread
 const syncDots=()=>{
  dot(tabs[0],!!unread.skill.length&&'새 강화 '+unread.skill.length+'종')
  dot(tabs[1],!!unread.shared.length&&'새 스킬 '+unread.shared.length+'종')
 }
 let shared=focus!==undefined
 let chosen=focus!==undefined&&commonSkills[focus]?focus:commonFor(target)?commonIndex(target):unread.shared[0]??Math.max(0,s.draws.shared.findIndex(Boolean))
 jump.onclick=()=>drawSkill(shared)
 const switchTab=(next:boolean)=>{
  if(next===shared)return
  shared=next;feedback.replaceChildren();root.scrollTop=0
  remember?.(shared?chosen:undefined)
  draw(true)
 }
 tabs[0].onclick=()=>switchTab(false)
 tabs[1].onclick=()=>switchTab(true)
 panel.querySelector('nav button:last-child')!.addEventListener('click',()=>open(4))
 const feedback=panel.querySelector<HTMLElement>('.move-feedback')!
 const root=panel.querySelector<HTMLElement>('.move-book')!
 let selected=0,key='',notice=''
 let updateTuning:(()=>boolean)|undefined
 function timers(){
  if(shared)return
  const moves=encounter(s)?.auto
  root.querySelectorAll<HTMLElement>('.move-cell:not(.sealed)').forEach(el=>{
   const i=Number(el.dataset.slot),left=moves?.remaining(i)??0
   const time=left>0?left.toFixed(1)+'초':'준비'
   const timer=el.querySelector('small')!
   if(timer.textContent!==time){
    timer.textContent=time
    // Update the line only at the precision of the clock. No per-frame layout.
    const fraction=Math.min(1,Math.max(0,1-left/autoPeriod(s,h,i)))
    el.style.setProperty('--charged',fraction.toFixed(3))
   }
   el.classList.toggle('ready',left<=0)
   el.classList.toggle('firing',!!moves&&moves.g.t-(i?moves.last[i]:moves.g.signature.burstAt)<.55)
  })
 }
 function state(){
  return [crew.lv,arm.levels[h],arm.parts,arm.converted,canLevel(s,h),canForge(s,h),unlockedCount(s,h),...gates.auto.map(n=>reached(s,n)),reached(s,gates.forge)].join('/')
 }
 const rememberedBranch=()=>{
  const pin=pinned(s)
  return allCombos[pin]?.a===commonCard(chosen)?commonBranch(pin):0
 }
 let branch=rememberedBranch()
 function sharedBook(preview:boolean){
  syncDots()
  const y=root.scrollTop,m=commonSkills[chosen],held=s.draws.shared[chosen],pair=commonRecipe(chosen,branch)
  const ingredient=allCombos[pair].b
  const host=commonSkills.findIndex(d=>d.link.target===chosen)
  const other=commonSkills[host]
  const pinTarget=!held?'<div class="shared-unlock">공용 스킬 뽑기에서 '+m.name+' 해금 후 사용</div>':canPin(s,pair)?
   '<div class="shared-target"><span class="pinned-summary" role="status"></span>'+pinButton(s,pair)+'</div>':
   '<div class="shared-unlock">'+fieldSkills[ingredient].name+' 해금 필요 · '+(commonFor(ingredient)?'공용 스킬 뽑기':'전투 '+duration(unlockTime(s,ingredient))+' 남음')+'</div>'
  root.innerHTML=`<div class="common-header">
   <b>공용 스킬 <span>${commonCount(s)}</span></b>
   ${unread.shared.length?'<button class="review-skills" data-review-shared>신규 '+unread.shared.length+'종 모두 확인</button>':'<span>직접 전투 전용</span>'}
  </div>
  ${commonGrid(s,chosen)}
  <div class="move-facts shared-facts" data-grade="${m.tier}" style="--tone:${m.color};${skillFrame(m.rarity)}">
   <div class="common-focus"><b>${gradeChip(m.rarity)} ${m.name} <em>${m.tag}</em></b>
    <span>${held?'전투에서 선택 가능':'뽑기 전용'}</span></div>
   <div class="common-desc">${m.desc}</div>
   ${commonFacts(chosen,branch)}${pinTarget}
   <small class="branch-note">진화가 여럿이면 번갈아 발동해요. 한 갈래 추가마다 대기 시간 −10%</small>
  </div>
  ${other?`<button class="other-branch" data-host="${host}">${skillMark(commonCard(host))}<span><small>재료로 쓰이는 조합 · ${other.name} Lv.3</small><b>${other.link.name}</b></span><i aria-hidden="true">›</i></button>`:''}`
  if(held&&canPin(s,pair))bindPins(root,s,save)
  root.querySelector('[data-review-shared]')?.addEventListener('click',()=>{
   if(reviewSkills(s,'shared','all',save))sharedBook(false)
  })
  const visit=root.querySelector<HTMLButtonElement>('[data-host]')
  if(visit)visit.onclick=()=>{
   chosen=host;branch=2;remember?.(host);reviewSkills(s,'shared',host,save);sharedBook(true)
   root.querySelector('.common-demo')?.scrollIntoView({block:'nearest'})
  }
  root.querySelectorAll<HTMLButtonElement>('[data-common],[data-band],[data-branch]').forEach(b=>b.onclick=()=>{
   if(b.dataset.branch!==undefined)branch=Number(b.dataset.branch)
   else {chosen=Number(b.dataset.common??b.dataset.band);branch=rememberedBranch();remember?.(chosen)}
   if(b.dataset.band===undefined)reviewSkills(s,'shared',chosen,save)
   const keyboard=b.matches(':focus-visible')
   sharedBook(true)
   if(keyboard){
    const target=b.dataset.branch!==undefined?'branch':b.dataset.band!==undefined?'band':'common'
    root.querySelector<HTMLButtonElement>('[data-'+target+'][aria-pressed=true]')?.focus({preventScroll:true})
   }
  })
  sharedPreview(root,s,h,chosen,preview,branch)
  if(unread.shared.includes(chosen)){
   root.querySelectorAll('.common-demo,[data-pin]').forEach(b=>b.addEventListener('click',()=>{
    if(!reviewSkills(s,'shared',chosen,save))return
    clearNewBadge(root.querySelector<HTMLElement>('[data-common="'+chosen+'"]')!,'해금 완료')
    const band=root.querySelector<HTMLElement>('[data-band][aria-pressed=true]')!
    const left=unread.shared.filter(id=>commonSkills[id].tier===m.tier)
    dot(band,!!left.length&&'새 스킬 '+left.length+'종')
    const all=root.querySelector('[data-review-shared]')!
    if(unread.shared.length)all.textContent='신규 '+unread.shared.length+'종 모두 확인'
    else {const caption=document.createElement('span');caption.textContent='직접 전투 전용';all.replaceWith(caption)}
    syncDots()
   }))
  }
  root.scrollTop=y
 }
 function draw(preview=false){
  tabs.forEach((b,i)=>{
   const current=i===Number(shared)
   b.classList.toggle('selected',current)
   if(current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
  })
  panel.querySelector('.menu-caption')!.textContent=shared?'모든 대원 · 직접 전투 전용':'로비에서 자동 발동'
  jump.textContent=shared&&!remainingCommon(s)?'공용 스킬 확률 · 내역　›':(shared?'공용 스킬':'자동 스킬')+' 뽑기　›'
  root.classList.toggle('common-book',shared)
  if(shared){sharedBook(preview);return}
  syncDots()
  const y=root.scrollTop,n=arm.levels[h],max=n===weaponRules.cap,price=weaponPrice(n)
  const next=upcoming(s,h),count=unlockedCount(s,h),fee=crewPrice(crew.lv),v=kit[selected]
  const ready=autoOpen(s,h,selected,milestones[selected]),forge=reached(s,gates.forge)
  const nextAt=n+weaponRules.speedStep-n%weaponRules.speedStep
  root.innerHTML=`<div class="move-lead">
   <button class="move-profile" aria-label="대원 변경" aria-haspopup="dialog"><img src="${portrait(h)}" alt=""><span>변경 ›</span></button>
   <div><b>${hero.name} <span>Lv.${crew.lv}</span></b><small>${next?'다음 · '+next.name:'모든 스킬 해금'}</small><small>${next?levelHint(s,h,next.index):'자동 발동 '+count+'종'}</small></div>
   ${crew.lv<20&&!canLevel(s,h)?'<button class="move-funds" aria-haspopup="dialog">재화 얻기 ›<span class="pay-row">'+payout(fee.gold,fee.blue,0)+'</span></button>':''}
   <button class="move-level primary" ${canLevel(s,h)?'':'disabled'}>${crew.lv>=20?'최고 레벨':'대원 성장<span class="pay-row">'+payout(fee.gold,fee.blue,0)+'</span>'}</button>
  </div>
  <div class="move-title"><b>자동 스킬 <em>${count}/${kit.length}</em></b>${unread.skill.length?'<button class="review-skills" data-review-auto>새 강화 '+unread.skill.length+'종 보기 ›</button>':'<small class="auto-only">로비에서 자동 발동</small>'}</div>
  <div class="move-grid">${kit.map((spec,i)=>{
   const on=autoOpen(s,h,i,milestones[i])
   const missing=[crew.lv<milestones[i]?'Lv.'+milestones[i]:'',!reached(s,gates.auto[i])?stageName(gates.auto[i])+' 돌파':''].filter(Boolean).join(' · ')
   const id=skillId(h,i),n=s.draws.levels[id],fresh=unread.skill.includes(id)
   return '<button class="move-cell'+(on?'':' sealed')+(next?.index===i?' next':'')+'" style="--tone:'+spec.color+'" data-slot="'+i+'" aria-pressed="'+(selected===i)+'" aria-label="'+spec.name+' · '+(on?'사용 중':levelHint(s,h,i))+(n?' · 강화 +'+n:'')+(fresh?', NEW':'')+'"><i>'+moveArt(h,i)+'</i>'+(fresh?newBadge:'')+
    (on?'':'<u>'+lockIcon+'</u>')+'<b>'+spec.name+(n?'<span class="move-boost">+'+n+'</span>':'')+'</b><small>'+(on?'준비':missing)+'</small></button>'
  }).join('')}</div>
  <div class="move-facts" style="--tone:${v.color}">
   <b>${v.name}</b><small>${(v.power?Number((v.power*moveMultiplier(s,h,selected)).toFixed(2))+'% × '+v.hits+'회  ·  ':'')+Number(autoPeriod(s,h,selected).toFixed(2))+'초마다'}</small>
   ${autoBonus(s,h,selected)?'<div class="boost-readout">'+(ready?'로비 적용 중':'해금 후 적용')+' · 스킬 피해 +'+autoBonus(s,h,selected)+'%</div>':''}
   <div>${v.text}</div>${ready?'':'<em>'+lockIcon+' '+levelHint(s,h,selected)+' 필요</em>'}
  </div>
  <div class="move-title"><b>로비 고유 무기</b><button class="to-gear">장비 튜닝 · 분해 ›</button></div>
  <div class="forge-box">
   <div class="forge-head">${ability(hero.weapon)}<b>${weapons[hero.weapon].name} <em>+${n}</em></b><span>${partIcon}부품 ${amount(arm.parts)}</span></div>
   <div class="forge-bottom"><div><strong>피해 +${weaponDamage(n)}% ${max?'':'→ '+weaponDamage(n+1)+'%'}</strong>
    <small>${max?'스킬 대기시간 −'+hasteBonus(n)+'%':'+'+nextAt+' 도달 시 대기시간 −'+hasteBonus(nextAt)+'%'}</small></div>
    <button class="move-forge primary" ${canForge(s,h)?'':'disabled'}>${max?'최고 강화':!forge?stageGoal(gates.forge):'강화 <span>'+partIcon+price+'</span>'}</button></div>
  </div>
  <div class="move-tip">${max?'최고 강화에 도달했어요. 부품은 다른 대원도 쓸 수 있어요.':!forge?'로비 '+stageGoal(gates.forge)+' 후 무기 부품으로 강화해요.':price>arm.parts?'부품 '+(price-arm.parts)+'개 부족 · 여분 장비를 분해해 보세요.':'고유 무기 강화는 이 대원의 로비 전투에만 적용돼요.'}</div>
  ${arm.converted?'<button class="move-converted">기존 스킬 훈련 10점당 부품 1개로 올림 전환 · +'+arm.converted+'개　확인</button>':''}`
  if(notice){
   const toast=document.createElement('span')
   toast.textContent=notice;feedback.replaceChildren(toast)
   notice=''
  }
  movePreview(root,s,h,selected,preview)
  root.scrollTop=y
  root.querySelectorAll<HTMLButtonElement>('.move-cell').forEach((b,i)=>b.onclick=()=>{selected=i;reviewSkills(s,'skill',skillId(h,i),save);feedback.replaceChildren();draw(true)})
  const click=(c:string,fn:()=>void)=>root.querySelector(c)?.addEventListener('click',fn)
  click('.move-profile',crewPopup)
  click('[data-review-auto]',()=>newMoves(s,()=>{
   if(!reviewSkills(s,'skill','all',save))return false
   draw()
   return true
  }))

  click('.move-funds',()=>ask(pilotGoal(s,hero.name)))
  click('.to-gear',()=>{updateTuning=openBlacksmith(s,{tab:'salvage',save,ask,change:msg=>{notice=msg;draw()}})})
  click('.move-converted',()=>{arm.converted=0;save();draw()})
  click('.move-level',()=>{
   if(!train(s,h,'lv'))return
   const newly=count<unlockedCount(s,h)
   if(newly)selected=count
   notice=newly?kit[count].name+' 해금! 지금부터 자동으로 사용해요.':hero.name+' Lv.'+crew.lv+' 달성'
   save();draw(newly)
   if(newly)rewardMoment({key:'auto-unlock',title:'자동 스킬 해금!',detail:hero.name+' · '+kit[count].name,art:moveArt(h,count),tone:hero.color,size:2})
   celebrate(newly?root.querySelector('.move-cell[aria-pressed=true] i'):root.querySelector('.move-profile img'),newly?'스킬 해금':'Lv.'+crew.lv,amber)
  })
  click('.move-forge',()=>{
   if(!forgeWeapon(s,h))return
   notice=weapons[hero.weapon].name+' +'+arm.levels[h]+' 강화 성공 · 로비에서 바로 적용'
   save();draw()
   const level=arm.levels[h]
   if(level===weaponRules.cap||level%weaponRules.speedStep===0)rewardMoment({key:'forge',title:'고유 무기 +'+level,
    detail:weapons[hero.weapon].name+' · 재사용 시간 −'+hasteBonus(level)+'%',art:ability(hero.weapon),tone:hero.color,size:level===weaponRules.cap?2:1})
   celebrate(root.querySelector('.forge-head .ability'),'+'+arm.levels[h],amber)
  })
  key=state()
  timers()
 }
 draw(true)
 return ()=>{
  if(updateTuning&&!updateTuning())updateTuning=undefined
  if(!shared&&key!==state())draw();else timers()
 }
}
