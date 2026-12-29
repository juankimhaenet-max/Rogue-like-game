import type {Profile} from '../meta'
import {endStage,position,difficulties} from '../domain/campaign'
import {type Encounter} from '../domain/encounter'
import type {goals} from '../domain/goals'
import {nextTraining} from '../domain/training'
import {activeCuts,cutLimit} from '../domain/outage'
import {lobbyIcon} from './lobbyArt'

type Action='map'|'power'|'gear'|'skills'|'goals'|'vault'
type Shortcut={action:Action,icon:Parameters<typeof lobbyIcon>[0],title:string,hint:string}
export function nextStep(s:Profile,tasks:ReturnType<typeof goals>,fight?:Encounter):Shortcut{
 const r=s.run
 if(r.cleared===endStage||position(r)<r.best){
  const next=r.cleared===endStage&&difficulties[r.difficulty+1]
  return {action:'map',icon:'map',title:next?'다음 난이도':'스테이지 맵',hint:next?next.name+' 도전':r.cleared===endStage?'다시 등반하기':'최고 구역으로 이동'}
 }
 if(fight?.lastFailure&&fight.stage.boss&&activeCuts(r)<cutLimit){
  return {action:'power',icon:'switch',title:'보스 약화 작전',hint:fight.lastFailure==='time'?'시간 초과 · 전원 차단':'체력 부족 · 전원 차단'}
 }
 if(s.bag.length&&!s.load.some(Boolean))return {action:'gear',icon:'bag',title:'장비 장착',hint:'가방에서 자동 장착'}
 const count=tasks.filter(t=>t.ready).length
 if(count)return {action:'goals',icon:'cup',title:'업적 보상 '+count+'개',hint:'모두 받으러 가기'}
 if(s.alloy>=3&&!s.vault.some(v=>v.lv))return {action:'vault',icon:'relic',title:'첫 유물 복원',hint:'다이아 3개로 복원'}
 if(!s.active.length&&s.vault.some(v=>v.lv))return {action:'vault',icon:'relic',title:'유물 장착',hint:'복원한 유물 선택'}
 if(nextTraining(r)>=0){
  return {action:'skills',icon:'bolt',title:'다음 스킬 훈련',hint:'훈련 대상을 골라요'}
 }
 return {action:'power',icon:'cross',title:'5분 출격 안내',hint:s.best<30?'30초 생존 시 장비':s.best<50?'50초 생존 시 틴트':!s.wins?'첫 승리 시 리프':'전원 차단 · 장비 획득'}
}

export function showStep(b:HTMLButtonElement,step:Shortcut){
 const key=step.action+step.title+step.hint
 if(b.dataset.key===key)return
 b.dataset.key=key
 b.dataset.step=step.action
 b.innerHTML=lobbyIcon(step.icon)+'<span><b>'+step.title+'</b><small>'+step.hint+'</small></span>'
 b.setAttribute('aria-label',step.title+' · '+step.hint)
}
