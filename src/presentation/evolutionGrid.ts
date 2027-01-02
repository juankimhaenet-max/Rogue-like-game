import {kitIcon} from '../ability'
import {gradeChip} from './skillBadges'
import {weapon,items,branches,activeBranches,recipeFor,routeIngredient,routeKey,type Route} from '../domain/arsenal'
import {chestKills} from '../domain/hunt'
import type {Game} from '../game'
import {elements} from './kitGlyphs'

const routes=(id:number)=>branches[id].slice().sort((a,b)=>a.passive-b.passive)
const style=(p:number)=>' style="--element:'+elements[p]+'"'
const tone=['화상','빙결','가속','견인','확장','회복']
const lensHint=['적중 시 1.4초 화상','일반 적 0.55초 빙결','투사체와 연타 시간 30% 단축','적과 보석 견인','범위·공격 폭 증가','명중할 때 체력 회복']
const preview=(d:Route,lens:number)=>'<div class="route-preview"'+style(lens<0?d.passive:lens)+'>'+
 '<div class="route-seal">'+kitIcon(d.weapon,true)+kitIcon(routeIngredient(d))+'</div>'+
 '<div><strong>'+d.name+'</strong><small>'+d.desc+'</small></div></div>'

export function routePanel(g:Game,id:number,key:number,lens=-1){
 const group=[g.hero,...g.activeSkills],d=recipeFor(id,key)!
 const rank=g.levels[id],owns=g.levels[routeIngredient(d)],evolved=g.evolutions.has(id)
 const equipped=evolved||g.links.selected.has(id),paired=d.partner!==undefined
 const chosen=equipped&&key===routeKey(g.recipe(id))&&lens===(g.links.lenses.get(id)??-1)
 const action=!owns?items[routeIngredient(d)].name+' 미보유':chosen?evolved?'적용 중':'지정 완료':
  evolved?'진화 전환':rank>=3&&g.links.cores?'바로 진화':'진화 지정'
 const tip=!owns?'적이 떨어뜨리는 패시브를 주워 보세요.':evolved?(paired?'두 무기 모두 유지 · 속성을 다시 누르면 해제':'조합을 바꿔도 추가 코어는 들지 않아요.'):
  (rank<3?'주력 무기 Lv.3 필요':'주력 무기 준비 완료')+' · '+(g.links.cores?'코어 보유 중':chestKills+'처치부터 중간 보스 상자에서 코어 획득')
 const tabs=group.map(i=>'<button type="button" data-route-weapon="'+i+'" aria-pressed="'+(i===id)+'">'+
  kitIcon(i,g.evolutions.has(i))+'<span>'+items[i].name+'</span><b>'+(g.evolutions.has(i)?'진화 완료':'Lv.'+g.levels[i])+'</b></button>').join('')+
  '<div class="route-empty"><b>＋</b>액티브 슬롯</div>'.repeat(3-group.length)
 const others=group.filter(i=>i!==id)
 const selected=g.links.selected.get(id)
 const mode=(isActive:boolean)=>'<button type="button" data-route-mode="'+(isActive?'active':'passive')+'" aria-pressed="'+(paired===isActive)+'"'+
  (isActive&&!others.length?' disabled':'')+'>'+(isActive?(others.length?'액티브 융합 '+others.length:'액티브 획득 시 개방'):'패시브 조합 6')+'</button>'
 const paths=paired?others.map(i=>recipeFor(id,6+i)!):routes(id)
 const cards=paths.map(r=>{
  const j=routeKey(r),ingredient=routeIngredient(r),n=g.levels[ingredient]
  const attr=paired?'data-route-partner="'+ingredient+'"':'data-route-passive="'+j+'"'
  return '<button type="button" '+attr+' aria-pressed="'+(j===key)+'" data-locked="'+!n+'"'+style(r.passive)+'>'+
   kitIcon(ingredient)+'<span><small>'+items[ingredient].name+'</small><strong>'+r.name+'</strong></span><em>'+
   (!n?'미보유':selected===j?evolved?'적용 중':'지정':(paired?'융합':'속성')+' Lv.'+n)+'</em></button>'
 }).join('')
 const chips=paired?'<div class="route-socket"><div class="route-intro"><b>추가 속성 <small>선택</small></b><span>'+
  (lens<0?'보유한 속성 1개를 더할 수 있어요':lensHint[lens])+'</span></div><div class="route-tones">'+
  tone.map((name,i)=>'<button type="button" data-route-lens="'+i+'" aria-label="'+items[i+6].name+' · '+lensHint[i]+'" aria-pressed="'+(lens===i)+'"'+
  (!g.levels[i+6]?' disabled':'')+style(i)+'>'+kitIcon(i+6)+'<span>'+name+'</span></button>').join('')+'</div></div>':''
 return '<div class="route-modal" role="dialog" aria-label="진화 조합" aria-modal="true"'+style(lens<0?d.passive:lens)+'>'+
  '<div class="route-head"><h2>진화 조합</h2><b>코어 × '+g.links.cores+'</b><button type="button" data-route-close aria-label="전투로 돌아가기">×</button></div>'+
  '<div class="route-tabs" role="group" aria-label="진화할 주력 무기">'+tabs+'</div>'+preview(d,lens)+
  '<div class="route-modes">'+mode(false)+mode(true)+'</div>'+
  '<div class="route-paths">'+cards+'</div>'+chips+'<p role="status">'+tip+'</p>'+
  '<div class="route-actions"><button type="button" data-route-close>계속하기</button>'+
  '<button type="button" data-route-link '+(!owns||chosen?'disabled':'')+'>'+action+'</button></div></div>'
}

export function routeNotes(id:number){
 const list=(group:Route[],title:string)=>'<div class="route-notes"><h4>'+title+'</h4>'+group.map(d=>'<div'+style(d.passive)+'>'+kitIcon(routeIngredient(d))+
  '<div><b>'+d.name+'</b><em>'+items[routeIngredient(d)].name+'</em><small>'+d.desc+'</small></div></div>').join('')+'</div>'
 return list(routes(id),'패시브 조합')+list(activeBranches[id],'액티브 융합 · 주력 '+items[id].name)
}
export function compactBook(id:number,owner:string){
 const count=branches[id].length+activeBranches[id].length
 return '<details class="route-book"><summary>'+kitIcon(id)+'<span><b>'+items[id].name+' '+gradeChip(weapon(id).rarity)+'</b><small>'+owner+' · 진화 '+count+'종</small></span>'+kitIcon(id,true)+'</summary>'+
  '<p>'+items[id].desc+'</p>'+routeNotes(id)+'</details>'
}
