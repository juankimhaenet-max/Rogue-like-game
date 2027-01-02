import {kitIcon} from '../ability'
import {compactBook} from './evolutionGrid'
import {heroes} from '../meta'
import {items,branches} from '../domain/arsenal'
import {enemyPortrait} from '../render'
import recipes from '../data/evolutions.json'
import enemies from '../data/enemies.json'
import {guardianBook} from './bossUI'

function weaponNotes(){
 return branches.flatMap((list,id)=>list.length?[compactBook(id,heroes.find(h=>h.weapon===id)?.name??'공용')]:[]).join('')
}
function passiveNotes(){
 return items.slice(6,12).map((item,id)=>{
  const links=recipes.filter(r=>r.passive===id).map(r=>
   '<div>'+kitIcon(r.weapon)+'<div><b>'+r.name+'</b><em>'+items[r.weapon].name+'</em><small>'+r.desc+'</small></div></div>').join('')
  return '<details class="route-book"><summary>'+kitIcon(6+id)+'<span><b>'+item.name+'</b><small>'+item.desc+'</small></span></summary><div class="route-notes">'+links+'</div></details>'
 }).join('')
}
const tactics=['근접 추격','해구에서 부채꼴 사격','근접 절단','중장갑 전위','직선 돌진','접촉 자폭','곡선 추적','후반 포위','엘리트 · 일반 상자']
function enemyNotes(chapter:number,difficulty:number){
 return guardianBook(chapter,difficulty)+enemies.slice(0,tactics.length).map((e,i)=>
  `<div class="field-note foe-note"><img src="${enemyPortrait(i)}" alt="">
   <span class="note-copy"><b>${e.name}<small>HP ${e.hp}　속도 ${e.speed}</small></b>${tactics[i]}</span></div>`).join('')
}
export function battleBook(page:number,chapter:number,difficulty=0){
 const tip=page===0?'Lv.3 무기를 패시브 또는 다른 무기와 조합하세요. 400처치부터 상자에서 코어를 얻어요.':
  page===1?'몬스터가 떨어뜨린 패시브를 모으세요. 아래 무기와 만나면 진화할 수 있어요.':
  '최종 보스는 등장 후 3분 안에 처치하세요. 난이도마다 공격이 하나씩 늘고, 체력 절반부터 폭주해요. 표식과 공격을 눌러 연습하세요.'
 return `<small class="manual-tip">${tip}</small><div class="entries">${page===0?weaponNotes():page===1?passiveNotes():enemyNotes(chapter,difficulty)}</div>`
}
