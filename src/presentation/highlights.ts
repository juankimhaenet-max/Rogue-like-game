import {type Game} from '../game'
import {colors,grades,gear,type Profile} from '../meta'
import {type settleSortie} from '../application/sortie'
import {type finishWeekly} from '../application/weekly'
import {elements} from './kitGlyphs'
import {allCombos,fieldSkills} from '../domain/arsenal'
import {bossInterval,endStage,difficulties,rules,level} from '../domain/campaign'
import {cutLimit} from '../domain/outage'
import {highestClear} from '../domain/identity'
import {gearArt} from '../gearArt'
import {kitIcon,ability} from '../ability'
import {lobbyIcon} from './lobbyArt'
import {exhibit} from './relicExhibit'
import {evolvedMark,skillColor} from './skillMarks'
import {aquaSky,leaf,blossom,honey,rewardMoment,prizePulse} from './celebrations'

type Receipt=NonNullable<ReturnType<typeof settleSortie>>
type Score=NonNullable<ReturnType<typeof finishWeekly>>
export function streetHighlights(s:Profile,oldBest:number,previousXP:number,gold:number,red:number,next:number,finisher?:number){
 const r=s.run
 // No allocations while waiting for a kill. Replaying a cleared zone isn't a first clear.
 if(next!==s.next){
  const rare=s.bag.find(x=>x.uid>=next&&x.rank>=5)
  if(rare){
   rewardMoment({area:'street',key:'mythic',size:2,tone:colors[rare.rank],art:gearArt(rare.id),
    title:grades[rare.rank]+' 장비 획득!',detail:gear[rare.id].name})
   return
  }
 }
 const lvlUp=previousXP!==r.xp&&level({xp:previousXP})<level(r)
 if(lvlUp)prizePulse(document.querySelector('.home .face em'))
 if(r.best>oldBest){
  const chapter=r.cleared%rules.length===0,boss=r.cleared%bossInterval===0
  const nextTier=r.cleared===endStage?difficulties[r.difficulty+1]?.name:''
  const tag=highestClear(r.best).split(' ').at(-1)
  const bossTitle=finisher===undefined?'보스 격파!':'L 유물 · 보스 처형!'
  const title=nextTier?nextTier+' 해금!':r.cleared===endStage?'AGI 정복!':chapter?r.cleared/rules.length+'장 돌파!':boss?bossTitle:tag+' 돌파!'
  const detail='EXP +'+(r.xp-previousXP)+'  ·  +'+(s.gold-gold)+' G'+(red<s.core?'  ·  레드 +'+(s.core-red):'')
  rewardMoment({area:'street',key:chapter?'chapter':boss?'boss':'zone',title,detail,
   size:chapter?2:boss?1:0,art:finisher!==undefined?exhibit(finisher):lobbyIcon(boss?'cup':'map'),tone:boss?honey:aquaSky})
  prizePulse(document.querySelector('.wallet-gold'),190)
  if(boss)prizePulse(document.querySelector('.wallet-red'),260)
 }else if(lvlUp){
  rewardMoment({area:'street',key:'level',title:'계정 Lv.'+level(r),detail:'기본 전투력 상승',tone:leaf,size:0,art:lobbyIcon('bolt')})
 }
}

type FieldState={boss:number,cuts:number,chests:number,loot:number,combos:number,unlocked:number}
const observed=new WeakMap<Game,FieldState>()
function fieldState(g:Game){
 let last=observed.get(g)
 if(!last){last={boss:0,cuts:0,chests:0,loot:0,combos:0,unlocked:-1};observed.set(g,last)}
 return last
}
export function firstCutHighlight(g:Game){
 fieldState(g).cuts=g.relayCount
 rewardMoment({key:'first-cut',area:'results',title:'첫 차단 성공!',detail:'로비 보스 약화',art:lobbyIcon('switch'),tone:aquaSky,size:2})
}
// Read at HUD cadence. The simulation, replays, menus and saves never trigger these effects.
export function fieldHighlights(hud:HTMLElement,g:Game){
 if(g.target)return
 const last=fieldState(g),h=g.highlight
 if(g.mythicDrops.length>last.loot){
  const item=g.mythicDrops.at(-1)!
  rewardMoment({area:'fight',key:'mythic',size:2,title:'신화 드롭!',detail:gear[item.id].name,tone:colors[5],art:gearArt(item.id)})
 }else if(g.circuit.evo.size>last.combos){
  const ids=[...g.circuit.evo].slice(last.combos)
  const id=ids.find(i=>g.discoveries.has(i))??ids[0]
  const first=g.discoveries.has(id)
  rewardMoment({area:'fight',key:'fusion',size:first||ids.length>1?2:1,art:evolvedMark(id),tone:first?honey:blossom,
   title:ids.length>1?ids.length+'종 동시 진화!':first?'첫 진화!':'스킬 진화!',detail:allCombos[id].name})
 }else if(g.evolutions.size>last.chests){
  const id=Array.from(g.evolutions).at(-1)!
  rewardMoment({area:'fight',key:'weapon',size:2,title:g.recipe(id).name,detail:'무기 진화 · '+(g.evolutions.size)+'/3',tone:elements[g.recipe(id).passive],art:kitIcon(id,true)})
 }else if(g.relayCount>last.cuts){
  const done=g.relayCount===cutLimit
  rewardMoment({area:'fight',key:'cut',size:done?2:1,title:done?'전원 완전 차단!':'전원 차단 '+g.relayCount+'/'+cutLimit,
   tone:done?honey:aquaSky,art:lobbyIcon('switch'),detail:!g.weekly?'다음 스킬 선택지 +1':'차단 점수 획득'})
 }else if(g.bossKills>last.boss){
  const lastHit=g.circuit.relics.latest
  const finish=lastHit?.stat==='relicEncore'&&g.t-lastHit.at<.5
  rewardMoment({area:'fight',key:'boss',size:1,title:finish?'L 유물 · 보스 처형!':'보스 격파!',
   art:finish?exhibit(lastHit.id):undefined,detail:'보물상자를 챙기세요'})
 }else if(h&&h.until>g.t&&h.combo===undefined&&h.first!==last.unlocked){
  last.unlocked=h.first
  rewardMoment({area:'fight',key:'skill',size:0,title:'새 스킬 해금',detail:fieldSkills[h.first].name,art:ability(12+h.first),tone:skillColor(h.first)})
 }else if(!h||h.until<=g.t)last.unlocked=-1
 if(g.evolutions.size>last.chests)prizePulse(hud.querySelector('[data-item="'+Array.from(g.evolutions).at(-1)+'"]'))
 last.cuts=g.relayCount;last.boss=g.bossKills;last.chests=g.evolutions.size
 last.loot=g.mythicDrops.length;last.combos=g.circuit.evo.size
}

export function settlementHighlights(g:Game,report:Receipt,record:boolean){
 const {gains:a}=report
 document.querySelectorAll('.debrief .receipt>div,.debrief .tiny-gear').forEach((item,i)=>prizePulse(item,220+i*90))
 const rare=a.gear.find(x=>x.rank>=5)
 const title=g.won?'서버 격파!':rare?grades[rare.rank]+' 획득!':g.relayCount>g.previousCuts?'차단 기록 갱신!':
  a.unlocked.length?'스킬 '+a.unlocked.length+'종 해금!':a.after>a.before?'계정 Lv.'+a.after:record&&g.t>=30?'생존 신기록!':''
 if(!title)return
 const extra=g.won&&g.circuit.profile.wins===1?'첫 승리 달성':rare?gear[rare.id].name:
  g.won?g.kills.toLocaleString('ko-KR')+'마리 처치':g.relayCount>g.previousCuts?'전원 '+g.relayCount+'개 차단':a.unlocked.length?fieldSkills[a.unlocked[0]].name+(a.unlocked.length>1?' 외 '+(a.unlocked.length-1)+'종':''):'EXP +'+a.xp
 rewardMoment({area:'results',key:g.won?'win':'record',size:g.won||rare?2:1,title,detail:extra,
  art:g.won?lobbyIcon('cup'):rare?gearArt(rare.id):g.relayCount>g.previousCuts?lobbyIcon('switch'):a.unlocked.length?ability(a.unlocked[0]+12):lobbyIcon('cup'),
  tone:g.won?honey:rare?colors[rare.rank]:aquaSky})
}

export function weeklyHighlights(result:Score){
 const {badge,trio,improved,card}=result
 if(!(badge||trio||improved&&card.points>0))return
 rewardMoment({area:'results',key:'weekly',size:badge||trio?2:1,title:trio?'트리오 완성!':badge?'주간 배지 획득!':'주간 최고 기록!',
  detail:card.points.toLocaleString('ko-KR')+'점',tone:badge||trio?honey:blossom})
}
