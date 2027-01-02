import {readiness} from './bossReadiness'
import {bossRules} from '../domain/sortieBoss'
import {practiceBrief} from './practice'
import type {Profile} from '../meta'
import {heroes} from '../meta'
import {chain} from '../data/hunt.json'
import {chestKills} from '../domain/hunt'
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
 const combo=allCombos[pair]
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
  <p>${chestKills}마리부터 중간 보스 상자에서 진화 코어를 얻어요. 전투 하단의 진화를 눌러 Lv.3 무기에 패시브나 다른 무기를 연결하세요. 액티브 융합에는 패시브를 하나 더할 수 있어요. 주력 무기를 바꾸면 결과도 달라져요.</p>
  <p>진화 무기가 있으면 일반전에서 ${chain.window}초에 일반 적 ${chain.target}마리 처치 시 최대 체력의 ${Math.round(chain.guard*100)}%까지 보호막을 채워요. ${chain.rearm}초마다 한 번 발동해요.</p>
  <p>공용 스킬은 뽑기에서만 해금돼요. 모든 대원의 직접 전투에서 매판 카드를 골라 키워요. 짝 스킬을 하나씩 모으면 Lv.2에서 첫 진화, Lv.3에서 두 갈래가 더 열려요. 여러 진화를 완성하면 번갈아 발동하며 추가 조합당 대기 시간이 10%씩 줄어요.</p>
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
