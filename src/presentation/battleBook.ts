import {kitIcon} from '../ability'
import {grades,colors,heroes} from '../meta'
import {items,weapon} from '../domain/arsenal'
import {enemyPortrait} from '../render'
import recipes from '../data/evolutions.json'
import enemies from '../data/enemies.json'
import {guardianBook} from './bossUI'

// Show the same recipe in both directions. Two passives are shared, so a
// first-match lookup here used to hide two possible evolutions.
function weaponNotes(){
 return recipes.map(recipe=>{
  const id=recipe.weapon,base=weapon(id),passive=6+recipe.passive
  const owner=heroes.find(h=>h.weapon===id)
  const upgraded=kitIcon(id,true).replace('ability kit-art','evolved-mark kit-art')
  return `<div class="field-note" style="--rarity:${colors[base.rarity]}">
   ${kitIcon(id)}<span class="note-copy"><b><em>${grades[base.rarity]}</em>${base.name}
    ${owner?'<small>'+owner.name+' 전용</small>':''}</b>${base.desc}</span>
   <span class="note-path">${kitIcon(passive).replace('ability kit-art','link-mark kit-art')}
    <span>${items[passive].name}</span><i>›</i>${upgraded}<strong>${recipe.name}</strong></span>
   <span class="note-effect">${recipe.desc}</span>
  </div>`
 }).join('')
}
function passiveNotes(){
 return items.slice(6,12).map((item,id)=>{
  const links=recipes.filter(r=>r.passive===id).map(r=>
   `<span class="note-path">${kitIcon(r.weapon).replace('ability ','link-mark ')}
    <span>${items[r.weapon].name}</span><i>›</i><strong>${r.name}</strong></span>`).join('')
  return `<div class="field-note passive-note">${kitIcon(6+id)}
   <span class="note-copy"><b>${item.name}<small>최대 Lv.${item.max}</small></b>${item.desc}</span>${links}
  </div>`
 }).join('')
}
const tactics=['근접 추격','해구에서 부채꼴 사격','근접 절단','중장갑 전위','직선 돌진','접촉 자폭','곡선 추적','후반 포위','엘리트 · 일반 상자']
function enemyNotes(chapter:number,difficulty:number){
 return guardianBook(chapter,difficulty)+enemies.slice(0,tactics.length).map((e,i)=>
  `<div class="field-note foe-note"><img src="${enemyPortrait(i)}" alt="">
   <span class="note-copy"><b>${e.name}<small>HP ${e.hp}　속도 ${e.speed}</small></b>${tactics[i]}</span></div>`).join('')
}
export function battleBook(page:number,chapter:number,difficulty=0){
 const tip=page===0?'무기 Lv.3과 표시된 패시브를 모으세요. 1분 40초부터 등장하는 보스의 상자에서 진화해요.':
  page===1?'몬스터가 떨어뜨린 패시브를 모으세요. 아래 무기와 만나면 진화할 수 있어요.':
  '최종 보스는 4분 안에 처치하세요. 난이도마다 공격이 하나씩 늘고, 체력 절반부터 폭주해요. 표식과 공격을 눌러 연습하세요.'
 return `<small class="manual-tip">${tip}</small><div class="entries">${page===0?weaponNotes():page===1?passiveNotes():enemyNotes(chapter,difficulty)}</div>`
}
