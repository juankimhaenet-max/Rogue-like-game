import {reviewSkills} from '../application/summon'
import {skillRanks} from '../domain/ranks'
import {gradeChip,newBadge,clearNewBadge} from './skillBadges'
import {inspectSkill,related} from './skillInspect'
import {skillColor} from './skillMarks'
import {emblem,pinButton,bindPins,discoveryLabel} from './evolution'
import {canPin,compatible,found} from '../domain/evolutionGoals'
import {ability} from '../ability'
import {compactBook} from './evolutionGrid'
import {gearArt} from '../gearArt'
import {showGearFacts} from './gearCompare'
import {gates,itemPool,routeHint} from '../domain/progression'
import {heroes,colors,slots,sets,relics,fmt,gear,type Profile} from '../meta'
import {canEquipSkill} from '../domain/traits'
import recipes from '../data/evolutions.json'
import {branches,activeRoutes,allCombos,fieldSkills as skills,comboRank} from '../domain/arsenal'
import {commonFor,commonIndex} from '../domain/sharedSkills'
import {duration,discovered,unlockTime,availableCount,progressToNext} from '../domain/discovery'

export function nextSkill(s:Profile,time=0){
 const next=progressToNext(s,time)
 if(!next)return ''
 const d=skills[next.id],owner=d.owner>=0?' · '+heroes[d.owner].name+' 전용':''
 return '<div class="next-skill">'+ability(next.id+12)+'<div><b>다음 해금 · '+d.name+owner+' '+gradeChip(d.rarity)+'</b>'+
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
const entry=(art:string,name:string,tag:string,details:string,hint:string,tint:string,id:number,skill=false,fresh=false)=>{
 const links=skill?related[id].length:0
 const action=skill?'data-inspect="'+id+'"':'data-gear-info="'+id+'"'
 const label=skill&&commonFor(id)?'관련 조합 ':'진화 '
 const caption=skill?'성장 효과'+(links?' · '+label+links+'종':''):'장비 상세 보기'
 return `<button class="library-row" style="--mark:${tint}" ${action} aria-haspopup="dialog" aria-label="${name} ${tag} ${caption}${fresh?', NEW':''}">${art}<div><div><b>${name}</b>${skill?gradeChip(skills[id].rarity):'<span>'+tag+'</span>'}${skill?'<em>'+(links?label+links+'종':'상세')+' ›</em>':''}</div>${details}<small>${fresh?newBadge+' ':''}${hint}</small></div></button>`
}
const builds=[0,1,2].map(i=>sets[i].name+' 8부위 · '+sets[i].desc)
export function gearLibrary(s:Profile,list:HTMLElement,side:HTMLElement){
 const equipped=new Set(s.bag.filter(x=>s.load.includes(x.uid)).map(x=>x.id))
 library(list,{label:'도감 장비 부위',options:['전체 부위',...slots]},{label:'도감 수집 상태',options:['전체 장비','수집 완료','미수집','장착 중']},(a,b,c)=>
  gear.filter(d=>(!c||c-1===d.set)&&(!a||a-1===d.slot)&&[true,s.seen.includes(d.id),!s.seen.includes(d.id),equipped.has(d.id)][b]).map(d=>{
   const locked=d.set>=itemPool(s)
   const status=equipped.has(d.id)?'장착 중':s.seen.includes(d.id)?'수집 완료':locked?'잠김':'미수집'
   const hue=equipped.has(d.id)?'#ffdf54':s.seen.includes(d.id)?'#81ffce':'#c1c6ff'
   return entry(gearArt(d.id),d.name,status,slots[d.slot]+' · '+sets[d.set].name+' · '+(locked?routeHint(gates.gear[d.set],gates.gearSeconds[d.set]):'로비 · 전투 획득'),
    fmt(d.base)+' · '+fmt(d.pass)+' · 희귀 '+fmt(d.extra),hue,d.id)
  }),'',{label:'도감 장비 세트',options:['전체 세트',...sets.map(d=>d.name)]})
 list.onclick=e=>{
  const tile=(e.target as Element).closest<HTMLButtonElement>('[data-gear-info]')
  if(!tile)return
  const id=Number(tile.dataset.gearInfo)
  const best=s.bag.reduce((rank,g)=>g.id===id?Math.max(rank,g.rank):rank,0)
  showGearFacts(s,id,best)
 }
 const progress=[['장비',s.seen.length,gear.length],['대원',s.characters.length,heroes.length],['유물',s.vault.filter(r=>r.copies).length,relics.length],['전투 스킬',availableCount(s),skills.length]] as const
 side.innerHTML='<div class="library-progress">'+progress.map(([label,n,total])=>'<label>'+label+' <b>'+n+'/'+total+'</b><progress value="'+n+'" max="'+total+'"></progress></label>').join('')+
  '</div><details class="library-builds"><summary>대원별 추천 조합</summary>'+heroes.map((h,i)=>'<div><b>'+h.name+'</b>　'+builds[i]+'</div>').join('')+'</details>'
}
function pilotSkill(s:Profile,d:typeof skills[number]){
 return discovered(s,d.id)&&canEquipSkill(s.run.pilot,d.id)&&(d.owner<0||d.owner===s.run.pilot)
}
export function skillNote(s:Profile){
 const pilot=heroes[s.run.pilot].name,total=skills.filter(d=>pilotSkill(s,d)).length
 return pilot+' 사용 가능 '+total+'종 · '+(progressToNext(s)?'전투 생존 시간으로 추가 해금':s.draws.shared.some(n=>!n)?'남은 스킬은 공용 뽑기로 해금':'모든 스킬 해금 완료')
}
export function skillLibrary(s:Profile,list:HTMLElement,side:HTMLElement,describe:(id:number)=>string,save:()=>boolean|undefined){
 side.hidden=true
 const fresh=(id:number)=>s.draws.unread.shared.includes(commonIndex(id))
 library(list,{label:'스킬 등급',options:['전체 등급',...skillRanks]},{label:'스킬 발견 상태',options:['전체 스킬','전투 해금','해금 예정','사용 가능','뽑기 전용']},(a,b)=>
  skills.filter(d=>{
   const unlocked=discovered(s,d.id)
   const drawn=!!commonFor(d.id)
   return (!a||d.rarity===a-1)&&[true,unlocked,!unlocked&&!drawn,pilotSkill(s,d),drawn][b]
  }).sort((x,y)=>Number(fresh(y.id))-Number(fresh(x.id))||unlockTime(s,x.id)-unlockTime(s,y.id)).map(d=>{
   const i=d.id,learned=discovered(s,i)
   const hint=commonFor(i)?'전 대원 공용':d.owner>=0?heroes[d.owner].name+' 전용':!canEquipSkill(s.run.pilot,i)?'리프 근접 불가':d.requires>=0?'선행 · '+skills[d.requires].name:d.exclude>=0?'동시 선택 불가 · '+skills[d.exclude].name:''
   const state=!learned?commonFor(i)?'공용 스킬 뽑기로 획득':'전투 '+duration(unlockTime(s,i))+' 더 플레이':s.unseen.includes(i)?'전투 첫 등장 예정':'전투 Lv.3까지'
   return entry(ability(i+12),d.name,skillRanks[d.rarity],describe(i),state+(hint?' · '+hint:''),colors[d.rarity],i,true,fresh(i))
  }),nextSkill(s))
 list.onclick=e=>{
  const tile=(e.target as Element).closest<HTMLButtonElement>('[data-inspect]')
  if(!tile)return
  const id=Number(tile.dataset.inspect)
  if(reviewSkills(s,'shared',commonIndex(id),save)){
   clearNewBadge(tile)
  }
  inspectSkill(s,id,save)
 }
}
export function evolutionLibrary(s:Profile,list:HTMLElement,side:HTMLElement,save:()=>void){
 list.hidden=true
 const row=(art:string,name:string,formula:string,effect:string,allowed:boolean,action='',tone='',index=-1)=>
  '<div class="recipe-row" '+(tone?'data-combo="'+index+'" style="--link:'+tone+'"':'')+'><div>'+art+'</div><div><b>'+name+'</b>'+(!allowed?'<small>다른 대원용</small>':'')+
   '<div>'+formula+'</div><small>'+effect+'</small></div>'+action+'</div>'
 side.innerHTML='<div class="combo-ledger"><b>진화 기록 '+s.evolutionLog.found.length+' / '+allCombos.length+'</b><div class="pinned-summary" role="status"></div><small>재료 카드에 목표 표시 · 등장 확률은 그대로예요.</small><a href="#combo-list">스킬 조합 보기 ↓</a></div><h3>무기 진화 · '+(recipes.length+activeRoutes.length)+'종</h3><p>400마리부터 중간 보스 상자에서 코어를 얻어 Lv.3 무기를 진화시켜요. 다른 무기와 융합하면 패시브도 하나 더할 수 있어요. 주력 무기를 바꾸면 결과도 달라져요.</p>'+
  branches.flatMap((list,id)=>list.length?[compactBook(id,id<3?['키온','틴트','리프'][id]+' 전용':'공용')]:[]).join('')+
  '<h3 id="combo-list">스킬 진화 · '+allCombos.length+'종</h3><p>표시된 레벨까지 키우고 짝 스킬을 한 번 배우면 전투 중 바로 진화해요. 진화한 스킬은 이번 전투에서만 유지돼요.</p>'+
  allCombos.map((c,i)=>{
   const owner=skills[c.a].owner
   const ready=discovered(s,c.a)&&discovered(s,c.b)
   const tag=commonFor(c.a)?'공용 뽑기 · ':owner>=0?heroes[owner].name+' 전용 · ':comboRank(i)===2?'전투 전용 · ':''
   return row(ability(c.a+12)+ability(c.b+12)+emblem(i),c.name,skills[c.a].name+' Lv.'+comboRank(i)+' + '+skills[c.b].name,
    tag+(ready?discoveryLabel(s,i)+' · ':'미해금 · ')+c.effect,compatible(s.run.pilot,i),canPin(s,i)?pinButton(s,i):'',skillColor(c.a),i)
  }).join('')
 // The list can be much longer than a phone screen. Keep the controls at
 // the start of the skill section so recipe buttons retain their focus.
 const choices=(label:string,options:string[])=>'<select aria-label="'+label+'">'+options.map(t=>'<option>'+t+'</option>').join('')+'</select>'
 const controls=document.createElement('div')
 controls.className='library-tools fusion-controls'
 controls.innerHTML=choices('진화 종류',['모든 조합','기본 스킬','공용 스킬','공용끼리'])+
  choices('진화 조건',['전체 상태','재료 보유','미발견','발견 완료'])+'<b role="status"></b>'
 const rows=side.querySelectorAll<HTMLElement>('.recipe-row[data-combo]')
 rows[0].before(controls)
 const empty=document.createElement('p')
 empty.className='book-empty';empty.textContent='조건에 맞는 진화가 없어요. 다른 조건을 골라 보세요.'
 controls.after(empty)
 const [kind,condition]=controls.querySelectorAll('select')
 function filter(){
  let count=0
  rows.forEach(row=>{
   const i=Number(row.dataset.combo),c=allCombos[i],shared=!!commonFor(c.a)
   const type=[true,!shared,shared,shared&&!!commonFor(c.b)][kind.selectedIndex]
   const match=[true,canPin(s,i),!found(s,i),found(s,i)][condition.selectedIndex]
   row.hidden=!(type&&match)
   if(!row.hidden)count++
  })
  controls.querySelector('b')!.textContent=count+'종'
  empty.hidden=count>0
 }
 for(const select of [kind,condition])select.onchange=()=>{
  filter()
  side.querySelector('#combo-list')!.scrollIntoView({block:'start'})
 }
 filter()
 bindPins(side,s,save)
 side.querySelector<HTMLAnchorElement>('.combo-ledger a')!.onclick=e=>{e.preventDefault();side.querySelector('#combo-list')!.scrollIntoView({block:'start'})}
}
