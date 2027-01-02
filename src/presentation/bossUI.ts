import {type TraceMark,traceRules} from '../domain/serverTrace'
import {breakChapters} from '../domain/bossDuel'
import {canCounter} from '../domain/sortieBoss'
import {guardianMoves,moveTier,bounded,type Cast} from '../domain/bossSkills'
import {rules,difficulties} from '../domain/campaign'
import {grid} from '../domain/powerGrid'
import {guardian} from './guardians'
import {skillIcon} from './skillArt'
import './boss.css'

export function traceLabel(a:TraceMark|undefined,t:number){
 if(!a)return ''
 const left=Math.max(0,Math.ceil((a.impact-t)*10)/10)
 const tint=a.dodged?'#43ffee':'#ff4964'
 const title=a.resolved?(a.dodged?'회피!'+(a.stunned?' · 적 '+a.stunned+'마리 기절':''):'AI 예측탄 발동'):'AI 예측탄 · 붉은 원 밖으로!'
 return '<div class="cast-label trace-label" style="--tint:'+tint+';--light:#fff5b7">'+
  '<svg viewBox="0 0 32 32" fill="none" stroke="'+tint+'" stroke-width="3"><circle cx="16" cy="16" r="11"/><path d="M16 0v10m0 12v10M0 16h10m12 0h10"/></svg>'+
  title+(left?'<small>'+left.toFixed(1)+'초</small><i style="width:'+Math.round(100*(1-left/traceRules.wind))+'%"></i>':'')+'</div>'
}

export function castLabel(c:Cast|undefined,t:number){
 if(!c)return ''
 const age=t-c.started
 if(age>=c.ends)return ''
 const charge=age<c.wind,theme=grid.stations[c.chapter]
 const fraction=charge?age/c.wind:1-(age-c.wind)/(c.ends-c.wind)
 return '<div class="cast-label" data-skill="'+c.skill.id+'" data-phase="'+(charge?'wind':'active')+
  '" style="--tint:'+theme.color+';--light:'+theme.light+'">'+skillIcon(c.chapter)+
  '<div>'+(moveTier(c.slot)&&!c.led&&!c.rage?'<em>'+difficulties[moveTier(c.slot)].name+'</em> ':'')+(charge&&c.led?'<em>예측</em> ':c.rage?'<em>폭주</em> ':'')+c.skill.name+'</div><small>'+
  (charge?'시전 '+Math.max(.1,c.wind-age).toFixed(1)+'초':'발동')+
  '</small><i style="width:'+100*bounded(fraction)+'%"></i></div>'
}
export function guardianBook(chapter:number,difficulty=0){
 return guardianMoves.map((_,i)=>(i+chapter)%guardianMoves.length).map(i=>{
  const item=grid.stations[i],task=breakChapters[i]
  const card=(j:number)=>{
   const skill=guardianMoves[i][j],tier=moveTier(j)
   return `<button class="guardian-skill" data-chapter="${i}" data-index="${j}" data-tier="${tier}" aria-label="${skill.name} 회피 연습">
    <strong>${tier?'<small>'+difficulties[tier].name+'</small>':''}${skill.name}</strong>${skill.hint}</button>`
  }
  const active=guardianMoves[i].map((_,j)=>j).filter(j=>moveTier(j)<=difficulty)
  const preview=guardianMoves[i].map((_,j)=>j).filter(j=>moveTier(j)>difficulty)
  return '<div class="guardian-note" style="--light:'+item.light+';--tint:'+item.color+'">'+
   '<header>'+guardian(i)+'<b>'+rules.chapters[i][1]+'</b><small>'+ (i+1)+'장 · '+rules.chapters[i][0]+'</small>'+skillIcon(i)+'</header>'+
   `<button class="guardian-skill break-key" data-chapter="${i}" data-index="${guardianMoves[i].length}" aria-label="${task.name} 기믹 연습">
    <strong><small>약점 공략</small>${task.name}</strong>${task.hint}${canCounter(i,difficulty)?' · 실패 시 역류':''}</button>`+
   active.map(card).join('')+
   (preview.length?`<details class="advanced-skills"><summary>상위 난이도 미리 연습 · ${preview.length}종</summary>${preview.map(card).join('')}</details>`:'')+'</div>'
 }).join('')
}
