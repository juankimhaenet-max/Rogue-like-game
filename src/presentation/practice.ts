import type {Profile} from '../meta'
import {type LessonStep,Practice,practiceRecipe,practiceCard} from '../application/practice'
import {firstPracticeGold} from '../domain/training'
import {allCombos,fieldSkills} from '../domain/arsenal'
import {portrait,view} from '../render'
import {lobbyIcon} from './lobbyArt'
import {evolvedMark} from './skillMarks'
import {fusionArt} from './evolution'
import {rewardMoment} from './celebrations'
import './practice.css'

const combo=allCombos[practiceRecipe]
const first=fieldSkills[combo.a].name,partner=fieldSkills[combo.b].name
const gem='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#27e883" stroke="#0a1235" stroke-width="4" d="M24 2 42 22 24 46 6 22Z"/><path fill="#ddff7b" d="M24 6V40L14 21Z"/><path fill="#fff" d="M24 6 10 22 24 17 37 22Z"/></svg>'
const hand='<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#fffdef" stroke="#101036" stroke-width="4" stroke-linejoin="round" d="M24 39V10a5 5 0 0 1 10 0v15q4-7 10-1 7-3 10 4 7 1 7 9v5q0 8-8 17H25L8 40Q3 30 15 32Z"/><path stroke="#8f85be" stroke-width="3" fill="none" d="M34 25v9M44 24v10m10-6v7"/></svg>'
const tasks=['이동','보석','진화','차단']
const stepIndex:Record<LessonStep,number>={drag:0,hit:1,gem:1,pick:2,fusion:2,plug:3,done:3}
export function practiceBrief(s:Profile){
 const lines=[
  [lobbyIcon('shoe'),'드래그로 이동','근처 적은 키온이 알아서 때려요.'],
  [gem,'초록 보석 수집','쓰러진 적이 남긴 보석으로 레벨을 올려요.'],
  [evolvedMark(practiceRecipe),'첫 스킬 진화',first+'에 '+partner+'를 더해 보세요.'],
  [lobbyIcon('switch'),'서버 전원 차단','불꽃 플러그 위에서 1초간 버텨요.']
 ]
 return `<div class="lesson-entry">
  <div class="lesson-host"><img alt="" src="${portrait(0)}"><div><small>키온의 신입 훈련</small><strong>처음은 내가 알려 줄게!</strong></div></div>
  <ol>${lines.map(([icon,name,body],i)=>'<li>'+icon+'<div><b>'+(i+1)+'. '+name+'</b><div>'+body+'</div></div></li>').join('')}</ol>
  <div class="lesson-prize">${lobbyIcon('coins')}${s.lesson==='done'?'첫 완료 보상을 받았어요':'첫 완료 보상　+'+firstPracticeGold+' G'}</div>
  <p>시간과 체력에 제한이 없어요. 연습 중 획득한 스킬과 차단 기록은 본 전투에 남지 않아요.</p></div>`
}
export function practiceSummary(payout:number,s:Profile){
 const label=payout>0?'첫 완료 보상　+'+payout+' G':payout===0?'연습 완료 · 첫 보상은 이미 받았어요':'저장하지 못했어요. 보상은 지급되지 않았어요.'
 return `<div class="lesson-summary"><small>튜토리얼　4 / 4</small>
  <h2>${payout===0?'전원 차단 연습 완료!':'첫 전원 차단 성공!'}</h2>
  ${fusionArt(practiceRecipe)}<b>${combo.name}</b>
  <p>실전에서 전원을 끊으면 로비 보스가 약해져요. 한 판에 최대 세 번 도전할 수 있어요.</p>
  <div class="lesson-prize">${lobbyIcon('coins')}${label}</div>
  ${payout>0&&!s.up[0]&&!s.up[1]?'<p>로비에서 공격력과 최대 체력을 한 번씩 올려 보세요.</p>':''}</div>`
}
export function practiceChoice(panel:HTMLElement,g:Practice,leave:HTMLButtonElement){
 panel.classList.add('lesson-pick')
 const title=panel.querySelector('h2')!
 title.textContent='3 / 4　스킬 진화'
 const note=document.createElement('p')
 note.className='lesson-choice-tip'
 note.innerHTML='<b>'+first+' Lv.2</b>가 준비됐어요.<br>지금 진화할 수 있는 <b>'+partner+'</b>를 골라요.'
 panel.querySelector('.pick-title')!.after(note)
 panel.querySelectorAll<HTMLButtonElement>('.pick').forEach((b,i)=>{
  const correct=g.choices[i]===practiceCard
  b.disabled=!correct
  if(correct)b.classList.add('lesson-target')
 })
 panel.querySelector('article')!.append(leave)
}
function prompt(step:LessonStep){
 switch(step){
  case 'drag':return [lobbyIcon('shoe'),'손가락으로 끌어서 이동','빈 곳에서 드래그하거나 방향키를 눌러요.']
  case 'hit':return [lobbyIcon('keyboard'),'적 가까이 다가가세요','사거리 안에 들어오면 자동으로 공격해요.']
  case 'gem':return [gem,'초록 보석을 주우세요','화살표를 따라가면 레벨이 올라요.']
  case 'fusion':return [evolvedMark(practiceRecipe),combo.name+' 발동!',combo.effect]
  case 'plug':return [lobbyIcon('switch'),'불꽃 플러그로 이동','표시된 원 안에 들어가 1초간 버텨요.']
  default:return [lobbyIcon('cup'),'차단 성공!','이제 실전에서 로비 보스를 약화해 보세요.']
 }
}
export function updatePractice(hud:HTMLElement,g:Practice){
 const step=g.step,i=stepIndex[step]
 if(hud.querySelector('.lesson-field')?.getAttribute('data-part')!==step){
  const [art,title,detail]=prompt(step)
  hud.innerHTML=`<div class="lesson-field" data-part="${step}">
   <div class="lesson-rail"><strong>첫 전투 연습</strong>
    <ol>${tasks.map((s,k)=>'<li class="'+(i===k?'here':i>k?'pass':'')+'">'+(i>k?'✓ ':k+1+' ')+s+'</li>').join('')}</ol></div>
   ${step==='drag'?'<div class="lesson-hand">'+hand+'</div>':''}
   ${step==='gem'?'<div class="lesson-gem">'+gem+'</div>':''}
   <div class="lesson-beacon" hidden><b></b></div>
   <div class="lesson-coach" role="status">
    <div>${art}</div><div><strong>${title}</strong><div>${detail}</div></div>
    <progress aria-label="현재 단계 진행도" max="1" value="0"></progress>
   </div>
   <div class="lesson-foot">연습 전용　·　시간 제한 없음　·　체력 무제한</div>
  </div>`
  if(step==='fusion')rewardMoment({area:'fight',key:'practice-evolution',title:'스킬 진화!',detail:combo.name,art:evolvedMark(practiceRecipe),size:2})
 }
 const target=g.focus,arrow=hud.querySelector<HTMLElement>('.lesson-beacon')!
 arrow.hidden=!target||!!g.relay?.charging&&g.relay.held>0
 if(target&&!arrow.hidden)arrow.style.rotate=Math.atan2(target.y-g.y,target.x-g.x)+'rad'
 if(target&&step==='gem'){
  const mark=hud.querySelector<HTMLElement>('.lesson-gem')!
  mark.style.left=(50+(target.x-g.x)*100/view.width)+'%'
  mark.style.top=(50+(target.y-g.y)*100/view.height)+'%'
 }
 const fill=g.progress
 hud.querySelector('progress')!.value=fill
 if(step==='plug'){
  const title=hud.querySelector('.lesson-coach strong')!
  const label=fill>0?'그대로 유지!　'+Math.floor(fill*100)+'%':'불꽃 플러그로 이동'
  if(title.textContent!==label)title.textContent=label
 }
}
