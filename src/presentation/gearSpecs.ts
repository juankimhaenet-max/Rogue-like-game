import {byGrade,effectText,levelOf} from '../domain/relics'
import {gradeBadge} from './relicExhibit'
import {heroes,gear,sets,slots,grades,colors,statNames,pieceDamage,type Profile} from '../meta'
import {bossGearBonus,difficulties} from '../domain/campaign'
import {chapterTask,gates} from '../domain/progression'
import {gearSpecs} from '../domain/gearSpecs'
import {routeSpecs} from '../domain/routeSpecs'
import {perCut} from '../domain/outage'
import {bonus,training,trainingOrder} from '../domain/training'
import {weaponDamage,hasteBonus,autoPeriod,unlockedCount,autoKits} from '../domain/pilotGrowth'
import {items} from '../domain/arsenal'
import {bossBonus} from '../domain/sortieBoss'
import {gearRanks,setMark} from './gearMarks'
import {gearArt} from '../gearArt'
import {portrait} from '../render'
import {wardrobe} from './wardrobe'
import {lobbyIcon} from './lobbyArt'
import {equipmentDialog} from './gearStudio'
import {openDetail} from './dock'
import './gearSpecs.css'

import {totalImpact} from '../domain/spotlight'
const num=(n:number)=>Number(n.toFixed(2)).toLocaleString('ko-KR')
const pct=(n:number)=>num(n)+'%'
const plus=(n:number,suffix='%')=>(n>0?'+':'')+num(n)+suffix
const extraLabels:Record<string,string>={
 iceShield:'냉기 보호막',iceBreak:'냉기 파쇄 피해',pulseInterval:'방전 간격',overLimit:'초과 회복 전환율',
 mintShield:'방전 보호막',discharge:'방전 피해',reserve:'비상 보호막',gold:'골드 보너스',
 loot:'장비 획득 확률',shards:'다이아 획득 확률',rare:'희귀 가중치'
}
const section=(name:string,rows:string,icon:Parameters<typeof lobbyIcon>[0])=>
 `<div class="spec-block"><h3>${lobbyIcon(icon)}${name}</h3>${rows}</div>`
const pair=(label:string,value:string)=>`<div class="spec-line"><span>${label}</span><b>${value}</b></div>`
const matrix=(rows:string[][],head=['능력치','로비','전투'])=>
 `<table><thead><tr>${head.map(v=>'<th scope="col">'+v+'</th>').join('')}</tr></thead>
 <tbody>${rows.map(([label,a,b])=>`<tr><th scope="row">${label}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`

export function showGearSpecs(s:Profile,h:number,fromLobby=false){
 const {auto:a,field:f,current:c,boss,pieces,extra,power,speed,entryShield,level,rebirth}=gearSpecs(s,h)
 const hero=heroes[h],crew=s.crew[h],weapon=s.armory.levels[h]
 const look=wardrobe(s,h)
 const lowest=slots.filter((_,i)=>pieces[i]?.rank===look.rank)
 const appearance=pair('대원 의상',look.code+' · '+look.name)+
  '<p>'+(lowest.length?'착용한 장비 중 가장 낮은 등급에 맞춰져요. 빈 부위는 제외해요.<br>현재 기준 부위 · '+lowest.join(', '):'장비를 착용하면 최저 등급에 맞춰 의상이 바뀌어요.')+'</p>'
 const dialog=equipmentDialog('상세 스펙')
 dialog.classList.add('gear-specs')
 const summary=`<div class="spec-hero">
  <img src="${portrait(h)}" alt="">
  <div><small>${hero.name} · ${hero.job}　Lv.${crew.lv}</small><strong>기본 전투력 <b>${num(c.power)}</b></strong>
   <small>최종 보스 피해 <b>${plus(c.final)}</b></small></div></div>`
 const common=matrix([
  ['최대 체력',num(a.hp),num(f.hp)],
  ['공격력 보너스',plus(a.attack),plus(f.attack)],
  ['공격 대기시간 감소',pct(a.cooldown),pct(f.cooldown)],
  ['치명타 확률',pct(a.crit),pct(f.crit)],
  ['치명타 피해',pct(a.critical),pct(f.critical)],
  ['보스 특화 피해',plus(a.boss),plus(f.boss)],
  ['장비 추가 피해',plus(c.lobby),plus(c.damage)],
  ['속성 피해',plus(a.element),plus(f.element)],
  ['고정 피해 감소',num(a.armor),num(f.armor)],
  ['피해 감소율',pct(a.reduction),pct(f.reduction)],
  ['회피율',pct(a.evade),pct(f.evade)],
  ['초당 회복',num(a.regen),num(f.regen)],
  ['회복량 보너스',plus(a.v.heal||0),plus(f.v.heal||0)],
  ['지원기 수',num(a.squad),num(f.squad)]
 ])
 const equipped=pieces.map((g,i)=>{
  if(!g)return `<div class="spec-item empty"><i>＋</i><span>${slots[i]} · 미착용</span><b>—</b></div>`
  const d=gear[g.id]
  return `<div class="spec-item" style="--ink:${colors[g.rank]}">${gearArt(g.id)}
   <div><small>${slots[i]} · ${gearRanks[g.rank]} +${g.lv}</small><strong>${d.name}</strong></div>
   <div><small>전투 ${plus(pieceDamage(g))}</small><b>최종 보스 ${plus(bossBonus(g.lv))}</b></div>
  </div>`
 }).join('')
 const active=c.set<0?pair('세트 효과','미발동'):pair(setMark(c.set)+sets[c.set].name,sets[c.set].title)+'<p>'+sets[c.set].desc+'</p>'
 const extraRows=extra.map(k=>{
  const name=statNames[k]||k
  const unit=k==='pulseInterval'?'초':k==='overLimit'||name.endsWith('%')?'%':''
  return [extraLabels[k]||name.replace(/%$/,''),...([a,f].map(({v})=>v[k]?num(v[k])+unit:'—'))]
 })
 const effects=byGrade.map(({id,short})=>{
  const level=levelOf(s.vault[id].copies)
  return level?pair(gradeBadge(id)+short+' · '+level+'단계',effectText(id,level)):''
 }).join('')
 const skills=autoKits[h].slice(0,unlockedCount(s,h)).map((move,i)=>pair(move.name,num(autoPeriod(s,h,i))+'초')).join('')
 const trainingRows=trainingOrder.map(i=>pair(training[i].name+' Lv.'+s.up[i],plus(bonus(i,s.up[i]),training[i].unit))).join('')
 const route=routeSpecs(s.run)
 const assisted=!route.cleared&&chapterTask(s).ready
 const difficulty=difficulties[s.run.difficulty],rule=difficulty.bossGear
 const gearBonus=bossGearBonus(difficulty,pieces)
 const guard=assisted?100-(100-gearBonus.guard)*(1-gates.weaken/100):gearBonus.guard
 const lobbyBoss=rule?pair(grades[rule.minRank]+' 이상 착용',gearBonus.count+' / '+slots.length+'부위')+
  pair('로비 보스에게 주는 피해',plus(gearBonus.damage))+
  pair('로비 보스 공격력'+(assisted?' · 지원 포함':''),plus(-guard))+
  '<p>한 부위당 피해 +'+pct(rule.damage)+' · 보스 공격력 −'+pct(rule.guard)+'<br>장비 효과는 챕터 지원과 곱해서 적용되며 로비 전투력에는 포함되지 않아요.</p>':''
 const targets=section('로비 · '+route.stage,
  pair('로비 전투력',num(power))+(route.cleared?pair('진행 상태','모든 구역 완료'):
   pair('권장 전투력',num(route.required))+
   pair('현재 구역',power>=route.required?'권장 달성':num(route.required-power)+' 부족')+
   (route.isBoss?'':pair(route.bossStage+' 보스 권장',num(route.bossTarget)))+
   (route.cuts?pair('전원 차단 반영','보스 체력 −'+route.cuts*perCut+'%'):'')+
   (assisted?pair('챕터 지원','적 공격력 −'+gates.weaken+'% · 보스 +'+gates.extraTime+'초'):'')+
   '<p>권장 전투력은 참고치예요. 스킬과 장비 조합에 따라 결과가 달라져요.</p>')+lobbyBoss,'map')
 const pages=[
  fromLobby?targets:'',
  section('등급 · 대원 · 유물',pair('착용 등급',plus(a.v.gearForce||0))+pair('합류 · 선택 대원 승성',plus(a.v.teamForce||0))+
   pair('유물 진열장',plus(a.v.relicForce||0))+pair('최종 피해 합계',plus(totalImpact(a.v)))+
   '<p>세 보너스를 더해 로비와 직접 전투의 모든 타격에 한 번씩 적용해요.</p>','cross'),
  section('기본 능력치',common+'<p>현재 장비와 각 모드의 유물·강화를 반영했어요. 전투 중 선택하는 스킬과 일시 효과는 제외해요.</p>','cross'),
  section('전투 · 최종 보스',pair('장비 평균 강화','+'+num(boss.average)+' / 권장 +'+boss.recommended)+
   pair('최종 보스 강화 보너스',plus(c.final))+pair('최종 보스 피해 합계',plus(c.boss))+
   '<p>등급·대원·유물의 최종 피해와 장비 추가 피해, 보스 특화 피해, 최종 보스 강화 보너스를 곱한 결과예요.</p>'+
   pair('입장 보호막',pct(entryShield))+pair('이동 속도',plus(speed))+pair('공격 범위',plus(Math.min(24,f.v.range||0)))+
   pair('수집 범위',plus(f.v.magnet||0))+pair('시작 재추첨',f.rolls+'회'),'shield'),
  section('착용 장비 '+pieces.filter(Boolean).length+' / '+slots.length,appearance+equipped+active,'bag'),
  fromLobby?'':targets,
  section('로비 · 전투력',pair('로비 전투력',num(power))+pair('플레이어 레벨','Lv.'+level)+pair('환생 '+s.run.cycles+'회','최종 피해 ×'+num(rebirth))+
   pair(items[hero.weapon].name+' +'+weapon,'무기 피해 '+plus(weaponDamage(weapon)))+pair('자동 스킬 대기시간 감소',pct(hasteBonus(weapon)))+skills,'bolt'),
  section('로비 강화',trainingRows,'gear'),
  section('유물 · 자동 적용',effects||'<p>유물 뽑기에서 획득한 효과가 로비와 전투에 적용됩니다.</p>','relic'),
  extraRows.length?section('추가 효과',matrix(extraRows,['효과','로비','전투']),'book'):''
 ]
 dialog.insertAdjacentHTML('beforeend',summary+'<div class="spec-scroll" role="region" aria-label="능력치 명세" tabindex="0">'+pages.join('')+'</div>')
 if(fromLobby){
  dialog.classList.add('menu-detail','lobby-specs')
  dialog.showModal()
 }else openDetail(dialog)
 return 'exit'
}
