import {missionHelp} from './missionHelp'
import {bossIntel} from '../domain/growth'
import {lobbyIncome} from './lobbyIncome'
import {type Profile} from '../meta'
import {level} from '../domain/campaign'
import {gearSpecs} from '../domain/gearSpecs'
import {routeSpecs} from '../domain/routeSpecs'
import {perCut} from '../domain/outage'
import {lobbyIcon} from './lobbyArt'
import {showGearSpecs} from './gearSpecs'

const metrics=[
 ['keyboard','공격력'],['heart','최대 체력'],['clock','대기시간 감소'],
 ['critical','치명타 확률'],['boss','보스 피해'],['shield','피해 감소']
] as const
import {amountLabel} from '../domain/amounts'
const value=(n:number)=>amountLabel(n,'ko',n>=10000?1:2)
const percent=(n:number)=>(n>0?'+':'')+value(n)+'%'

// Gold and the on-screen kill count change continually. Rebuild the permanent
// snapshot only on a change to the build, and the goal on a change of stage.
export function lobbyReadout(host:HTMLElement,s:Profile,open:(tab:number)=>void){
 const panel=document.createElement('div')
 panel.className='lobby-readout'
 panel.innerHTML=`<button type="button" class="readout-open" aria-haspopup="dialog" aria-label="내 스펙 및 권장 스펙 상세 보기">
  <span class="readout-title">내 스펙 <small>상세 보기 <i></i></small></span>
  <span class="readout-score"><span>${lobbyIcon('cross')}<b></b></span><small>로비 전투력</small></span>
  <span class="readout-goal"><span>권장 전투력</span><b></b></span>
  <span class="readout-gauge"><i></i></span>
  <span class="readout-state"><b></b><small></small></span>
  <span class="readout-stats">${metrics.map(([icon,title])=>'<span>'+lobbyIcon(icon)+'<span>'+title+'</span><b></b></span>').join('')}</span>
  <span class="readout-boss"><span></span><b></b></span>
 </button>`
 const btn=panel.querySelector('button')!
 btn.onclick=()=>showGearSpecs(s,s.run.pilot,true)
 const income=lobbyIncome(s,panel,open)
 const help=document.createElement('button')
 help.className='coach-open';help.hidden=true
 help.onclick=()=>missionHelp(s,open)
 panel.append(help)
 host.append(panel)
 const el=(sel:string)=>btn.querySelector<HTMLElement>(sel)!
 const fields=btn.querySelectorAll<HTMLElement>('.readout-stats b')
 let buildKey='',routeKey='',failureKey='',power=0
 return (failure?:string)=>{
  income()
  const reason=failure==='time'?'시간 초과':'체력 소진'
  const boost=bossIntel(s)
  const hint=failure?reason+' · 돌파 방법 ›'+(boost?'<small>보스 분석 +'+boost+'%</small>':''):''
  if(hint!==failureKey){
   help.hidden=!failure
   help.innerHTML=failureKey=hint
  }
  const r=s.run,h=r.pilot
  const key=[h,level(r),r.cycles,s.crew[h].lv,s.armory.levels[h],...s.crew.map(c=>c.star),...s.vault.map(v=>v.copies),...s.draws.levels,s.characters.length,...s.up,...s.load].join('/')
  if(key!==buildKey){
   buildKey=key
   routeKey=''
   const spec=gearSpecs(s,h)
   power=spec.power
   const a=spec.auto
   const data=[percent(a.attack),value(a.hp),value(a.cooldown)+'%',value(a.crit)+'%',percent(a.boss),value(a.reduction)+'%']
   fields.forEach((field,i)=>{field.textContent=data[i]})
   el('.readout-score b').textContent=value(power)
  }
  const id=[r.difficulty,r.cleared,r.best,r.outage?.count,r.stuck].join('/')
  if(routeKey===id)return
  routeKey=id
  const t=routeSpecs(r),diff=power-t.required
  btn.dataset.fit=t.cleared?'clear':diff>=0?'ready':'below'
  el('.readout-goal b').textContent=t.cleared?'완료':value(t.required)
  el('.readout-gauge i').style.width=(t.cleared?100:Math.min(100,power/t.required*100))+'%'
  el('.readout-state b').textContent=t.cleared?'모든 구역 완료':t.stage
  el('.readout-state small').textContent=t.cleared?'':diff>=0?'권장 달성':value(-diff)+' 부족'
  el('.readout-boss span').textContent=t.cleared?'현재 난이도':t.isBoss?'전원 차단':t.bossStage+' 보스 권장'
  el('.readout-boss b').textContent=t.cleared?'돌파 완료':t.isBoss?(t.cuts?'체력 −'+(t.cuts*perCut)+'%':'미적용'):value(t.bossTarget)

  btn.setAttribute('aria-description',t.stage+' · 로비 전투력 '+value(power)+(t.cleared?' · 돌파 완료':' · 권장 전투력 '+value(t.required)))
 }
}
