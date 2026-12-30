import {recruit} from './domain/crewAccess'
import {defaultIdentity,normalizeIdentity} from './domain/identity'
import {emptyWeekly,restoreWeekly} from './domain/weekly'
import {emptyLog,restoreLog} from './domain/evolutionGoals'
import {emptyBeta,restoreBeta} from './application/betaShop'
import {freshGoals,recordBattle} from './domain/goals'
import {discovered,awaitingDraft,restoreUnseen} from './domain/discovery'
import {trainingMax} from './domain/training'
import {canEquipSkill} from './domain/traits'
import {relicStats,relicQuote,sockets,type RelicMode} from './domain/relics'
import {newJourney,restoreJourney,gearFromRoll,canInvest,canCraft,relicOpen} from './domain/progression'
import {emptyArmory,restoreArmory,partsFor,crewPrice} from './domain/pilotGrowth'
import {fieldSkills,skillFamily,skillOffset,allCombos,comboRank} from './domain/arsenal'
export {fieldSkills,skillFamily,skillOffset,weaponIds} from './domain/arsenal'
import {unpack} from './infrastructure/profileCodec'
import {normalizeOutage} from './domain/outage'
import {fresh,basePower,tier,rules,allStages,difficulties,position,level} from './domain/campaign'
import slots from './data/slots.json'
import {crafted,setsOn,activeSet} from './domain/gearCatalog'
import sets from './data/sets.json'
import gear from './data/gear.json'
import skills from './data/skills.json'
import combos from './data/combos.json'
import craft from './data/craft.json'
import relics from './data/relics.json'
import heroes from './data/heroes.json'
import talents from './data/talents.json'
import balance from './data/balance.json'
import rewards from './data/rewards.json'
import dropTable from './data/dropTable.json'
export {slots,sets,gear,skills,combos,craft,relics,heroes,talents,balance,rewards,dropTable}
export type Stats=Record<string,number>
export type Gear={uid:number,id:number,rank:number,lv:number,lock:boolean,fresh:boolean}
export const grades=['일반','고급','희귀','영웅','전설','신화','초월','불멸','영원']
export const colors=['#cbd4dd','#77ffa8','#72baff','#d7a0ff','#ffaf59','#ff7379','#5fffee','#ff67d4','#ffe567']
export const mythicRank=grades.indexOf('신화')
export const maxRank=grades.length-1
export function initial(){return {lesson:'new' as 'new'|'later'|'done',identity:defaultIdentity(),weekly:emptyWeekly(),evolutionLog:emptyLog(),cutGuide:false,journey:newJourney(),fieldRelics:[] as number[],armory:emptyArmory(),beta:emptyBeta(),goals:freshGoals(),run:fresh(),version:4,gold:0,up:[0,0,0,0,0,0],characters:[heroes[0].name],reserve:[] as string[],stages:['제7 발전지구'],best:0,wins:0,
 next:1,bag:[] as Gear[],load:slots.map(()=>0),presets:[[],[],[]] as number[][],alloy:0,core:0,seen:[] as number[],known:[] as number[],unseen:[] as number[],autoFuse:false,
 crew:heroes.map(()=>({lv:1,star:1,awake:0})),focusRelic:0,vault:relics.map(()=>({lv:0,rank:0})),active:[] as number[],tree:talents.map(()=>0),free:'',seconds:0,ach:[] as number[],runs:0}}
export type Profile=ReturnType<typeof initial>
export function migrate(raw:string|null){
 const old=JSON.parse(raw||'{}')
 if(!old||typeof old!=='object'||Array.isArray(old))throw Error('잘못된 저장 형식')
 if(old.version>4)throw Error('신규 버전 저장')
 if(old.packed){old.bag=unpack(old.bag);delete old.packed}
 // Keep the alloy and core storage keys for existing local and cloud saves.
 const take=(record:Record<string,number>,key:string)=>{
  const amount=record[key]??0
  if(!Number.isSafeInteger(amount)||amount<0)throw Error('재화 데이터 손상')
  delete record[key]
  return amount
 }
 let diamonds=take(old,'alloy')+take(old,'wild')
 for(const entry of [...(old.crew??[]),...(old.vault??[])])diamonds+=take(entry,'frag')
 if(!Number.isSafeInteger(diamonds))throw Error('다이아 수량 초과')
 old.alloy=diamonds
 old.core=take(old,'core')
 const defaults=initial()
 const s:Profile={...defaults,...old,version:4}
 if(!Number.isInteger(s.focusRelic)||!relics[s.focusRelic])s.focusRelic=0
 // Builds before callsigns stored unlocks by display name. Crew and pilot IDs are stable.
 const former=[['라온','민수'],['세라','지우'],['노크','소미']]
 if(!Array.isArray(s.characters)||!Array.isArray(s.crew))throw Error('대원 데이터 손상')
 const owned=s.characters.map(name=>heroes[former.findIndex(names=>names.includes(name))]?.name??name)
 s.reserve=[...new Set([...s.reserve,...owned.filter(name=>!heroes.some(h=>h.name===name))])]
 s.characters=heroes.filter(h=>!h.id||owned.includes(h.name)).map(h=>h.name)
 defaults.crew.forEach((d,i)=>s.crew[i]={...d,...s.crew[i]})
 if(!Array.isArray(s.vault)||!Array.isArray(s.up)||!Array.isArray(s.active)||!Array.isArray(s.load))throw Error('보유 기록 손상')
 s.vault=defaults.vault.map((v,i)=>({...v,...s.vault[i]}))
 s.load=defaults.load.map((_,i)=>s.load[i]??0)
 s.active=[...new Set(s.active)].filter(i=>Number.isInteger(i)&&s.vault[i]?.lv).slice(0,3)
 if(!Number.isFinite(s.gold)||s.gold<0)throw Error('골드 기록 손상')
 s.goals={...freshGoals(),...old.goals}
 if(![s.ach,s.goals.daily,s.goals.claimed].every(a=>Array.isArray(a)&&a.every(Number.isSafeInteger)))throw Error('업적 기록 손상')
 if(![s.goals.auto,s.goals.time,s.goals.kills,s.goals.total,s.goals.record].every(n=>Number.isFinite(n)&&n>=0))throw Error('업적 진행도 손상')
 s.seconds=Number.isFinite(s.seconds)?Math.max(0,s.seconds):0
 // Existing profiles can replay training from the guide without an unsolicited prompt.
 s.lesson=!raw?'new':old.lesson==='done'?'done':old.lesson==='new'?'new':'later'
 s.cutGuide=old.cutGuide===true
 s.journey=restoreJourney(old.journey)
 s.fieldRelics=[...new Set(s.fieldRelics??[])].filter(i=>Number.isInteger(i)&&s.vault[i]?.lv).slice(0,3)
 s.known=Array.isArray(s.known)?[...new Set(s.known.filter(i=>Number.isInteger(i)&&fieldSkills[i]))]:[]
 s.unseen=restoreUnseen(s)
 s.evolutionLog=restoreLog(s,old.evolutionLog)
 s.beta=restoreBeta(old.beta)
 s.armory=restoreArmory(old.armory,old.run?.research)
 const {weapon,primary,trainingTarget,research,skills:oldSkills,...run}=old.run??{}
 s.run={...fresh(),...run}
 s.up=defaults.up.map((_,i)=>Number.isSafeInteger(s.up[i])?Math.max(0,Math.min(trainingMax,s.up[i])):0)
 if(!Array.isArray(s.bag)||!Array.isArray(s.characters)||!Array.isArray(s.stages))throw Error('잘못된 저장 자료')
 const ids=new Set<number>()
 for(const g of s.bag){
  if(!Number.isSafeInteger(g.uid)||g.uid<=0||ids.has(g.uid)||!Number.isInteger(g.id)||!gear[g.id]||!Number.isInteger(g.rank)||!balance.gearCaps[g.rank]||!Number.isInteger(g.lv)||g.lv<0)throw Error('장비 기록 손상')
  ids.add(g.uid)
 }
 if(!Number.isInteger(s.run.cleared)||s.run.cleared<0||s.run.cleared>rules.chapters.length*rules.length||!Number.isFinite(s.run.xp)||s.run.xp<0)throw Error('스테이지 기록 손상')
 s.weekly=restoreWeekly(old.weekly,s.bag.some(g=>g.rank===maxRank))
 s.seen=[...new Set([...s.seen,...s.bag.map(g=>g.id)])]
 const r=s.run
 if(!Number.isFinite(r.peak)||r.peak<0)r.peak=0
 if(!Number.isInteger(r.difficulty)||!difficulties[r.difficulty]||!Number.isInteger(r.best)||r.best<0||r.best>allStages||
   (r.sinceRebirth!==null&&(!Number.isSafeInteger(r.sinceRebirth)||r.sinceRebirth<0)))throw Error('난이도 기록 손상')
 if(!r.difficulty)r.best=Math.max(r.best,r.cleared)
 if(position(r)>r.best)throw Error('미해금 난이도')
 recruit(s)
 if(!heroes[s.run.pilot]||!s.characters.includes(heroes[s.run.pilot].name))s.run.pilot=0
 s.identity=normalizeIdentity(s,heroes.map(h=>h.name),old.identity)
 normalizeOutage(r)
 s.next=s.bag.reduce((next,g)=>Math.max(next,g.uid+1),s.next)
 return s
}
export function add(dst:Stats,src:object,f=1){
 for(const [k,n] of Object.entries(src))dst[k]=(dst[k]||0)+Number(n)*f
 return dst
}
export const statNames:Record<string,string>=Object.fromEntries(skills.map(s=>[s.stat,s.name]))
Object.assign(statNames,{attack:'공격%',haste:'가속%',crit:'치명%',power:'치명 피해%',hp:'체력',speed:'이동%',armor:'피해 감소',evade:'회피%',heal:'회복%',range:'범위%',petRate:'비행기 가속%',magnet:'수집%',luck:'행운',element:'속성%',gold:'골드%',loot:'장비 확률%',shards:'추가 다이아 확률%',start:'시작 스킬',rare:'희귀 가중%',reroll:'재추첨',choice:'선택지',ember:'화상 연장',spread:'화염 전파',slow:'둔화',shatter:'냉기 파쇄',overflow:'초과 회복 차폐',barrier:'피격 차폐',petBolt:'비행기 방전',critBolt:'치명 방전',burnBonus:'화상 추격%',status:'이상 추격%',ascend:'초월 파동',boss:'보스 피해%'})
export const fmt=(v:object)=>Object.entries(v).filter(([,n])=>n).map(([k,n])=>(statNames[k]||k)+' '+(n>0?'+':'')+Number(n.toFixed(2))).join(' · ')
export function itemStats(x:Gear){
 const d=gear[x.id],v:Stats={}
 add(v,d.base,1+.09*x.lv+.22*x.rank);add(v,d.pass)
 if(x.rank>=2||x.lv>=5)add(v,d.extra,1+Math.floor(x.lv/10))
 if(x.rank>=4)add(v,d.pass,.5)
 if(x.rank>mythicRank)add(v,{ascend:x.rank-mythicRank})
 return v
}
export {setsOn}
// Gear is shared. Each mode reads its own relic deck.
export const pieceDamage=(g:Gear)=>Math.min(5,g.lv)*.75+Math.max(0,g.lv-5)*.25+g.rank*1.5
export function fieldPower(s:Profile){
 let value=0
 for(const g of s.bag)if(s.load.includes(g.uid))value+=pieceDamage(g)
 return value
}
export function calc(s:Profile,h:number,mode:'auto'|'sortie'='auto'){
 const v:Stats={},c=s.crew[h],d=heroes[h]
 add(v,{hp:d.hp+c.lv-1+3*(c.star-1),attack:(c.lv-1)*.65+(c.star-1)*1.5+s.crew.slice(0,heroes.length).filter(x=>x.lv>=10).length,crit:c.lv>=5?3:0,evade:c.lv>=15?3:0,shield:c.star>=4?1:0})
 add(v,d.pass)
 if(c.awake)add(v,d.awake,c.awake)
 s.bag.forEach(g=>{if(s.load.includes(g.uid))add(v,itemStats(g))})
 const set=activeSet(setsOn(s))
 if(set>=0)add(v,sets[set].effect)
 add(v,relicStats(s,mode))
 if(mode==='sortie'){
  talents.forEach((t,i)=>add(v,{[t.stat]:s.tree[i]*t.value}))
  return v
 }
 return v
}
export function give(s:Profile,id:number,rank=0){
 const g={uid:s.next++,id,rank,lv:0,lock:false,fresh:true}
 if(rank===maxRank)s.weekly.unlocked=true
 s.bag.push(g);if(!s.seen.includes(id))s.seen.push(id);return g
}
export const spare=(s:Profile,g:Gear)=>!g.lock&&!s.load.includes(g.uid)&&!s.presets.some(p=>p.includes(g.uid))
export const price=(lv:number)=>({gold:5*lv*(lv+1),alloy:lv*(lv+1)/2})
export function pay(s:Profile,g:number,a=0,c=0){
 if(s.gold<g||s.alloy<a||s.core<c)return false
 s.gold-=g;s.alloy-=a;s.core-=c;return true
}
export function upgrade(s:Profile,g:Gear,lv:number){
 if(!s.bag.includes(g)||lv<0||lv>balance.gearCaps[g.rank]||!Number.isInteger(lv))return false
 const a=price(g.lv),b=price(lv)
 if(!pay(s,b.gold-a.gold,b.alloy-a.alloy))return false
 g.lv=lv;return true
}
export function materials(s:Profile,g:Gear){
 if(g.rank>=maxRank||!spare(s,g))return []
 const needed=rules.fusion[g.rank]-1
 const list=s.bag.filter(x=>x!==g&&spare(s,x)&&x.rank===g.rank&&!crafted(x.id)&&gear[x.id].slot===gear[g.id].slot)
 return list.length>=needed?[g,...list.slice(0,needed)]:[]
}
// Manual batches only. Every output keeps its own first piece, just like single fusion.
export function fusionBatch(s:Profile,g:Gear){
 if(g.rank<3||g.rank>=mythicRank||crafted(g.id)||g.lv||!spare(s,g))return []
 const size=rules.fusion[g.rank]
 const list=[g,...s.bag.filter(x=>x!==g&&x.rank===g.rank&&!crafted(x.id)&&!x.lv&&spare(s,x)&&gear[x.id].slot===gear[g.id].slot)]
 const count=Math.min(Math.floor(list.length/size),Math.floor(s.core/rules.cores[g.rank]))
 return list.slice(0,count*size)
}
export function fuseBatch(s:Profile,arr:Gear[]){
 if(!arr.length)return false
 const g=arr[0],list=fusionBatch(s,g),size=rules.fusion[g.rank]
 if(list.length!==arr.length||list.some((x,i)=>x!==arr[i])||!s.bag.includes(g))return false
 if(!pay(s,0,0,arr.length/size*rules.cores[g.rank]))return false
 const used=new Set(arr)
 s.bag=s.bag.filter(x=>!used.has(x))
 for(let i=0;i<arr.length;i+=size)give(s,arr[i].id,g.rank+1)
 return true
}
export const assemblyCost=2
export function ingredients(s:Profile,id:number){
 return s.bag.filter(x=>x.id===id&&spare(s,x)).sort((a,b)=>a.rank-b.rank||a.lv-b.lv||a.uid-b.uid)
}
export function parts(s:Profile,i:number){return craft[i].input.map(id=>ingredients(s,id)[0])}
// Revalidate the exact pieces approved in the workshop. Never silently
// substitute a rarer item if an idle drop or auto-fusion changed the bag.
export function assemblyQuote(s:Profile,index:number,chosen:Gear[]){
 const spec=craft[index]
 if(!spec||!canCraft(s)||chosen.length!==spec.input.length||new Set(chosen).size!==chosen.length)return
 if(chosen.some((x,i)=>!x||spec.input[i]!==x.id||!s.bag.includes(x)||!spare(s,x)))return
 let gold=0,blue=0
 for(const g of chosen){const refund=price(g.lv);gold+=refund.gold;blue+=refund.alloy}
 return {id:spec.out,rank:Math.max(2,...chosen.map(g=>g.rank)),gold,blue,cost:assemblyCost}
}
export function salvageQuote(s:Profile,list:Gear[]){
 if(!list.length||new Set(list).size!==list.length)return
 const owned=new Set(s.bag)
 let parts=0,gold=0,blue=0,red=0
 for(const g of list){
  if(!owned.has(g)||!spare(s,g))return
  const refund=price(g.lv)
  parts+=partsFor(g.rank);gold+=refund.gold;blue+=3*(1+g.rank)+refund.alloy
  if(g.rank>=3)red++
 }
 return {parts,gold,blue,red}
}
export function dismantle(s:Profile,list:Gear[]){
 const total=salvageQuote(s,list)
 if(!total)return false
 const used=new Set(list)
 s.bag=s.bag.filter(g=>!used.has(g))
 s.gold+=total.gold;s.alloy+=total.blue;s.core+=total.red;s.armory.parts+=total.parts
 return true
}
export function consume(s:Profile,arr:Gear[],recipe=-1){
 if(!arr.length||new Set(arr).size!==arr.length||arr.some(x=>!s.bag.includes(x)||!spare(s,x)))return false
 if(recipe===-2)return arr.length===1&&dismantle(s,arr)
 const g=arr[0]
 const result=recipe>=0?assemblyQuote(s,recipe,arr):undefined
 if(!result){
  if(recipe!==-1)return false
  const check=materials(s,g)
  if(!check.length||arr.length!==check.length||check.some((x,i)=>x!==arr[i]))return false
 }
 if(!pay(s,0,0,result?.cost??rules.cores[g.rank]))return false
 for(const x of arr)upgrade(s,x,0)
 s.bag=s.bag.filter(x=>!arr.includes(x))
 give(s,result?.id??g.id,result?.rank??(g.rank+1))
 return true
}
export function bulk(s:Profile){
 let n=0
 for(let r=0;r<3;r++){
 const bins=new Map<number,Gear[]>()
 for(const x of s.bag)if(x.rank===r&&!crafted(x.id)&&spare(s,x)){const key=gear[x.id].slot,a=bins.get(key)||[];a.push(x);bins.set(key,a)}
 const used=new Set<Gear>()
 for(const a of bins.values())while(a.length>=rules.fusion[r]){
 const g=a.splice(0,rules.fusion[r]);for(const x of g){upgrade(s,x,0);used.add(x)}
 give(s,g[0].id,r+1);n++
 }
 s.bag=s.bag.filter(x=>!used.has(x))
 }
 return n
}
export function train(s:Profile,i:number,action:string){
 if(!heroes[i])return false
 const c=s.crew[i],d=heroes[i],owned=s.characters.includes(d.name)
 const fee=crewPrice(c.lv)
 if(action==='lv'&&owned&&c.lv<balance.maxHero&&pay(s,fee.gold,fee.blue)){c.lv++;return true}
 if(action==='awake'&&owned&&c.awake<2&&c.lv>=10*(c.awake+1)&&c.star>=4+c.awake*3&&pay(s,250,20,3)){c.awake++;return true}
 if(action!=='star'||!owned||c.star>=7||!pay(s,0,c.star*3))return false
 c.star++
 return true
}
export function relic(s:Profile,i:number,action:string,mode:RelicMode='auto',replace?:number){
 const v=s.vault[i],active=sockets(s,mode)
 if(!v||!relicOpen(s,i))return false
 if(action==='equip'&&v.lv){
 if(active.includes(i))active.splice(active.indexOf(i),1)
 else if(active.length<3)active.push(i)
 else return false
 }else if(action==='lv'||action==='max'||action==='restoreEquip'){
 const swapping=replace!==undefined
 if(swapping&&(action!=='restoreEquip'||!active.includes(replace)))return false
 if(action==='restoreEquip'&&(v.lv||!swapping&&active.length>=3))return false
 const cost=relicQuote(s,i,action==='max')
 if(!cost.can||!pay(s,cost.gold,cost.blue))return false
 v.lv=cost.target
 if(action==='restoreEquip'){
  if(swapping)active[active.indexOf(replace)]=i
  else active.push(i)
 }
 }else if(action==='rank'&&v.lv&&v.rank<4&&pay(s,50,4,1)){v.rank++}
 else return false
 return true
}
export function talent(s:Profile,i:number){
 if(i<0){s.tree.forEach(n=>s.gold+=50*n*(n+1));s.tree.fill(0);return true}
 if(!canInvest(s)||s.tree[i]>=talents[i].max||i%2&&!s.tree[i-1]||!pay(s,100*(s.tree[i]+1)))return false
 s.tree[i]++;return true
}
export function rating(s:Profile,h=s.run.pilot){
 const p=basePower(s.run,calc(s,h),s.up)
 s.run.peak=Math.max(s.run.peak,p)
 return p
}
// A real death gets one independent roll, even when that kill gives no regular loot.
export function mythicRoll(peak:number,enemy:number,rand=Math.random){
 const table=dropTable.mythic
 if(!(peak>=table.power)||!Number.isInteger(enemy)||enemy<0||enemy>10)return
 // Keep the fractional roll until the unlocked set count is known.
 if(rand()<(enemy>=9?table.boss:table.normal))return rand()
}
export function mythicGear(s:Profile,enemy:number,rand=Math.random){
 const roll=mythicRoll(s.run.peak,enemy,rand)
 return roll===undefined?undefined:gearFromRoll(s,roll)
}
export function awardMythic(s:Profile,id:number){
 const piece=give(s,id,mythicRank)
 piece.lock=true
 return piece
}
export function gearDrop(s:Profile,manual:boolean,rand=Math.random){
 const rank=Math.min(mythicRank-1,tier(s.run.peak)),rare=manual&&rank<mythicRank-1&&rand()<dropTable.manualUpgrade
 const drop=give(s,gearFromRoll(s,rand()),rare?rank+1:manual?rank:Math.max(0,rank-Number(rand()<dropTable.idleLower)))
 if(rare)drop.lock=true
 return rare?grades[drop.rank]+' '+gear[drop.id].name:''
}
export function loot(s:Profile,n:number,h=0,manual=false){
 return openBoxes(s,n,h,manual).text
}
function openBoxes(s:Profile,n:number,h:number,manual:boolean){
 rating(s,h)
 const special:string[]=[]
 const v=calc(s,h,manual?'sortie':'auto'),rand=Math.random
 let count=0,cores=0,frags=0
 for(let j=0;j<n;j++){
 const amount=1+Number(rand()<dropTable.bonus+(v.loot||0)/100)
 for(let k=0;k<amount;k++){
 const rare=gearDrop(s,manual,rand);if(rare)special.push(rare);count++
 }
 const id=Math.floor(rand()*heroes.length)
 frags+=s.characters.includes(heroes[id].name)?3:2
 const qty=rand()<.3+(v.shards||0)/100?4:2
 frags+=qty
 if(rand()<.28)cores++
 }
 s.core+=cores;s.alloy+=n*(rewards.alloy+1)+frags
 const fused=s.autoFuse?bulk(s):0
 const text=(special.length?'★ '+special.join(', ')+' 획득 · 자동 잠금 / ':'')+'장비 '+count+' · 다이아 '+(n*(rewards.alloy+1)+frags)+' · 레드다이아 '+cores+(fused?' · 합성 '+fused:'')
 return {text,items:count,fused,special}
}
export function settle(...args:Parameters<typeof settleRewards>){return settleRewards(...args).rewards}
export function settleRewards(s:Profile,t:number,elite:number,boss:number,won:boolean,h:number,kills:number){
 const minutes=t/60,old=Math.floor(s.seconds/60/rewards.milestone)
 s.seconds+=t;s.runs++
 const n=Math.floor(minutes/rewards.minutes)+elite*rewards.elite+boss*rewards.boss+Number(won)*rewards.win+Math.floor(s.seconds/60/rewards.milestone)-old
 recordBattle(s,kills,t)
 const xp=Math.floor(Math.min(t,300)*10)+Number(won)*2000
 s.run.xp+=xp
 if(won)s.core++
 const extra=Math.min(10,Math.floor(kills/250))
 const boxes=n+extra?openBoxes(s,n+extra,h,true):{text:'30초 생존 또는 강적 처치로 장비 획득',items:0,fused:0,special:[]}
 const drops='계정 EXP +'+xp+(won?' · 레드다이아 +1':'')+' · '+boxes.text
 const bonus=Number(t>=120)+Number(won)
 s.alloy+=bonus
 return {rewards:drops+(bonus?' · 보너스 다이아 +'+bonus:''),items:boxes.items,fused:boxes.fused,special:boxes.special,xp}
}
export function skillGain(id:number,rank:number,cap=5){
 if(cap===3&&id>=skills.length)return fieldSkills[id].amount
 if(cap===3)return skills[id].amount*(id===26?[1,0,1]:[1,.5,.75])[rank]
 return skills[id].amount*(id===26?[1,0,0,0,1]:[1,.25,.25,.25,.5])[rank]
}
export class Build{
 fieldTime=0
 readonly presented=new Set<number>()
 debut=-1
 private previous:number[]=[]
 v:Stats;rank:number[];evo=new Set<number>();rolls=1
 constructor(public profile:Profile,public hero:number,readonly rankCap=5){
 this.rank=(rankCap===3?fieldSkills:skills).map(()=>0)
 this.v=calc(profile,hero,rankCap===3?'sortie':'auto')
 const growth=rankCap===3?0:level(profile.run)-1
 if(growth)add(this.v,{attack:growth*.6,hp:growth})
 this.rolls+=Math.floor(this.v.reroll||0)
 if(this.v.start)this.take(0)
 }
 take(id:number,researched=false){
 const d=fieldSkills[id]
 if(!d||id>=this.rank.length||d.owner>=0&&d.owner!==this.hero||!canEquipSkill(this.hero,id))return false
 if(researched?this.rank[id]>=this.rankCap:!this.allowed(id))return false
 this.rank[id]++
 add(this.v,{[d.stat]:skillGain(id,this.rank[id]-1,this.rankCap)})
 this.recipes.forEach((c,i)=>{if(this.rank[c.a]>=comboRank(i,this.rankCap)&&this.rank[c.b])this.evo.add(i)})
 return true
 }
 get recipes(){return this.rankCap===3?allCombos:combos}
 pairing(i:number){return this.pairings(i)[0]}
 pairings(i:number){
  return this.recipes.flatMap((c,j)=>{
   if(this.evo.has(j)||c.a!==i&&c.b!==i)return []
   const other=c.a===i?c.b:c.a,rank=comboRank(j,this.rankCap)
   if(!this.rank[other]&&!this.allowed(other))return []
   const ready=this.rank[c.a]+Number(c.a===i)>=rank&&this.rank[c.b]+Number(c.b===i)>0
   return [{...c,index:j,other,rank,ready,owned:this.rank[other]>0}]
  }).sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(b.owned)-Number(a.owned))
 }
 allowed(i:number){
 const d=fieldSkills[i]
 return !!d&&i<this.rank.length&&(this.rankCap!==3||discovered(this.profile,i,this.fieldTime))&&(d.owner<0||d.owner===this.hero)&&canEquipSkill(this.hero,i)&&this.rank[i]<this.rankCap&&(d.requires<0||this.rank[d.requires])&&(d.exclude<0||!this.rank[d.exclude])
 }
 recommend(i:number){
 return fieldSkills[i].owner===this.hero||!!this.v[fieldSkills[i].stat]||this.recipes.some(c=>c.a===i&&this.rank[c.b]||c.b===i&&this.rank[c.a])||[0,5,18,16,17,2,24,29][this.hero]===i
 }
 offers(extra=false,limit=extra?4:3){
 const weight=(i:number)=>fieldSkills[i].weight*(this.recommend(i)?1.55:1)*(fieldSkills[i].rarity>1?1+(this.v.rare||0)/100:1)
 const all=fieldSkills.filter(d=>this.allowed(d.id)).map(d=>({id:d.id,key:-Math.log(Math.max(1e-9,Math.random()))/weight(d.id)})).sort((a,b)=>a.key-b.key)
 const fresh=all.filter(x=>!this.previous.includes(x.id))
 const pool=fresh.length>=4?fresh:all
 const count=limit
 const cards:number[]=[]
 const take=(accept:(id:number)=>boolean)=>{
  const next=pool.find(x=>!cards.includes(x.id)&&accept(x.id)&&!cards.some(i=>skillFamily(i)===skillFamily(x.id)))
  if(next)cards.push(next.id)
 }
 // Teach each pilot's play style. Later drafts mix an upgrade, a new tool
 // and a different role. Rerolls replace the full set of cards.
 if(!this.previous.length&&this.rankCap===3)take(i=>fieldSkills[i].owner===this.hero)
 else take(i=>!!this.pairing(i)?.ready)
 const pending=this.rankCap===3?awaitingDraft(this.profile,this.fieldTime,this.presented):[]
 const first=pending.find(i=>pool.some(x=>x.id===i)&&!cards.some(id=>skillFamily(id)===skillFamily(i)))
 if(first!==undefined)take(i=>i===first)
 if(!cards.length)take(i=>this.pairing(i)?.owned===true)
 if(!cards.length)take(i=>this.rank[i]>0)
 if(cards.length===0)take(i=>skillFamily(i)<3)
 if(cards.length<count)take(i=>this.rank[i]===0&&skillFamily(i)<3)
 if(cards.length<count)take(i=>skillFamily(i)===3||skillFamily(i)===4)
 for(let j=cards.length;j<count;j++)take(()=>true)
 for(const x of pool)if(cards.length<count&&!cards.includes(x.id))cards.push(x.id)
 this.previous=cards
 this.debut=cards.find(id=>pending.includes(id))??-1
 for(const id of cards)this.presented.add(id)
 return cards.map(i=>i+skillOffset)
 }
}
