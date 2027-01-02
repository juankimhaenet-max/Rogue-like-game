import {ability} from '../ability'
import {gradeChip} from './skillBadges'
import {heroes,type Profile} from '../meta'
import {allCombos,comboRank,fieldSkills as skills} from '../domain/arsenal'
import {compatible,canPin,found,pinned} from '../domain/evolutionGoals'
import {commonFor} from '../domain/sharedSkills'
import {duration,discovered,unlockTime} from '../domain/discovery'
import {canEquipSkill} from '../domain/traits'
import {bindPins,fusionArt,pinButton} from './evolution'
import {equipmentDialog} from './gearStudio'
import {openDetail} from './dock'
import {skillText} from './skillText'
import {skillColor} from './skillMarks'
import './skillInspect.css'

export const related=skills.map(d=>allCombos.flatMap((c,i)=>c.a===d.id||c.b===d.id?[i]:[]))

export function inspectSkill(s:Profile,id:number,save:()=>void){
 const item=skills[id],hero=s.run.pilot,goal=pinned(s)
 const dialog=equipmentDialog('전투 스킬')
 dialog.classList.add('skill-inspector')
 const unlocked=discovered(s,id)
 const state=!unlocked?commonFor(id)?'뽑기 → 스킬 → 공용에서 획득':'생존 시간 '+duration(unlockTime(s,id))+' 남음':!canEquipSkill(hero,id)?'현재 대원은 사용 불가':
   item.owner>=0&&hero!==item.owner?heroes[item.owner].name+'로 교체 필요':'해금 완료'
 const info=item.requires>=0?skills[item.requires].name+' 습득 후 등장':item.exclude>=0?skills[item.exclude].name+'와 동시 사용 불가':''
 const paths=related[id].slice().sort((a,b)=>Number(goal===b)-Number(goal===a)||Number(canPin(s,b))-Number(canPin(s,a))||Number(compatible(hero,b))-Number(compatible(hero,a)))
 const links=paths.map(n=>{
  const c=allCombos[n],owner=skills[c.a].owner
  const requirement=!compatible(hero,n)?(owner>=0?heroes[owner].name+' 전용':'현재 대원은 사용 불가'):
   !discovered(s,id)?'이 스킬을 먼저 해금하세요':!canPin(s,n)?'짝 스킬 해금 필요':''
  return `<div class="fusion-guide" style="--link:${skillColor(c.a)}">
   <div>${fusionArt(n)}<div><b>${c.name}</b><small>${found(s,n)?'발견 완료':'미발견'}</small></div></div>
   <strong>${commonFor(id)&&c.b===id?'재료로 참여 · ':''}${skills[c.a].name} Lv.${comboRank(n)} + ${skills[c.b].name} Lv.1</strong>
   <p>${c.effect}</p>
   ${requirement?'<small>'+requirement+'</small>':pinButton(s,n)}
  </div>`
 }).join('')
 dialog.insertAdjacentHTML('beforeend',`<div class="inspect-lead">${ability(id+12)}
  <div><b>${item.name}</b><small>${gradeChip(item.rarity)} ${item.owner<0?'공용':heroes[item.owner].name+' 전용'} · ${state}</small></div></div>
  ${commonFor(id)?'<p>'+item.desc+' · 스킬을 직접 키우는 조합 3종과 재료로 쓰이는 조합을 볼 수 있어요.</p>':''}
  <div class="inspect-levels">${[1,2,3].map(level=>'<div><b>Lv.'+level+'</b>'+skillText(id,level)+'</div>').join('')}</div>
  ${info?'<p>'+info+'</p>':''}
  ${paths.length?'<h3>진화 조합 '+paths.length+'종</h3><p class="pinned-summary" role="status"></p>'+links:
   '<p>Lv.3까지 강화할 수 있어요. 별도 진화 조합은 없어요.</p>'}`)
 bindPins(dialog,s,save)
 openDetail(dialog)
}
