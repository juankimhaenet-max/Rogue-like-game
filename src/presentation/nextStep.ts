import {bossRules} from '../domain/sortieBoss'
import {firstPracticeGold,training,quote} from '../domain/training'
import {crewGates,nextRecruit} from '../domain/crewAccess'
import {grades,type Profile} from '../meta'
import {endStage,position,difficulties,bossGearBonus} from '../domain/campaign'
import {wornPieces} from '../domain/gearCatalog'
import {type Encounter} from '../domain/encounter'
import {canLevel,canForge,upcoming} from '../domain/pilotGrowth'
import {chapterTask} from '../domain/progression'
import {activeCuts,cutLimit} from '../domain/outage'
import {lobbyIcon} from './lobbyArt'

type Action='train'|'practice'|'crew'|'map'|'power'|'gear'|'skills'|'draw'
type Shortcut={action:Action,row?:number,icon:Parameters<typeof lobbyIcon>[0],title:string,hint:string}
export function nextStep(s:Profile,fight?:Encounter,arrival=-1):Shortcut{
 if(arrival>0)return {action:'crew',icon:'cup',title:crewGates[arrival].name+' 합류!',hint:'대원 확인하기'}
 const r=s.run
 if(r.cleared===endStage||position(r)<r.best){
  const next=r.cleared===endStage&&difficulties[r.difficulty+1]
  return {action:'map',icon:'map',title:next?'다음 난이도':'스테이지 맵',hint:next?next.name+' 도전':r.cleared===endStage?'다시 등반하기':'최고 구역으로 이동'}
 }
 const task=chapterTask(s)
 if(fight&&fight.failures>=3){
  const title=Math.min(99,fight.failures)+'패 · 최저 '+fight.lowestHp+'%'
  if(s.bag.length&&!s.load.some(Boolean))return {title,icon:'bag',action:'gear',hint:'자동 장착하기'}
  const row=fight.lastFailure==='hp'?1:4
  const cost=quote(s.up[row],1,row)
  const full=activeCuts(r)>=cutLimit
  const rule=fight.stage.difficulty.bossGear
  if(rule&&full&&fight.lowestHp>16){
   if(task.boss&&!task.mark.won)return {title,icon:'switch',action:'power',hint:'전투 보스 처치로 지원'}
   const {count}=bossGearBonus(fight.stage.difficulty,wornPieces(s))
   if(count<s.load.length&&s.bag.length)
    return {title,icon:'bag',action:'gear',hint:grades[rule.minRank]+' 이상 장착 '+count+'/'+s.load.length}
  }
  if(cost.n&&s.gold>=cost.price&&(fight.lowestHp<=16||full))
   return {title,icon:'bolt',action:'train',row,hint:training[row].name+' +1 훈련'}
  if(!full)return {title,icon:'switch',action:'power',hint:'전원 차단으로 약화'}
  if(s.bag.length)return {title,icon:'bag',action:'gear',hint:'장비 강화하기'}
  return {title,icon:'cross',action:'power',hint:'전투에서 장비 획득'}
 }
 // When the relay objective is done, point an under-equipped crew to
 // the bag instead of repeatedly sending them into the same finale.
 if(task.boss&&!task.mark.won&&task.mark.cuts>=task.needed&&s.bag.length){
  const r=bossRules(s)
  if(r.average<r.recommended)return {action:'gear',icon:'bag',title:'최종 보스 준비',hint:'평균 강화 +'+r.recommended+' 권장'}
 }
 if(fight?.lastFailure&&(!task.ready||fight.stage.boss&&activeCuts(r)<cutLimit)){
  return {action:'power',icon:'switch',title:'보스 약화 작전',hint:task.boss&&!task.mark.won&&task.mark.cuts>=task.needed?'전투 보스 처치':'전투에서 전원 차단'}
 }
 if(s.lesson==='new'&&!s.runs&&s.run.best<5)return {action:'practice',icon:'bolt',title:'첫 전투 연습',hint:'튜토리얼 · +'+firstPracticeGold+' G'}
 if(s.bag.length&&!s.load.some(Boolean))return {action:'gear',icon:'bag',title:'장비 장착',hint:'가방에서 자동 장착'}
 if(s.relicTickets>0&&!s.vault.some(v=>v.copies))return {action:'draw',icon:'relic',title:'첫 유물 뽑기',hint:'보유 티켓 '+s.relicTickets+'장 · 자동 적용'}
 if(canForge(s))return {action:'skills',icon:'bolt',title:'고유 무기 강화',hint:'부품으로 피해 증가'}
 const next=upcoming(s)
 if(next?.left&&canLevel(s))return {action:'skills',icon:'bolt',title:'대원 성장',hint:'Lv.'+next.level+' · '+next.name}
 const member=nextRecruit(s)
 if(member&&s.best>=30)return {action:'crew',icon:'bag',title:member.name+' 합류 조건',hint:member.stage+' 또는 뽑기'}
 return {action:'power',icon:'cross',title:'5분 전투 안내',hint:s.best<30?'30초 생존 시 장비':'전원 차단 · 장비 획득'}
}

export function showStep(b:HTMLButtonElement,step:Shortcut){
 const key=step.action+step.title+step.hint
 if(b.dataset.key===key)return
 b.dataset.key=key
 b.dataset.step=step.action
 b.dataset.row=String(step.row??0)
 b.innerHTML=lobbyIcon(step.icon)+'<span><b>'+step.title+'</b><small>'+step.hint+'</small></span>'
 b.setAttribute('aria-label',step.title+' · '+step.hint)
}
