import {gearSpecs} from '../domain/gearSpecs'
import {grades,type Profile} from '../meta'
import {allStages,bossInterval,endStage,rules,sector} from '../domain/campaign'
import {amountLabel} from '../domain/amounts'
import {dropWeights,minuteRate,recommendedLevel,gradeTarget} from '../domain/economy'
import {highestClear} from '../domain/identity'
import {highestGoal} from './stageGoal'
import {routeSpecs} from '../domain/routeSpecs'
import {incomeRate,firstPrize} from '../application/expedition'
import {num,openEconomy} from './economySheet'

function inspect(s:Profile,d:number,zone:number){
 const r={...s.run,difficulty:d,cleared:zone-1},target=sector(r)
 const index=d*endStage+zone,done=index<=s.run.best
 const {required}=routeSpecs(r),power=gearSpecs(s,r.pilot).power
 const ratio=power/required
 const level=done?'돌파 완료':ratio>=1.2?'여유':ratio>=.93?'적정':ratio>=.7?'도전':'고난도'
 return {target,level,power,required,index,done}
}
export function routeSummary(s:Profile,d:number,zone:number){
 const {level,power,required}=inspect(s,d,zone)
 return (zone-1)%rules.length+1+'구역 · '+level+'　'+amountLabel(power)+' / 권장 '+amountLabel(required)+'　›'
}
export function scout(s:Profile,d:number,zone:number){
 const view=openEconomy('구역 정찰','earn')
 const start=Math.floor((zone-1)/rules.length)*rules.length+1
 const draw=()=>{
  const {target,level,power,required,index,done}=inspect(s,d,zone)
  const reward=firstPrize(s,target),rate=incomeRate(s)
  const line=(name:string,v:string)=>'<div class="eco-label"><b>'+name+'</b><strong>'+v+'</strong></div>'
  const goal=highestGoal(s,index)
  const drops=dropWeights(index).map((p,i)=>p?grades[i]+' '+num(p*100)+'%':'').filter(Boolean)
  const progress=Math.max(s.run.best,index)
  const end=Math.min(allStages,progress+bossInterval-progress%bossInterval)
  view.draw('<div class="scout-pick"><button data-step="-1" aria-label="이전 구역" '+(zone===start?'disabled':'')+'>‹</button><select aria-label="정찰 구역">'+
   Array.from({length:rules.length},(_,i)=>'<option value="'+(start+i)+'" '+(start+i===zone?'selected':'')+'>'+highestClear(d*endStage+start+i)+((start+i)%bossInterval?'':' · 보스')+'</option>').join('')+'</select><button data-step="1" aria-label="다음 구역" '+(zone===start+rules.length-1?'disabled':'')+'>›</button></div>'+
   '<div class="eco-item">'+line('예상 난이도',level)+line('내 전투력',num(power))+line('권장 전투력',num(required))+
   '<progress aria-label="권장 전투력 대비" max="'+required+'" value="'+Math.min(required,power)+'"></progress>'+
   line('추천 장비',grades[gradeTarget(index-1)]+' · 평균 +'+recommendedLevel(index-1))+'</div>'+
   '<div class="eco-item">'+line(done?'첫 돌파 기준 · 수령 완료':'첫 돌파',num(reward.gold)+' G')+line('계정 EXP',num(reward.xp)+(reward.red?' · 레드 +1':''))+
   line(done?'현재 수입 유지':'돌파 후 분당 수입',num(minuteRate(Math.max(index,s.run.best),rate))+' G')+
   '<small>장비 상자 · 이 구역 돌파 기준</small><div>'+drops.join(' · ')+'</div></div>'+
   '<div class="eco-item">'+line('다음 목표',goal)+(progress<allStages?'<small>다음 보스 · '+highestClear(end)+' 돌파 시 레드다이아 +1</small>':'')+'</div>'+
   '<p class="eco-note">현재 장착과 로비 강화 기준이에요. 권장 전투력은 입장 조건이 아니며, 재도전 시 최고 구역의 수입이 유지돼요.</p>')
  view.body.querySelector('select')!.onchange=e=>{zone=Number((e.target as HTMLSelectElement).value);draw()}
  view.body.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(b=>b.onclick=()=>{zone+=Number(b.dataset.step);draw()})
 }
 draw()
}
