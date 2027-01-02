import {colors,gear,grades,heroes,sets,slots,type Profile} from '../meta'
import {crewGates} from '../domain/crewAccess'
import {gates,itemPool,stageGoal} from '../domain/progression'
import {milestones} from '../domain/pilotGrowth'
import {gradeChip,skillFrame,newBadge} from './skillBadges'
import {firstSkillPull,activeMove,canProgress,rollSize,drawConfig as config,equipmentOdds,moveCatalog,skillId,titles,type DrawItem,type DrawReceipt,type Pool} from '../domain/summons'
import {gearArt} from '../gearArt'
import {gearPortrait,portrait} from '../render'
import {gearRanks} from './gearMarks'
import {moveArt} from './autoArt'
import {detailSheet} from './relicExhibit'
import {walletGem} from './lobbyArt'
import {commonGrades,commonPool,commonSkills,remainingCommon} from '../domain/sharedSkills'
import {commonOrder,commonCount,commonFacts,commonGrid,commonIcon,commonTier,sharedState} from './sharedView'
import {starRoll} from './highlight'
import {gearImpact,starImpact} from '../domain/spotlight'

export const price=(n:number)=>n.toLocaleString('ko-KR')
export const redIcon=`<i class="crimson-gem" aria-hidden="true">${walletGem}</i>`
const percent=(n:number)=>Number(n.toFixed(4))+'%'
const badge=(title:string,tone:string)=>`<span class="roll-chip" style="--glow:${tone}">${title}</span>`
const face=(i:number)=>`<img alt="" src="${portrait(i)}">`
const gearLabel=(r:number)=>badge(gearRanks[r],colors[r])
const owned=(s:Profile,h:number)=>s.characters.includes(heroes[h].name)
const crewState=(s:Profile,h:number)=>owned(s,h)?'★'+s.crew[h].star+' · Lv.'+s.crew[h].lv:'첫 합류 Lv.'+crewGates[h].startLevel
const allSkills=moveCatalog.length
const skillMark=(id:number)=>moveArt(moveCatalog[id].hero,moveCatalog[id].slot)
const activeLabel=(s:Profile,h:number)=>s.run.pilot===h?'사용 중':'선택 시'
function pending(s:Profile,id:number){
 const {hero,slot}=moveCatalog[id],gate=gates.auto[slot]
 const goals=[]
 if(!owned(s,hero))goals.push(heroes[hero].name+' 합류')
 const level=owned(s,hero)?s.crew[hero].lv:Math.max(s.crew[hero].lv,crewGates[hero].startLevel)
 if(level<milestones[slot])goals.push('Lv.'+milestones[slot])
 if(s.run.best<gate)goals.push(stageGoal(gate))
 return goals.join(' · ')
}

// Include stored boosts on other pilots, even before they join.
export function newMoves(s:Profile,read:()=>boolean){
 const rows=s.draws.unread.skill.slice().sort((a,b)=>a-b).map(id=>{
  const {hero,name}=moveCatalog[id],level=s.draws.levels[id],gate=pending(s,id)
  const where=gate?'적용 조건 · '+gate:hero===s.run.pilot?'로비 적용 중':heroes[hero].name+' 선택 시 적용'
  return `<div>${skillMark(id)}<div><b>${name} +${level}</b>
   <small>${where}</small></div><strong>${heroes[hero].name}<br>피해 +${level*config.skill.damage}%</strong></div>`
 }).join('')
 const sheet=detailSheet('새 자동 스킬 강화','<div class="fresh-moves">'+rows+'</div>','skill-inbox')
 sheet.insertAdjacentHTML('beforeend','<button data-read-all>모두 확인</button>')
 sheet.querySelector('[data-read-all]')!.addEventListener('click',()=>{if(read())sheet.close()})
}

export function status(s:Profile,k:Pool){
 if(k==='crew')return '합류 '+s.characters.length+' / '+heroes.length
 if(k==='shared')return '해금 '+commonCount(s)
 if(k==='skill')return '강화 '+s.draws.levels.filter(Boolean).length+' / '+allSkills
 return '장비 '+s.bag.length+'개'
}
export function drawHint(s:Profile,k:Pool){
 if(k==='crew')return '틴트 합류 시 전원 피해 +'+config.crew.impact[1]+'% · 리프 +'+config.crew.impact[2]+'%'
 if(k==='shared')return remainingCommon(s)===1?'마지막 스킬 확정 · 전투 중 카드로 등장':'직접 전투 전용 · 중복 없음 · 카드를 눌러 조합 보기'
 if(k==='skill')return '오버클럭 '+config.skill.overclock+'% · 한 번에 최대 +'+config.skill.bonusLevels+' · 잠금 해제 후 적용'
 return '장착 시 최종 피해 '+config.gear.ranks.map(r=>gearRanks[r.rank]+' +'+gearImpact(r.rank)+'%').join(' · ')
}

// Static catalog art. No preview here samples a roll or preselects a reward.
export function showcase(s:Profile,k:Pool){
 if(k==='crew')return `<div class="roster-art">${heroes.map((hero,i)=>`<button type="button" data-info="${i}" style="--glow:${hero.color}">
   <em>${hero.job}</em><img alt="" src="${gearPortrait(i)}"><b>${hero.name}</b><small>${crewState(s,i)}</small>
   <strong>${config.crew.chances[i]}%</strong></button>`).join('')}</div>`
 if(k==='shared')return commonGrid(s)
 if(k==='skill')return `<div class="skill-lines">${heroes.map((hero,h)=>`<div style="--glow:${hero.color}">
   <div class="roll-byline">${face(h)}<b>${hero.name}</b><small>${owned(s,h)?'Lv.'+s.crew[h].lv:'합류 전'}</small></div>
   <div class="roll-moves">${milestones.map((_,i)=>{
    const id=skillId(h,i),m=moveCatalog[id],n=s.draws.levels[id],ready=activeMove(s,h,i)
    const fresh=s.draws.unread.skill.includes(id)
    return `<button data-info="${id}" data-ready="${ready}" style="--glow:${m.color}" aria-label="${hero.name} ${m.name} +${n} ${ready?activeLabel(s,h):'해금 전'}${fresh?', NEW':''}">
     ${moveArt(h,i)}${fresh?newBadge:''}<span>${n?(ready?'+':'보관 +')+n:ready?activeLabel(s,h):'잠김'}</span></button>`
   }).join('')}</div></div>`).join('')}</div>`
 const examples=equipmentOdds(s),pool=itemPool(s)
 const samples=[2,5,0,3,6].map((slot,i)=>examples.find(d=>d.slot===slot&&d.set===i%pool)!)
 return `<div class="gear-signal"><b>SR 이상 확정</b>
  <div class="gear-samples">${samples.map(({id,name})=>`<button type="button" data-info="${id}" aria-label="${name} 장비 예시">${gearArt(id)}</button>`).join('')}</div>
  <small>등장 예시 · 현재 ${examples.length}종</small></div>`
}

export function rateStrip(k:Pool,s:Profile){
 if(k==='crew')return '<b>첫 획득 즉시 합류</b><span>·</span>이지 5장 · 10장에서도 합류'
 if(k==='shared'){
  const pool=commonPool(s)
  if(!pool.total)return '<b>수집 완료</b> 모든 대원 사용 가능'
  return commonGrades.map((tier,i)=>'<span style="'+skillFrame(i+1)+'" data-grade="'+tier+'">'+tier+' '+pool.byGrade(tier)+'%</span>').join('')
 }
 if(k==='skill')return `<b>로비 자동 스킬</b> ${allSkills}종 · 각 ${percent(100/allSkills)}`
 return config.gear.ranks.map(r=>`<span>${gearLabel(r.rank)} ${r.chance}%</span>`).join('')
}

function explain(k:Pool){
 if(k==='crew')return `틴트 합류 시 전 대원 최종 피해 +${config.crew.impact[1]}%, 리프 +${config.crew.impact[2]}%. 중복으로 별이 오를 때마다 선택한 대원의 피해가 키온 +${config.crew.starImpact[0]}%, 틴트 +${config.crew.starImpact[1]}%, 리프 +${config.crew.starImpact[2]}%씩 늘어요.  중복은 자동 승성하며 최고 ★${config.crew.maxStars}에서 또 나오면 레드다이아 ${config.crew.refund}개로 바뀌어요. 이지 5-30과 10-30 최초 돌파 보상에도 같은 규칙이 적용돼요.`
 if(k==='shared')return '공용 스킬은 장비와 같은 R · SR · SSR · L 등급으로, 이 뽑기에서만 얻어요. 해금한 스킬은 추첨에서 빠지고 나머지 스킬의 가중치 비율에 따라 다음 확률이 정해져요. 여러 개를 뽑아도 매번 같은 방식으로 다시 계산해요. 모든 대원의 직접 전투에서만 등장하며 매판 Lv.1부터 선택해요.'
 if(k==='skill')return `스킬은 균등 확률입니다. 각 스킬이 뽑히면 기본 강화 ${100-config.skill.overclock}%로 +1, 오버클럭 ${config.skill.overclock}%로 최대 +${config.skill.bonusLevels}가 됩니다. 스킬별 오버클럭 확률은 1회당 ${percent(config.skill.overclock/allSkills)}입니다. 남은 단계까지만 적용돼요. 강화 1단계마다 해당 스킬의 로비 피해 +${config.skill.damage}%씩 최대 +${config.skill.damage*config.skill.maxLevel}%까지 올라요. 해금 전에는 보관하고, +${config.skill.maxLevel} 이후 중복은 레드다이아 ${config.skill.refund}개로 바뀌어요. 직접 전투의 스킬과 별도예요.`
 return '장착 부위마다 최종 피해가 올라요. '+config.gear.ranks.map(r=>gearRanks[r.rank]+' +'+gearImpact(r.rank)+'%').join(' · ')+'. 한 번에 장비 한 개를 얻어요. 등급을 뽑고, 부위와 해금한 세트를 균등하게 정해요. 같은 세트·부위 안의 장비는 확률이 같아요. 신화 이상은 나오지 않아요.'
}
function rateRow(art:string,name:string,info:string,rate:string){
 return `<div class="roll-odds-line">${art}<div><b>${name}</b><small>${info}</small></div><strong>${rate}</strong></div>`
}
export function showPoolOdds(s:Profile,k:Pool){
 let rows=''
 if(k==='crew')rows=heroes.map((h,i)=>rateRow(face(i),h.name,crewState(s,i),config.crew.chances[i]+'%')).join('')
 if(k==='shared'){
  const pool=commonPool(s)
  rows='<div class="roll-odds-grades">'+rateStrip(k,s)+'</div>'+commonOrder.map(id=>{
   const m=commonSkills[id]
   return rateRow(commonIcon(id),gradeChip(m.rarity)+' '+m.name,m.tag+' · '+(s.draws.shared[id]?'해금 완료':'가중치 '+m.weight),pool.percent(id)+'%')
  }).join('')
 }
 if(k==='skill')rows=moveCatalog.map(({hero,slot,name},id)=>rateRow(moveArt(hero,slot),name,heroes[hero].name+' · +'+s.draws.levels[id]+' '+(activeMove(s,hero,slot)?activeLabel(s,hero):'해금 대기'),percent(100/allSkills))).join('')
 if(k==='gear'){
  const choices=equipmentOdds(s)
  rows=`<div class="roll-odds-grades">${rateStrip(k,s)}</div>
   <p>현재 ${choices.length}종 · 아래는 장비 한 종류를 해당 등급으로 뽑을 1회 확률이에요.</p>
   <div class="roll-table"><div><b>장비명</b>${config.gear.ranks.map(r=>gearLabel(r.rank)).join('')}</div>
    ${choices.sort((a,b)=>a.slot-b.slot||a.set-b.set).map(g=>`<div><span>${gearArt(g.id)}<b>${g.name}<small>${slots[g.slot]} · ${sets[g.set].name}</small></b></span>${config.gear.ranks.map(r=>`<strong>${percent(g.share*r.chance)}</strong>`).join('')}</div>`).join('')}
   </div>`
 }
 detailSheet(titles[k]+' 뽑기 확률',`<p>1회당 레드다이아 ${config[k].price}개 · ${k==='shared'?remainingCommon(s)?'다음 1회 기준 확률이에요.':'모든 스킬을 해금했어요.':'10회도 매번 같은 확률로 독립 추첨해요. 회차별 추가 보장은 없어요.'}</p>
   <p>${explain(k)}</p>${rows}
   ${canProgress(s,k)?'<p>표시한 개별 확률은 반올림해 합계가 100%와 조금 다를 수 있어요.</p>':''}`,'pool-odds')
}

export function inspectPrize(s:Profile,k:Pool,id:number,p?:DrawItem){
 let art='',title='',body='',sub='',tone=''
 if(k==='crew'){
  const h=heroes[id],gate=crewGates[id]
  title=h.name+' · '+h.job
  art=`<img alt="" src="${gearPortrait(id)}">`
  sub=crewState(s,id)
  tone=h.color
  body=`<b>${h.skill}</b> · ${gate.desc}<p>${h.story}</p>`
  if(id)body+=`<p>${gate.stage} 최초 돌파 또는 뽑기로 합류해요. 먼저 뽑았다면 최초 돌파 때 중복 보상을 받아요.</p>`
  body+=`<p>${id?'합류 시 전 대원 최종 피해 +'+config.crew.impact[id]+'% · ':''}개인 최종 피해 +${starImpact(id,s.crew[id].star)}% · 승성마다 +${config.crew.starImpact[id]}%</p>
  <p>중복 시 ★+1 · ★${config.crew.maxStars} 이후 레드다이아 +${config.crew.refund}</p>`
 }else if(k==='skill'){
  const m=moveCatalog[id],bonus=config.skill.damage,now=s.draws.levels[id],wait=pending(s,id)
  art=skillMark(id);title=m.name;tone=m.color
  sub=heroes[m.hero].name+' · 로비 자동 스킬'
  body=`<b>강화 +${now} · 피해 +${now*bonus}%</b><p>${m.text}</p>
    <p>${wait?'해금 후 자동 적용 · '+wait:s.run.pilot===m.hero?'로비 전투에 적용 중':heroes[m.hero].name+' 선택 시 로비에서 자동 적용'}</p>
    <p>${explain(k)}</p>`
 }else if(k==='shared'){
  const m=commonSkills[id]
  title=m.name;art=commonIcon(id);tone=colors[m.rarity]
  sub=gradeChip(m.rarity)+' '+sharedState(s,id)+(s.draws.shared[id]?' · 직접 전투':' · 다음 추첨 '+percent(commonPool(s).percent(id)))
  body=`<b>${m.desc}</b>${commonFacts(id)}`
 }else{
  const g=gear[id]
  title=g.name;art=gearArt(id);tone=colors[p?.level??4]
  sub=slots[g.slot]+' · '+sets[g.set].name+' 세트'
  body=`<b>부위 강화 +${s.smith.levels[g.slot]}${p?' · 장착 시 최종 피해 +'+gearImpact(p.level)+'%':''}</b><p>${sets[g.set].desc}</p><div class="roll-odds-grades">${rateStrip(k,s)}</div><p>같은 장비도 각각 가방에 들어가요. 같은 부위·등급의 장비 두 개를 합성할 수 있어요.</p>`
 }
 detailSheet(title,`<div class="roll-focus" style="--glow:${tone}"><div>${art}</div><strong>${sub}</strong>${body}</div>`)
}

function result(s:Profile,k:Pool,p:DrawItem){
 const {id,level,refund}=p
 let name='',art='',note='',tag='',tone=''
 if(k==='crew'){
  const h=heroes[id]
  name=h.name;tone=h.color;art=`<img alt="" src="${gearPortrait(id)}">`
  tag=level===1?'첫 합류':'승성'
  note=level===1?'Lv.'+crewGates[id].startLevel+' · 선택 가능':'★'+(level-1)+' → ★'+level
 }else if(k==='skill'){
  const m=moveCatalog[id],open=activeMove(s,m.hero,m.slot)
  art=skillMark(id);name=m.name;tone=m.color
  tag=(p.overclock?'오버클럭':heroes[m.hero].name)+' · '+(open?'강화':'보관')
  note='+'+level+' · 피해 +'+level*config.skill.damage+'%'
 }else if(k==='shared'){
  const m=commonSkills[id]
  name=m.name;art=commonIcon(id);tone=colors[m.rarity]
  tag=m.tier+' · 첫 해금'
  note=m.tag+' · '+m.evolution+' 외 2종'
 }else{
  name=gear[id].name;art=gearArt(id);tag=gearRanks[level]+' · '+grades[level];tone=colors[level]
  note=sets[gear[id].set].name
 }
 if(refund){tag='최고 단계 중복';note='레드다이아 +'+refund}
 return {name,art,note,tag,tone}
}
export const refundTotal=(r:DrawReceipt)=>r.items.reduce((a,p)=>a+p.refund,0)
export function showPoolHistory(s:Profile,k:Pool){
 const entries=s.draws.history[k].map(r=>{
  const when=new Date(r.at).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
  const rebate=refundTotal(r)
  return `<div class="roll-log"><div><strong>${r.items.length}회 · −${price(r.paid)}</strong><small>${when}</small></div>
   ${rebate?'<p>레드다이아 +'+price(rebate)+' 환급</p>':''}
   ${r.items.map(p=>{
    const a=result(s,k,p)
    const label=p.refund?a.note:k==='shared'?a.tag:k==='skill'?(p.overclock?'오버클럭 · ':'')+heroes[moveCatalog[p.id].hero].name+' +'+p.level:k==='crew'?a.tag+' ★'+p.level:gearRanks[p.level]
    return `<div>${a.art}<b>${a.name}</b><span style="color:${a.tone}">${label}</span></div>`
   }).join('')}</div>`
 }).join('')
 detailSheet(titles[k]+' 뽑기 내역',entries?'<p>최근 20건 · 레드다이아 사용과 환급 내역</p>'+entries:'<div class="archive-empty">아직 뽑기 내역이 없어요.</div>')
}
export const destination:Record<Pool,string>={crew:'대원 선택',skill:'자동 스킬',shared:'공용 스킬',gear:'장비 가방'}
export function report(s:Profile,k:Pool,r:DrawReceipt){
 const rebate=refundTotal(r),single=r.items.length===1
 const featured=starRoll(s,k,r.items,p=>result(s,k,p).art,id=>pending(s,id))
 const cards=r.items.map((p,i)=>{
  const a=result(s,k,p)
  const fresh=(k==='shared'||k==='skill')&&firstSkillPull(k,p)&&s.draws.unread[k].includes(p.id)
  const frame=k==='shared'?';'+skillFrame(commonSkills[p.id].rarity):''
  let hint=''
  if(single){
   if(p.refund)hint='환급액을 잔액에 반영했어요.'
   else if(k==='shared')hint=commonSkills[p.id].desc
   else if(k==='skill'){
    const wait=pending(s,p.id)
    const h=moveCatalog[p.id].hero
    hint=wait?'해금 조건 · '+wait:s.run.pilot===h?'로비에서 자동 적용':heroes[h].name+' 선택 시 로비에서 자동 적용'
   }else if(k==='gear')hint=slots[gear[p.id].slot]+' · 가방에 지급했어요'
   else hint=heroes[p.id].job+' · '+heroes[p.id].skill
  }
  return `<button data-award="${i}" ${k==='shared'?'data-grade="'+commonSkills[p.id].tier+'"':''} data-tier="${k==='gear'?p.level-1:k==='crew'?p.id+1:k==='shared'?commonTier(p.id):p.overclock?3:1}" style="--glow:${a.tone}${frame}">
    <span class="roll-object">${a.art}${fresh&&k==='skill'?newBadge:''}</span><div><small>${fresh&&k==='shared'?newBadge+' ':''}${a.tag}</small><b>${a.name}</b><em>${a.note}</em>${k==='shared'&&!single?'<span class="roll-info">'+commonSkills[p.id].desc+'</span>':''}</div>
    ${hint?'<span class="award-hint">'+hint+'</span>':''}
   </button>`
 }).join('')
 const totals=k==='crew'?'합류 '+r.items.filter(p=>p.level===1).length+'명 · 승성 '+r.items.filter(p=>p.level>1&&!p.refund).length+'회':
  k==='shared'?r.items.length+'종 해금 · 카드를 눌러 진화 조합 확인':
  k==='gear'?'가방에 '+r.items.length+'개 지급':
   '강화 '+r.items.filter(p=>!p.refund&&!pending(s,p.id)).length+'회 · 해금 대기 '+r.items.filter(p=>!p.refund&&!!pending(s,p.id)).length+'회'
 return `<div class="prize-report" data-tier="${featured.tier}" role="region" aria-label="뽑기 결과">
  <div class="prize-title"><b>${titles[k]} 뽑기 결과</b><small>레드다이아 −${price(r.paid)}</small></div>
  ${single?'':featured.html}
  ${single?'':`<p class="roll-totals">${totals}${rebate?' · 환급 +'+price(rebate):''}</p>`}
  <div class="roll-results ${single?'solo':'multi'}">${cards}</div>
  ${single?featured.html:''}
  <div class="prize-actions"><button data-collection>${destination[k]}</button>${s.core>=r.paid&&canProgress(s,k)&&(single||r.items.length===rollSize(s,k))?'<button data-repeat data-draw="'+r.items.length+'">'+r.items.length+'회 더</button>':''}<button class="vault-goto" data-dismiss>확인</button></div>
 </div>`
}
