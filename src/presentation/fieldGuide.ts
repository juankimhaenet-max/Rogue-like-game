import {readiness} from './bossReadiness'
import {bossRules} from '../domain/sortieBoss'
import {practiceBrief} from './practice'
import type {Profile} from '../meta'
import {heroes} from '../meta'
import {WAVE_SECONDS} from '../run'
import {kitIcon} from '../ability'
import {allCombos,fieldSkills,items,recipeFor,comboRank} from '../domain/arsenal'
import {pinned} from '../domain/evolutionGoals'
import {fusionArt} from './evolution'
import {journeyGuide,supportBrief} from './journey'
import {powerDetails} from './powerUI'
import {gearRankPage} from './gearGuide'
import './fieldGuide.css'

function fusionGuide(s:Profile){
 const h=s.run.pilot,goal=pinned(s),recipe=recipeFor(h)!
 const pair=goal>=0?goal:allCombos.findIndex(c=>fieldSkills[c.a].owner===h)
 const combo=allCombos[pair],at=recipe.minute*WAVE_SECONDS
 return `<div class="guide-example">
  <small>${goal>=0?'내가 고정한 조합':heroes[h].name+' 전용 조합'}</small>
  ${fusionArt(pair)}
  <h3>${combo.name}</h3>
  <b>${fieldSkills[combo.a].name} Lv.${comboRank(pair)} + ${fieldSkills[combo.b].name} Lv.1</b>
  <p>${combo.effect}</p></div>
  <p>전투에서 두 스킬을 표시된 레벨까지 올리면 바로 진화해요. 어느 쪽부터 배워도 괜찮아요.</p>
  <div class="guide-example"><small>${heroes[h].name} 전용 무기</small>
  <span class="combo-link">${kitIcon(h)}<i>+</i>${kitIcon(recipe.passive+6)}<i>›</i>${kitIcon(h,true)}</span>
  <h3>${recipe.name}</h3><b>${items[h].name} Lv.3 + ${items[recipe.passive+6].name}</b>
  <p>${recipe.desc}</p></div>
  <p>무기는 짝 패시브를 주운 뒤 ${Math.floor(at/60)}분 ${at%60}초부터 나오는 보스의 보물상자를 열어 진화해요.</p>
  <p>도감에서 목표를 고정하면 전투 중 필요한 카드에 표시가 생겨요. 진화 기록은 다음 판에도 남아요.</p>`
}

export function guidePage(dialog:HTMLDialogElement,s:Profile,initial:'growth'|'power'|'practice',launch?:()=>void,catalogue?:()=>void,train?:()=>void,advice?:HTMLButtonElement){
 const tabs=[['growth','성장 안내'],['skills','스킬 진화'],['power','전원 차단'],['gear','등급표']]
 if(train)tabs.unshift(['practice','튜토리얼'])
 dialog.classList.add('power-info','growth-guide')
 dialog.innerHTML='<h2>게임 가이드</h2><nav aria-label="가이드 주제"></nav><div class="guide-body"></div>'
 const nav=dialog.querySelector('nav')!,body=dialog.querySelector<HTMLElement>('.guide-body')!
 const tabsUI=tabs.map(([key,label])=>{
  const tab=document.createElement('button')
  tab.textContent=label
  if(key==='power')tab.setAttribute('aria-label','전원 차단 방법')
  tab.onclick=()=>show(key)
  nav.append(tab)
  return tab
 })
 function show(key:string){
  tabsUI.forEach((b,i)=>b.setAttribute('aria-pressed',String(tabs[i][0]===key)))
  dialog.dataset.page=key
  body.innerHTML=key==='practice'?practiceBrief(s):key==='growth'?journeyGuide(s):
   key==='skills'?fusionGuide(s):key==='gear'?gearRankPage(s):readiness(bossRules(s))+powerDetails(s.run)
  if(key==='growth'&&advice)body.prepend(advice)
  if(key==='power')body.querySelector('.cut-card')?.insertAdjacentHTML('afterend',supportBrief(s))
  dialog.querySelector('.brief-launch')?.remove()
  const action=key==='practice'?train:key==='skills'?catalogue:key==='gear'?undefined:launch
  if(action){
   const b=document.createElement('button')
   b.className='brief-launch'
   b.textContent=key==='practice'?(s.lesson==='done'?'다시 연습하기':'연습 시작'):key==='skills'?'진화 도감 열기':'전투 시작'
   b.onclick=action
   dialog.append(b)
  }
  body.scrollTop=0
 }
 show(initial)
}
