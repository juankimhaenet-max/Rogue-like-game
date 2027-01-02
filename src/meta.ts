import {restoreTimes} from './domain/clearTimes'
import {rewardSeconds,SURVIVAL_SECONDS} from './run'
import {recruit} from './domain/crewAccess'
import {emptyDraws,restoreDraws} from './domain/summons'
import {defaultIdentity,normalizeIdentity} from './domain/identity'
import {emptyWeekly,restoreWeekly} from './domain/weekly'
import {emptyLog,restoreLog} from './domain/evolutionGoals'
import {emptyBeta,restoreBeta} from './application/betaShop'
import {freshGoals,recordBattle} from './domain/goals'
import {commonFor} from './domain/sharedSkills'
import {discovered,awaitingDraft,restoreUnseen} from './domain/discovery'
import {restoreTraining,unlockTraining} from './domain/training'
import {canEquipSkill} from './domain/traits'
import {emptyAlbum,restoreAlbum} from './domain/concert'
import {gearImpact,teamImpact} from './domain/spotlight'
import {relicStats,emptyCollection,restoreCollection} from './domain/relics'
import {newJourney,restoreJourney,gearFromRoll,canInvest} from './domain/progression'
import {emptyArmory,restoreArmory,partsFor,crewPrice} from './domain/pilotGrowth'
import {fieldSkills,skillFamily,skillOffset,allCombos,comboRank} from './domain/arsenal'
export {fieldSkills,skillFamily,skillOffset,weaponIds} from './domain/arsenal'
import {unpack} from './infrastructure/profileCodec'
import {normalizeOutage} from './domain/outage'
import {fresh,basePower,rules,allStages,difficulties,position,level} from './domain/campaign'
import {rollGrade,gearRules,income} from './domain/economy'
import slots from './data/slots.json'
import {setsOn,activeSet,outfitRank} from './domain/gearCatalog'
import {validGoals,validTargetRanks} from './domain/targetFusion'
import {emptySmith,restoreSmith,preserveTuning,scrollYield,salvageGold} from './domain/slotUpgrades'
export * from './domain/slotUpgrades'
import {spare,fuseOne} from './domain/gearForge'
export * from './domain/gearForge'
export * from './domain/targetFusion'
import sets from './data/sets.json'
import gear from './data/gear.json'
import skills from './data/skills.json'
import combos from './data/combos.json'
import relics from './data/relics.json'
import heroes from './data/heroes.json'
import talents from './data/talents.json'
import balance from './data/balance.json'
import rewards from './data/rewards.json'
import dropTable from './data/dropTable.json'
export {slots,sets,gear,skills,combos,relics,heroes,talents,balance,rewards,dropTable}
export type Stats=Record<string,number>
export type Gear={uid:number,id:number,rank:number,lv:number,lock:boolean,fresh:boolean}
export const grades=['일반','고급','희귀','영웅','전설','신화','초월','불멸','영원']
export const colors=['#cbd4dd','#77ffa8','#72baff','#d7a0ff','#ffaf59','#ff7379','#5fffee','#ff67d4','#ffe567']
export const mythicRank=grades.indexOf('신화')
export const maxRank=grades.length-1
import {newGrowth,restoreGrowth} from './domain/growth'
export function initial(){return {growth:newGrowth(),album:emptyAlbum(),lesson:'new' as 'new'|'later'|'done',identity:defaultIdentity(),times:restoreTimes(),weekly:emptyWeekly(),evolutionLog:emptyLog(),cutGuide:false,journey:newJourney(),...emptyCollection(),armory:emptyArmory(),beta:emptyBeta(),goals:freshGoals(),run:fresh(),version:7,smith:emptySmith(),gold:0,up:[0,0,0,0,0,0],characters:[heroes[0].name],reserve:[] as string[],stages:['제7 발전지구'],best:0,wins:0,
 draws:emptyDraws(),next:1,bag:[] as Gear[],load:slots.map(()=>0),alloy:0,core:0,seen:[] as number[],known:[] as number[],unseen:[] as number[],fusionSet:-1,fusionRank:maxRank,fusionRanks:[] as number[],fusionGoals:[] as number[],
 crew:heroes.map(()=>({lv:1,star:1,awake:0})),tree:talents.map(()=>0),free:'',seconds:0,boxSeconds:0,ach:[] as number[],runs:0}}
export type Profile=ReturnType<typeof initial>&{interrupted?:import('./application/interrupted').InterruptedRun}
export function migrate(raw:string|null){
 const old=JSON.parse(raw||'{}')
 if(!old||typeof old!=='object'||Array.isArray(old))throw Error('잘못된 저장 형식')
 if(old.version>7)throw Error('신규 버전 저장')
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
 const collection=restoreCollection(old)
 delete old.active;delete old.fieldRelics;delete old.focusRelic
 const s:Profile={...defaults,...old,...collection,version:7}
 if(!Number.isInteger(s.fusionSet)||!sets[s.fusionSet])s.fusionSet=-1
 if(!validGoals(s.fusionGoals))s.fusionGoals=[]
 if(!s.fusionGoals.length||!validTargetRanks(s.fusionRanks))s.fusionRanks=[]
 if(!Number.isInteger(s.fusionRank)||s.fusionRank<1||s.fusionRank>maxRank)s.fusionRank=maxRank
 // Retire the pickup-time flag. Set plans run only when the player confirms.
 delete (s as Profile&{autoFuse?:boolean}).autoFuse
 // Builds before callsigns stored unlocks by display name. Crew and pilot IDs are stable.
 const former=[['라온','민수'],['세라','지우'],['노크','소미']]
 if(!Array.isArray(s.characters)||!Array.isArray(s.crew))throw Error('대원 데이터 손상')
 const owned=s.characters.map(name=>heroes[former.findIndex(names=>names.includes(name))]?.name??name)
 s.reserve=[...new Set([...s.reserve,...owned.filter(name=>!heroes.some(h=>h.name===name))])]
 s.characters=heroes.filter(h=>!h.id||owned.includes(h.name)).map(h=>h.name)
 defaults.crew.forEach((d,i)=>s.crew[i]={...d,...s.crew[i]})
 if(!Array.isArray(s.vault)||!Array.isArray(s.up)||!Array.isArray(s.load))throw Error('보유 기록 손상')
 s.load=defaults.load.map((_,i)=>s.load[i]??0)
 if(!Number.isSafeInteger(s.gold)||s.gold<0)throw Error('골드 기록 손상')
 s.growth=restoreGrowth(old.growth)
 s.goals={...freshGoals(),...old.goals}
 if(![s.ach,s.goals.daily,s.goals.claimed].every(a=>Array.isArray(a)&&a.every(Number.isSafeInteger)))throw Error('업적 기록 손상')
 if(![s.goals.auto,s.goals.time,s.goals.kills,s.goals.total,s.goals.record].every(n=>Number.isFinite(n)&&n>=0))throw Error('업적 진행도 손상')
 s.seconds=Number.isFinite(s.seconds)?Math.max(0,s.seconds):0
 s.boxSeconds=Number.isFinite(old.boxSeconds)?Math.max(0,old.boxSeconds):s.seconds
 // Existing profiles can replay training from the guide without an unsolicited prompt.
 s.lesson=!raw?'new':old.lesson==='done'?'done':old.lesson==='new'?'new':'later'
 s.cutGuide=old.cutGuide===true
 s.album=restoreAlbum(old.album,!!raw&&!old.album)
 s.journey=restoreJourney(old.journey)
 s.draws=restoreDraws(old.draws)
 s.known=Array.isArray(s.known)?[...new Set(s.known.filter(i=>Number.isInteger(i)&&fieldSkills[i]&&(!commonFor(i)||discovered(s,i))))]:[]
 s.unseen=restoreUnseen(s)
 s.evolutionLog=restoreLog(s,old.evolutionLog)
 s.beta=restoreBeta(old.beta)
 s.times=restoreTimes(old.times)
 s.armory=restoreArmory(old.armory,old.run?.research)
 const {weapon,primary,trainingTarget,research,skills:oldSkills,...run}=old.run??{}
 s.run={...fresh(),...run}
 if(!Number.isSafeInteger(s.run.last)||s.run.last<0||!Number.isFinite(s.run.seconds)||s.run.seconds<0||s.run.seconds>Number.MAX_SAFE_INTEGER||
    !Number.isSafeInteger(s.run.cycles)||s.run.cycles<0||!Number.isSafeInteger(s.run.xp)||s.run.xp<0)throw Error('성장 시간 기록 손상')
 const trained=restoreTraining(s.up,(old.version??0)<6,s.run.best)
 if(s.gold+trained.refund>Number.MAX_SAFE_INTEGER)throw Error('로비 강화 반환액 초과')
 s.up=trained.levels
 s.gold+=trained.refund
 if(!Array.isArray(s.bag)||!Array.isArray(s.characters)||!Array.isArray(s.stages))throw Error('잘못된 저장 자료')
 // Preserve the protection of equipment that used to belong to saved outfits.
 // An ordinary item lock is visible and can be released from the item itself.
 const formerLoadouts=Array.isArray(old.presets)?old.presets.filter(Array.isArray).flat():[]
 const protectedGear=new Set(formerLoadouts.filter(Number.isSafeInteger))
 delete (s as Profile&{presets?:unknown}).presets
 const ids=new Set<number>()
 for(const g of s.bag){
  if(!Number.isSafeInteger(g.uid)||g.uid<=0||ids.has(g.uid)||!Number.isInteger(g.id)||!gear[g.id]||!Number.isInteger(g.rank)||!balance.gearCaps[g.rank]||!Number.isInteger(g.lv)||g.lv<0)throw Error('장비 기록 손상')
  if(protectedGear.has(g.uid))g.lock=true
  ids.add(g.uid)
 }
 if(!Number.isSafeInteger(s.next)||s.next<1)throw Error('장비 관리 번호 손상')
 for(const id of ids)if(s.next<=id)s.next=id+1
 if(!Number.isSafeInteger(s.next))throw Error('장비 관리 번호 초과')
 restoreSmith(s,old.smith,(old.version??0)<5)
 if(old.growth===undefined)preserveTuning(s)
 if(!Number.isInteger(s.run.cleared)||s.run.cleared<0||s.run.cleared>rules.chapters.length*rules.length)throw Error('스테이지 기록 손상')
 s.weekly=restoreWeekly(old.weekly,s.bag.some(g=>g.rank===maxRank))
 s.seen=[...new Set([...s.seen,...s.bag.map(g=>g.id)])]
 const r=s.run
 if(!Number.isSafeInteger(r.goldCarry)||r.goldCarry<0||r.goldCarry>=60000||!Number.isFinite(r.rush)||r.rush<0||r.rush>income.rush.maxSeconds)throw Error('수입 기록 손상')
 if(!Number.isFinite(r.peak)||r.peak<0)r.peak=0
 if(!Number.isInteger(r.difficulty)||!difficulties[r.difficulty]||!Number.isInteger(r.best)||r.best<0||r.best>allStages||
   (r.sinceRebirth!==null&&(!Number.isSafeInteger(r.sinceRebirth)||r.sinceRebirth<0)))throw Error('난이도 기록 손상')
 if(!r.difficulty)r.best=Math.max(r.best,r.cleared)
 unlockTraining(s.up,r.best)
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
Object.assign(statNames,{teamForce:'대원 최종 피해%',gearForce:'등급 최종 피해%',relicForce:'유물 최종 피해%',attack:'공격%',haste:'가속%',crit:'치명%',power:'치명 피해%',hp:'체력',speed:'이동%',armor:'피해 감소',evade:'회피%',heal:'회복%',range:'범위%',petRate:'드론 가속%',magnet:'수집%',luck:'행운',element:'속성%',gold:'골드%',loot:'장비 확률%',shards:'추가 다이아 확률%',start:'시작 스킬',rare:'희귀 가중%',reroll:'재추첨',choice:'선택지',ember:'화상 연장',spread:'화염 전파',slow:'둔화',shatter:'냉기 파쇄',overflow:'초과 회복 차폐',barrier:'피격 차폐',petBolt:'드론 방전',critBolt:'치명 방전',burnBonus:'화상 추격%',status:'이상 추격%',ascend:'초월 파동',boss:'보스 피해%'})
export const fmt=(v:object)=>Object.entries(v).filter(([,n])=>n).map(([k,n])=>(statNames[k]||k)+' '+(n>0?'+':'')+Number(n.toFixed(2))).join(' · ')
export function itemStats(x:Gear){
 const d=gear[x.id],v:Stats={}
 add(v,d.base,1+.09*x.lv+.22*x.rank);add(v,d.pass)
 if(x.rank>=2||x.lv>=5)add(v,d.extra,1+Math.floor(x.lv/10))
 if(gearImpact(x.rank))v.gearForce=gearImpact(x.rank)
 if(gearRules.eliteOptions[x.rank])add(v,d.pass,gearRules.eliteOptions[x.rank])
 if(x.rank>mythicRank)add(v,{ascend:x.rank-mythicRank})
 return v
}
export {setsOn}
// Both modes use all collected relics. Their effects are derived from copy counts.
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
 if(set>=0){
  add(v,sets[set].effect)
  const field=sets[set].field
  if(mode==='sortie'&&field)add(v,field)
 }
 add(v,relicStats(s))
 const team=teamImpact(s,h)
 if(team)v.teamForce=team
 if(mode==='sortie'){
  talents.forEach((t,i)=>add(v,{[t.stat]:s.tree[i]*t.value}))
  return v
 }
 return v
}
export function give(s:Profile,id:number,rank=0){
 const g={uid:s.next++,id,rank,lv:s.smith.levels[gear[id].slot],lock:false,fresh:true}
 if(rank===maxRank)s.weekly.unlocked=true
 s.bag.push(g);if(!s.seen.includes(id))s.seen.push(id);return g
}
export function pay(s:Profile,g:number,a=0,c=0){
 if(![g,a,c].every(n=>Number.isSafeInteger(n)&&n>=0)||s.gold<g||s.alloy<a||s.core<c)return false
 s.gold-=g;s.alloy-=a;s.core-=c;return true
}
export function salvageQuote(s:Profile,list:Gear[]){
 if(!list.length||new Set(list).size!==list.length)return
 const owned=new Set(s.bag)
 const scrolls=slots.map(()=>0)
 let parts=0,gold=0
 for(const g of list){
  if(!owned.has(g)||!spare(s,g))return
  parts+=partsFor(g.rank);gold+=salvageGold(g.rank)
  scrolls[gear[g.id].slot]+=scrollYield(g.rank)
 }
 if(scrolls.some((n,i)=>!Number.isSafeInteger(s.smith.scrolls[i]+n))||
    !Number.isSafeInteger(s.armory.parts+parts)||s.gold+gold>Number.MAX_SAFE_INTEGER)return
 return {parts,gold,scrolls}
}
export function dismantle(s:Profile,list:Gear[]){
 const total=salvageQuote(s,list)
 if(!total)return false
 const used=new Set(list)
 s.bag=s.bag.filter(g=>!used.has(g))
 s.gold+=total.gold;s.armory.parts+=total.parts
 total.scrolls.forEach((n,i)=>s.smith.scrolls[i]+=n)
 return true
}
export function consume(s:Profile,arr:Gear[],action=-1){
 if(action===-2)return arr.length===1&&dismantle(s,arr)
 return action===-1&&fuseOne(s,arr)
}
export function train(s:Profile,i:number,action:string){
 if(!heroes[i])return false
 const c=s.crew[i],d=heroes[i],owned=s.characters.includes(d.name)
 const fee=crewPrice(c.lv)
 if(action==='lv'&&owned&&c.lv<balance.maxHero&&pay(s,fee.gold,fee.blue)){c.lv++;return true}
 if(action==='awake'&&owned&&c.awake<2&&c.lv>=10*(c.awake+1)&&c.star>=4+c.awake*3&&pay(s,250,20,3)){c.awake++;return true}
 return false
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
 const boosted=manual&&rand()<dropTable.manualUpgrade
 const id=gearFromRoll(s,rand()),rank=rollGrade(s.run.best,manual,rand())
 const rare=boosted&&rank<mythicRank-1
 const drop=give(s,id,rank+Number(rare))
 if(rare)drop.lock=true
 return rare?grades[drop.rank]+' '+gear[drop.id].name:''
}
export function loot(s:Profile,n:number,h=0,manual=false){
 return openBoxes(s,n,h,manual).text
}
function openBoxes(s:Profile,n:number,h:number,manual:boolean,rand=Math.random){
 rating(s,h)
 const special:string[]=[]
 const v=calc(s,h,manual?'sortie':'auto')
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
 const text=(special.length?'★ '+special.join(', ')+' 획득 · 자동 잠금 / ':'')+'장비 '+count+' · 다이아 '+(n*(rewards.alloy+1)+frags)+' · 레드다이아 '+cores
 return {text,items:count,fused:0,special}
}
export function settle(...args:Parameters<typeof settleRewards>){return settleRewards(...args).rewards}
export function settleRewards(s:Profile,t:number,elite:number,boss:number,won:boolean,h:number,kills:number,rand=Math.random){
 // A quick clear pays the whole boss window. Actual play time still drives
 // unlocks, survival records and the pass. Stalling never adds time boxes.
 const survival=SURVIVAL_SECONDS,old=Math.floor(s.boxSeconds/60/rewards.milestone)
 const credit=rewardSeconds(t,won)
 s.seconds+=t;s.boxSeconds+=credit;s.runs++
 const n=Math.floor(credit/60/rewards.minutes)+elite*rewards.elite+boss*rewards.boss+Number(won)*rewards.win+Math.floor(s.boxSeconds/60/rewards.milestone)-old
 recordBattle(s,kills,t)
 const xp=Math.floor(Math.min(credit,survival)*income.field.xpPerSec)+Number(won)*income.field.winXp
 s.run.xp+=xp
 if(won)s.core++
 const extra=Math.min(10,Math.floor(kills/250))
 const boxes=n+extra?openBoxes(s,n+extra,h,true,rand):{text:'30초 생존 또는 강적 처치로 장비 획득',items:0,fused:0,special:[]}
 const drops='계정 EXP +'+xp+(won?' · 레드다이아 +1 · 보스 시간 상자 전부 지급':'')+' · '+boxes.text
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
 outfitRank:number
 fieldTime=0
 readonly presented=new Set<number>()
 debut=-1
 private previous:number[]=[]
 protected get needsGuard(){return false}
 survival=-1
 private recentPick=-1
 private upgradeDue=false
 v:Stats;rank:number[];evo=new Set<number>();rolls=1
 constructor(public profile:Profile,public hero:number,readonly rankCap=5,private readonly focusDraft=rankCap===3){
 this.outfitRank=outfitRank(profile)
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
 if(commonFor(id)&&!discovered(this.profile,id))return false
 if(researched?this.rank[id]>=this.rankCap:!this.allowed(id))return false
 this.rank[id]++
 if(this.focusDraft&&!researched)this.recentPick=id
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
  }).sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(b.owned)-Number(a.owned)||Number(b.a===i)-Number(a.a===i)||a.rank-b.rank)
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
 // Only a chosen card or an ingredient that can now finish an evolution
 // may return immediately. A reroll still replaces the entire tray.
 const recent=this.recentPick
 this.recentPick=-1
 const completed=this.rank[recent]===this.rankCap
 const material=(i:number)=>this.recipes.some(c=>c.a===recent&&c.b===i&&!this.rank[i])
 const fresh=all.filter(x=>x.id===recent||!this.previous.includes(x.id)||recent>=0&&!!this.pairing(x.id)?.ready)
 const pool=fresh.length>=4?fresh:all
 const count=limit
 const cards:number[]=[]
 const take=(accept:(id:number)=>boolean)=>{
  if(cards.length>=count)return
  const next=pool.find(x=>!cards.includes(x.id)&&accept(x.id)&&!cards.some(i=>skillFamily(i)===skillFamily(x.id)))
  if(next)cards.push(next.id)
 }
 // Reserve at most one slot. A missed upgrade is due on the next eligible
 // tray, regardless of how many common cards have been unlocked.
 const priority=this.focusDraft&&(pool.find(x=>x.id===recent)??pool.find(x=>this.rank[x.id]===2)??pool.find(x=>this.rank[x.id]>0))
 if(!this.previous.length&&this.rankCap===3)take(i=>fieldSkills[i].owner===this.hero)
 else if(completed)take(material)
 if(cards.length===0&&priority&&(this.upgradeDue||Math.random()<(this.rank[priority.id]===2?.9:.8)))take(i=>i===priority.id)
 this.survival=-1
 if(this.needsGuard&&this.previous.length&&count>=3){
  // Keep the already-rolled upgrade. In danger, lead with a survival
  // option from the same weighted, unlocked set before filling the tray.
  take(i=>skillFamily(i)===3&&i!==28)
  const pos=cards.findIndex(i=>skillFamily(i)===3&&i!==28)
  if(pos>=0){this.survival=cards[pos];cards.unshift(...cards.splice(pos,1))}
 }
 if(!cards.length||this.focusDraft&&count>2)take(i=>!!this.pairing(i)?.ready)
 const pending=this.rankCap===3?awaitingDraft(this.profile,this.fieldTime,this.presented):[]
 const first=pending.find(i=>pool.some(x=>x.id===i)&&!cards.some(id=>skillFamily(id)===skillFamily(i)))
 if(first!==undefined)take(i=>i===first)
 if(this.focusDraft&&cards.length<count){
  // Prefer a material for a skill the player already raised. A reverse
  // recipe with an untrained host still needs another two levels.
  const n=cards.length
  take(i=>!this.rank[i]&&!!this.pairing(i)?.ready)
  if(n===cards.length)take(i=>!this.rank[i]&&this.recipes.some(c=>i===c.b&&this.rank[c.a]>=2))
  if(n===cards.length)take(i=>!this.rank[i]&&!!this.pairing(i)?.owned)
  if(cards.some(i=>!this.rank[i]))take(i=>!!this.pairing(i)?.ready)
 }
 if(!cards.length)take(i=>this.pairing(i)?.owned===true)
 if(!cards.length)take(i=>this.rank[i]>0)
 if(cards.length===0)take(i=>skillFamily(i)<3)
 if(cards.length<count)take(i=>this.rank[i]===0&&skillFamily(i)<3)
 if(cards.length<count)take(i=>skillFamily(i)===3||skillFamily(i)===4)
 for(let j=cards.length;j<count;j++)take(()=>true)
 for(const x of pool)if(cards.length<count&&!cards.includes(x.id))cards.push(x.id)
 if(priority)this.upgradeDue=!cards.some(i=>this.rank[i]>0)
 this.previous=cards
 this.debut=cards.find(id=>pending.includes(id))??-1
 for(const id of cards)this.presented.add(id)
 return cards.map(i=>i+skillOffset)
 }
}
