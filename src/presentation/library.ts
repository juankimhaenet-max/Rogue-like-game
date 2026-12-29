import {ability} from '../ability'
import {WAVE_SECONDS} from '../run'
import {gearArt} from '../gearArt'
import {heroes,skills,colors,grades,slots,sets,combos,relics,fmt,gear,type Profile} from '../meta'
import {canEquipSkill,canEquipWeapon} from '../domain/traits'
import recipes from '../data/evolutions.json'
import passives from '../data/passives.json'
import weapons from '../data/weapons.json'

type Category={label:string,options:string[]}
function library(list:HTMLElement,group:Category,status:Category,entries:(i:number,j:number)=>string[]){
 const controls=document.createElement('div')
 controls.className='library-tools'
 const fields=[group,status].map(({label,options})=>{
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
  const rows=entries(fields[0].selectedIndex,fields[1].selectedIndex)
  count.textContent=rows.length+'종'
  list.innerHTML=rows.join('')||'<p class="book-empty">해당 조건에 맞는 항목이 없어요.</p>'
  list.scrollTop=0
 }
 draw()
}
const entry=(art:string,name:string,tag:string,details:string,hint:string,tint:string)=>
 `<div class="library-row" style="--mark:${tint}">${art}<div><div><b>${name}</b><span>${tag}</span></div>${details}<small>${hint}</small></div></div>`
const builds=['동네 빵집 + 양은냄비 · 맞받아치기','새벽 냥이 + 쌍둥이체리 · 훌라대회','여름 물놀이 + 비밀일기 · 꼬리잡기']
export function gearLibrary(s:Profile,list:HTMLElement,side:HTMLElement){
 const equipped=new Set(s.bag.filter(x=>s.load.includes(x.uid)).map(x=>x.id))
 library(list,{label:'도감 장비 부위',options:['전체 부위',...slots]},{label:'도감 수집 상태',options:['전체 장비','수집 완료','미수집','장착 중','특수 제작']},(a,b)=>
  gear.filter(d=>(!a||a-1===d.slot)&&[true,s.seen.includes(d.id),!s.seen.includes(d.id),equipped.has(d.id),d.id>=48][b]).map(d=>{
   const status=equipped.has(d.id)?'장착 중':s.seen.includes(d.id)?'수집 완료':'미수집'
   const hue=equipped.has(d.id)?'#ffdf54':s.seen.includes(d.id)?'#81ffce':'#c1c6ff'
   return entry(gearArt(d.id),d.name,status,slots[d.slot]+' · '+sets[d.set].name+' · '+(d.id>=48?'특수 제작':'전투 획득'),
    fmt(d.base)+' · '+fmt(d.pass)+' · 희귀 '+fmt(d.extra),hue)
  }))
 const progress=[['장비',s.seen.length,gear.length],['대원',s.characters.length,heroes.length],['유물',s.vault.filter(r=>r.lv).length,relics.length],['스킬',s.known.length,skills.length]] as const
 side.innerHTML='<div class="library-progress">'+progress.map(([label,n,total])=>'<label>'+label+' <b>'+n+'/'+total+'</b><progress value="'+n+'" max="'+total+'"></progress></label>').join('')+
  '</div><details class="library-builds"><summary>대원별 추천 조합</summary>'+heroes.map((h,i)=>'<div><b>'+h.name+'</b>　'+builds[i]+'</div>').join('')+'</details>'
}
export function skillLibrary(s:Profile,list:HTMLElement,side:HTMLElement,describe:(id:number)=>string){
 side.hidden=true
 library(list,{label:'스킬 희귀도',options:['전체 등급',...grades.slice(0,5)]},{label:'스킬 발견 상태',options:['전체 스킬','출격에서 발견','아직 미발견','자동 편성 중','사용 가능']},(a,b)=>
  skills.filter(d=>(!a||d.rarity===a-1)&&[true,s.known.includes(d.id),!s.known.includes(d.id),s.run.skills.includes(d.id),canEquipSkill(s.run.pilot,d.id)][b]).map(d=>{
   const i=d.id,learned=s.known.includes(i),lv=Math.min(d.max,Math.floor(s.run.research[i]/50))
   const hint=!canEquipSkill(s.run.pilot,i)?'리프 근접 불가':d.requires>=0?'선행 · '+skills[d.requires].name:d.exclude>=0?'동시 선택 불가 · '+skills[d.exclude].name:''
   return entry(ability(i+12),d.name,(learned?'✓ ':'')+grades[d.rarity],describe(i),'출격 최대 Lv.3 · 자동 '+lv+'/'+d.max+(hint?' · '+hint:''),colors[d.rarity])
  }))
}
export function evolutionLibrary(s:Profile,list:HTMLElement,side:HTMLElement){
 list.hidden=true
 const row=(art:string,name:string,formula:string,effect:string,allowed:boolean)=>
  '<div class="recipe-row"><div>'+art+'</div><div><b>'+name+'</b>'+(!allowed?'<small>리프 근접 불가</small>':'')+
   '<div>'+formula+'</div><small>'+effect+'</small></div></div>'
 const start=recipes[0].minute*WAVE_SECONDS
 side.innerHTML='<h3>무기 진화</h3><p>무기 Lv.3과 짝 패시브를 모으세요. '+Math.floor(start/60)+'분 '+start%60+'초부터 등장하는 보스의 상자에서 진화해요.</p>'+
  recipes.map(d=>row(ability(d.weapon)+ability(d.passive+6)+ability(d.weapon,true),d.name,
   weapons[d.weapon].name+' + '+passives[d.passive].name,d.desc,canEquipWeapon(s.run.pilot,d.weapon))).join('')+
  '<h3>스킬 진화</h3><p>첫 스킬을 출격 Lv.3 또는 자동 전투 Lv.5까지 키우고 두 번째 스킬을 하나 이상 갖추세요.</p>'+
  combos.map(c=>row(ability(c.a+12)+ability(c.b+12),c.name,skills[c.a].name+' MAX + '+skills[c.b].name,c.effect,
   canEquipSkill(s.run.pilot,c.a)&&canEquipSkill(s.run.pilot,c.b))).join('')
}
