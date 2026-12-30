import {inspectSkill,related} from './skillInspect'
import {skillColor} from './skillMarks'
import {emblem,pinButton,bindPins,discoveryLabel} from './evolution'
import {canPin,compatible} from '../domain/evolutionGoals'
import {ability,kitIcon} from '../ability'
import {WAVE_SECONDS} from '../run'
import {crafted} from '../domain/gearCatalog'
import {gearArt} from '../gearArt'
import {fitting} from './gearStudio'
import {gates,itemPool,routeHint,canCraft} from '../domain/progression'
import {heroes,colors,grades,slots,sets,relics,fmt,gear,craft,type Profile} from '../meta'
import {canEquipSkill,canEquipWeapon} from '../domain/traits'
import recipes from '../data/evolutions.json'
import passives from '../data/passives.json'
import {weapon,allCombos,fieldSkills as skills,comboRank} from '../domain/arsenal'
import {duration,discovered,unlockTime,availableCount,progressToNext} from '../domain/discovery'

export function nextSkill(s:Profile,time=0){
 const next=progressToNext(s,time)
 if(!next)return ''
 const d=skills[next.id],owner=d.owner>=0?' · '+heroes[d.owner].name+' 전용':''
 return '<div class="next-skill">'+ability(next.id+12)+'<div><b>다음 해금 · '+d.name+owner+'</b>'+
  '<small>전투 누적 생존 '+duration(next.remaining)+' 남음</small>'+
  '<progress aria-label="다음 스킬 해금" max="100" value="'+next.percent+'"></progress></div></div>'
}

type Category={label:string,options:string[]}
function library(list:HTMLElement,group:Category,status:Category,entries:(i:number,j:number,k:number)=>string[],intro='',family?:Category){
 const controls=document.createElement('div')
 controls.className='library-tools'
 const fields=(family?[group,status,family]:[group,status]).map(({label,options})=>{
  const select=document.createElement('select')
  select.setAttribute('aria-label',label)
  for(const name of options)select.add(new Option(name))
  select.onchange=draw;controls.append(select)
  return select
 })
 const count=document.createElement('b')
 count.setAttribute('role','status')
 controls.append(count)
 list.before(controls)
 function draw(){
  const rows=entries(fields[0].selectedIndex,fields[1].selectedIndex,fields[2]?.selectedIndex||0)
  count.textContent=rows.length+'종'
  list.innerHTML=(!fields[0].selectedIndex&&!fields[1].selectedIndex?intro:'')+(rows.join('')||'<p class="book-empty">해당 조건에 맞는 항목이 없어요.</p>')
  list.scrollTop=0
 }
 draw()
}
const entry=(art:string,name:string,tag:string,details:string,hint:string,tint:string,id:number,skill=false)=>{
 const links=skill?related[id].length:0
 const action=skill?'data-inspect="'+id+'"':'data-try="'+id+'"'
 const caption=skill?'성장 효과'+(links?' · 진화 '+links+'종':''):'착용 미리보기'
 return `<button class="library-row" style="--mark:${tint}" ${action} aria-haspopup="dialog" aria-label="${name} ${tag} ${caption}">${art}<div><div><b>${name}</b><span>${tag}</span>${skill?'<em>'+(links?'진화 '+links+'종':'상세')+' ›</em>':''}</div>${details}<small>${hint}</small></div></button>`
}
const builds=[0,1,2].map(i=>sets[i].name+' 8부위 · '+sets[i].desc)
export function gearLibrary(s:Profile,list:HTMLElement,side:HTMLElement){
 const equipped=new Set(s.bag.filter(x=>s.load.includes(x.uid)).map(x=>x.id))
 library(list,{label:'도감 장비 부위',options:['전체 부위',...slots]},{label:'도감 수집 상태',options:['전체 장비','수집 완료','미수집','장착 중','특수 제작']},(a,b,c)=>
  gear.filter(d=>(!c||c-1===d.set)&&(!a||a-1===d.slot)&&[true,s.seen.includes(d.id),!s.seen.includes(d.id),equipped.has(d.id),crafted(d.id)][b]).map(d=>{
   const locked=crafted(d.id)?!canCraft(s):d.set>=itemPool(s)
   const status=equipped.has(d.id)?'장착 중':s.seen.includes(d.id)?'수집 완료':locked?'잠김':'미수집'
   const hue=equipped.has(d.id)?'#ffdf54':s.seen.includes(d.id)?'#81ffce':'#c1c6ff'
   const recipe=craft.find(q=>q.out===d.id)
   const material=recipe?'<br>재료 · '+recipe.input.map(id=>gear[id].name).join(' + '):''
   return entry(gearArt(d.id),d.name,status,slots[d.slot]+' · '+sets[d.set].name+' · '+(crafted(d.id)?(locked?routeHint(gates.craft,120):'특수 제작'):locked?routeHint(gates.gear[d.set],gates.gearSeconds[d.set]):'로비 · 전투 획득'),
    fmt(d.base)+' · '+fmt(d.pass)+' · 희귀 '+fmt(d.extra)+material,hue,d.id)
  }),'',{label:'도감 장비 세트',options:['전체 세트',...sets.map(d=>d.name)]})
 list.onclick=e=>{
  const tile=(e.target as Element).closest<HTMLButtonElement>('[data-try]')
  if(!tile)return
  const id=Number(tile.dataset.try)
  const best=s.bag.reduce((rank,g)=>g.id===id?Math.max(rank,g.rank):rank,crafted(id)?2:0)
  fitting(s,s.run.pilot,id,best)
 }
 const progress=[['장비',s.seen.length,gear.length],['대원',s.characters.length,heroes.length],['유물',s.vault.filter(r=>r.lv).length,relics.length],['전투 스킬',availableCount(s),skills.length]] as const
 side.innerHTML='<div class="library-progress">'+progress.map(([label,n,total])=>'<label>'+label+' <b>'+n+'/'+total+'</b><progress value="'+n+'" max="'+total+'"></progress></label>').join('')+
  '</div><details class="library-builds"><summary>대원별 추천 조합</summary>'+heroes.map((h,i)=>'<div><b>'+h.name+'</b>　'+builds[i]+'</div>').join('')+'</details>'
}
function pilotSkill(s:Profile,d:typeof skills[number]){
 return discovered(s,d.id)&&canEquipSkill(s.run.pilot,d.id)&&(d.owner<0||d.owner===s.run.pilot)
}
export function skillNote(s:Profile){
 const pilot=heroes[s.run.pilot].name,total=skills.filter(d=>pilotSkill(s,d)).length
 return pilot+' 사용 가능 '+total+'종 · '+(progressToNext(s)?'전투 생존 시간으로 추가 해금':'모든 스킬 해금 완료')
}
export function skillLibrary(s:Profile,list:HTMLElement,side:HTMLElement,describe:(id:number)=>string,save:()=>void){
 side.hidden=true
 library(list,{label:'스킬 희귀도',options:['전체 등급',...grades.slice(0,5)]},{label:'스킬 발견 상태',options:['전체 스킬','전투 해금','해금 예정','사용 가능']},(a,b)=>
  skills.filter(d=>{
   const unlocked=discovered(s,d.id)
   return (!a||d.rarity===a-1)&&[true,unlocked,!unlocked,
    pilotSkill(s,d)][b]
  }).sort((x,y)=>unlockTime(s,x.id)-unlockTime(s,y.id)).map(d=>{
   const i=d.id,learned=discovered(s,i)
   const hint=d.owner>=0?heroes[d.owner].name+' 전용':!canEquipSkill(s.run.pilot,i)?'리프 근접 불가':d.requires>=0?'선행 · '+skills[d.requires].name:d.exclude>=0?'동시 선택 불가 · '+skills[d.exclude].name:''
   const state=!learned?'전투 '+duration(unlockTime(s,i))+' 더 플레이':s.unseen.includes(i)?'전투 첫 등장 예정':'전투 Lv.3까지'
   return entry(ability(i+12),d.name,learned?grades[d.rarity]:'잠김',describe(i),state+(hint?' · '+hint:''),colors[d.rarity],i,true)
  }),nextSkill(s))
 list.onclick=e=>{
  const tile=(e.target as Element).closest<HTMLButtonElement>('[data-inspect]')
  if(tile)inspectSkill(s,Number(tile.dataset.inspect),save)
 }
}
export function evolutionLibrary(s:Profile,list:HTMLElement,side:HTMLElement,save:()=>void){
 list.hidden=true
 const row=(art:string,name:string,formula:string,effect:string,allowed:boolean,action='',tone='',index=-1)=>
  '<div class="recipe-row" '+(tone?'data-combo="'+index+'" style="--link:'+tone+'"':'')+'><div>'+art+'</div><div><b>'+name+'</b>'+(!allowed?'<small>다른 대원용</small>':'')+
   '<div>'+formula+'</div><small>'+effect+'</small></div>'+action+'</div>'
 const start=recipes[0].minute*WAVE_SECONDS
 side.innerHTML='<div class="combo-ledger"><b>진화 기록 '+s.evolutionLog.found.length+' / '+allCombos.length+'</b><div class="pinned-summary" role="status"></div><small>재료 카드에 목표 표시 · 등장 확률은 그대로예요.</small><a href="#combo-list">스킬 조합 보기 ↓</a></div><h3>무기 진화</h3><p>무기 Lv.3과 짝 패시브를 모으세요. '+Math.floor(start/60)+'분 '+start%60+'초부터 등장하는 보스의 상자에서 진화해요.</p>'+
  recipes.map(d=>row(kitIcon(d.weapon)+kitIcon(d.passive+6)+kitIcon(d.weapon,true),d.name,
   weapon(d.weapon).name+' + '+passives[d.passive].name,d.desc,d.weapon>=12||canEquipWeapon(s.run.pilot,d.weapon))).join('')+
  '<h3 id="combo-list">스킬 진화 · '+allCombos.length+'종</h3><p>표시된 레벨까지 키우고 짝 스킬을 한 번 배우면 전투 중 바로 진화해요. 진화한 스킬은 이번 전투에서만 유지돼요.</p>'+
  allCombos.map((c,i)=>{
   const owner=skills[c.a].owner
   const ready=discovered(s,c.a)&&discovered(s,c.b)
   const tag=owner>=0?heroes[owner].name+' 전용 · ':comboRank(i)===2?'전투 전용 · ':''
   return row(ability(c.a+12)+ability(c.b+12)+emblem(i),c.name,skills[c.a].name+' Lv.'+comboRank(i)+' + '+skills[c.b].name,
    tag+(ready?discoveryLabel(s,i)+' · ':'미해금 · ')+c.effect,compatible(s.run.pilot,i),canPin(s,i)?pinButton(s,i):'',skillColor(c.a),i)
  }).join('')
 bindPins(side,s,save)
 side.querySelector<HTMLAnchorElement>('.combo-ledger a')!.onclick=e=>{e.preventDefault();side.querySelector('#combo-list')!.scrollIntoView({block:'start'})}
}
