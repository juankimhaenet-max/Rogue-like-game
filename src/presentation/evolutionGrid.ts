import {kitIcon} from '../ability'
import {items,branches,recipeFor,type Route} from '../domain/arsenal'
import {chestKills} from '../domain/hunt'
import type {Game} from '../game'
import {elements} from './kitGlyphs'

const routes=(id:number)=>branches[id].slice().sort((a,b)=>a.passive-b.passive)
const style=(p:number)=>' style="--element:'+elements[p]+'"'
const tone=['화상','빙결','관통','견인','광역','회복']
const preview=(d:Route)=>'<div class="route-preview"'+style(d.passive)+'>'+
 '<div class="route-seal">'+kitIcon(d.weapon,true)+kitIcon(d.passive+6)+'</div>'+
 '<div><strong>'+d.name+'</strong><small>'+d.desc+'</small></div></div>'

export function routePanel(g:Game,id:number,p:number){
 const group=[g.hero,...g.activeSkills],d=recipeFor(id,p)!
 const rank=g.levels[id],owns=g.levels[p+6],evolved=g.evolutions.has(id)
 const equipped=evolved||g.links.selected.has(id)
 const current=g.recipe(id).passive,chosen=equipped&&p===current
 const action=!owns?items[6+p].name+' 미보유':chosen?evolved?'적용 중':'지정 완료':evolved?'진화 전환':rank>=3&&g.links.cores?'바로 진화':'진화 지정'
 const tip=(!owns?'적이 떨어뜨리는 패시브를 주워 보세요.':evolved?'다른 진화로 바꿔도 코어를 더 쓰지 않아요.':
  (rank<3?'무기 Lv.3':'무기 준비 완료')+' · '+(g.links.cores?'코어 보유 중':chestKills+'처치부터 중간 보스 상자에서 코어 획득'))
 const tabs=group.map(i=>'<button type="button" data-route-weapon="'+i+'" aria-pressed="'+(i===id)+'">'+
  kitIcon(i,g.evolutions.has(i))+'<span>'+items[i].name+'</span><b>'+(g.evolutions.has(i)?'진화 완료':'Lv.'+g.levels[i])+'</b></button>').join('')+
  '<div class="route-empty"><b>＋</b>액티브 슬롯</div>'.repeat(3-group.length)
 const cards=routes(id).map(r=>{
  const j=r.passive,n=g.levels[j+6],linked=j===current&&equipped
  return '<button type="button" data-route-passive="'+j+'" aria-pressed="'+(j===p)+'" data-locked="'+!n+'"'+style(j)+'>'+
   kitIcon(j+6)+'<span><small>'+items[j+6].name+'</small><strong>'+r.name+'</strong></span><em>'+
   (!n?'미보유':linked?evolved?'적용 중':'지정':tone[j]+' Lv.'+n)+'</em></button>'
 }).join('')
 return '<div class="route-modal" role="dialog" aria-label="진화 조합" aria-modal="true"'+style(p)+'>'+
  '<div class="route-head"><h2>진화 조합</h2><b>코어 × '+g.links.cores+'</b><button type="button" data-route-close aria-label="전투로 돌아가기">×</button></div>'+
  '<div class="route-tabs">'+tabs+'</div>'+preview(d)+
  '<div class="route-intro"><b>패시브 선택</b>다른 무기에도 함께 쓸 수 있어요</div>'+
  '<div class="route-paths">'+cards+'</div><p role="status">'+tip+'</p>'+
  '<div class="route-actions"><button type="button" data-route-close>계속하기</button>'+
  '<button type="button" data-route-link '+(!owns||chosen?'disabled':'')+'>'+action+'</button></div></div>'
}

// Native disclosure keeps the 48 recipes within eight short rows on mobile.
// The guide and the battle show the same names, passives and hit descriptions.
export function routeNotes(id:number){
 return '<div class="route-notes">'+routes(id).map(d=>'<div'+style(d.passive)+'>'+kitIcon(d.passive+6)+
  '<div><b>'+d.name+'</b><em>'+items[d.passive+6].name+'</em><small>'+d.desc+'</small></div></div>').join('')+'</div>'
}
export function compactBook(id:number,owner:string){
 return '<details class="route-book"><summary>'+kitIcon(id)+'<span><b>'+items[id].name+'</b><small>'+owner+' · 진화 6종</small></span>'+kitIcon(id,true)+'</summary>'+
  '<p>'+items[id].desc+'</p>'+routeNotes(id)+'</details>'
}
