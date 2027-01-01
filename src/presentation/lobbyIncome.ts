import {type Profile} from '../meta'
import {goldPerMinute,hourly} from '../application/expedition'
import {compactAmount} from '../domain/amounts'
import {income} from '../domain/economy'
import {allStages,position,endStage} from '../domain/campaign'
import {dayIndex,growthRules,type Mission} from '../domain/growth'
import {highestGoal} from './stageGoal'
import {statCap,training} from '../domain/training'
import {highestClear} from '../domain/identity'
import {huntCard} from '../application/growth'
import {calendar} from '../application/retention'
import {lobbyIcon} from './lobbyArt'

export function lobbyIncome(s:Profile,panel:HTMLElement,open:(tab:number)=>void){
 const key=document.createElement('button')
 key.type='button';key.className='supply-open';key.setAttribute('aria-haspopup','dialog')
 key.innerHTML='<div>'+lobbyIcon('coins')+'<b></b><strong>보상 ›</strong></div><small></small><small></small>'
 panel.prepend(key)
 let token='',tab=0
 key.onclick=()=>open(tab)
 const [line,time]=key.querySelectorAll('small')
 return ()=>{
  const r=s.run,g=s.growth
  const mastered=r.best===allStages?s.up.reduce((n,lv,i)=>n+Number(lv===statCap(i)),0):0
  const next=[r.best,position(r),r.cleared===endStage,mastered,...s.crew.map(x=>x.star),...s.characters,s.run.pilot,s.run.cycles,...s.load,...s.smith.levels,...s.vault.map(v=>v.copies),Math.ceil(r.rush/(income.rush.speed-1)),s.up[2],dayIndex(),g.visits,g.restored,g.missions.done.length,
   g.today.quick,g.today.member,...growthRules.weekly.map(item=>g.missions[item.key as Mission]>=item.target),g.subEnd].join('/')
  if(next===token)return
  token=next
  const claims=calendar(s).count,hunts=huntCard(s,'quick').left
  tab=claims?1:0
  key.classList.toggle('ready',!!(claims+hunts))
  const best=highestClear(r.best)
  key.querySelector('b')!.textContent=r.best?'최고 '+best:'첫 도전'
  key.querySelector('strong')!.textContent=claims?'보상 '+claims+' ›':hunts?'무료 ›':'수입 ›'
  const rate=goldPerMinute(s),offline=hourly(s)
  line.textContent=compactAmount(rate)+' G/분 · 방치 '+compactAmount(offline)+'/시'
  const left=Math.ceil(r.rush/(income.rush.speed-1))
  const nextGoal=highestGoal(s,r.best)
  if(r.best===allStages){
   time.textContent=g.restored?'도시 복구 · '+compactAmount(g.restored)+'곳':
    mastered===training.length?'도시 복구 해금':'도시 복구 · 최대 강화 '+mastered+'/'+training.length
  }else if(r.cleared===endStage&&position(r)===r.best){
   time.textContent='지도에서 다음 난이도 도전'
  }else if(left&&position(r)<r.best)time.textContent='재등반 · 가속 보관'
  else time.textContent=left?'전투 가속 ×'+income.rush.speed+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'다음 · '+nextGoal
  time.hidden=false
  key.setAttribute('aria-label','성장 보상 · 최고 '+best+' · 분당 '+rate.toFixed(2)+' 골드 · 방치 시간당 '+offline+' 골드 · 받을 보상 '+claims+'건 · 무료 사냥 '+hunts+'회 · '+time.textContent)
 }
}
