import {effect} from '../domain/skillEffects'
import {itemScale} from '../domain/relics'
import relics from '../data/relics.json'

// Describe the contribution of one item before character and enemy modifiers.
const amounts:Record<string,[string,(n:number)=>number,string]>={
 burst:['추가 타격',n=>100*effect.burst(n),'%'],
 burnBonus:['화상 추격',n=>n,'%'],
 spread:['폭발 피해',n=>24*n,''],
 cold:['빙결 시간',effect.cold,'초'],
 shatter:['냉기 추격',n=>18*n,'%'],
 slow:['이동 둔화',n=>7*n,'%'],
 crit:['치명 확률',n=>n,'%'],
 assassin:['치명 연쇄',n=>100*effect.assassin(n),'%'],
 critBolt:['번개 피해',n=>20*n,''],
 leech:['체력 흡수',n=>100*effect.leech(n),'%'],
 overflow:['보호막 전환',n=>Math.min(90,55*n),'%'],
 barrier:['보호막',n=>12*n,''],
 pet:['비행기 화력',n=>17*n,''],
 elemental:['화염 비행기 화력',n=>17*n,''],
 petBolt:['방전 피해',n=>21*n,''],
 thorns:['반격 피해',n=>200*n,'%'],
 armor:['받는 피해 감소',n=>n,''],
 shield:['보호막',effect.shield,''],
 boss:['보스 피해',n=>n,'%'],
 haste:['가속',n=>n,'%'],
 gold:['골드 획득',n=>n,'%'],
 harvest:['회복량',n=>n,''],
 extra:['추가 타격',n=>100*effect.extra(n),'%'],
 fury:['공격력',n=>15*n,'%'],
 revive:['부활 기회',n=>Math.floor(n),'회'],
 element:['속성 피해',n=>n,'%'],
 status:['상태 이상 추격',n=>n,'%']
}
export function relicText(id:number,lv:number,rank:number,next:number,nextRank=rank){
 const [key,value]=Object.entries(relics[id].equip)[0]
 const [name,fn,unit]=amounts[key]
 const stat=(l:number,r:number)=>Number(fn(value!*itemScale(l,r)).toFixed(2))+unit
 const now=stat(lv,rank),then=stat(next,nextRank)
 return name+' '+now+(now!==then?' → '+then:'')
}
