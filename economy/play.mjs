import assert from 'node:assert/strict'
import {engine,stream} from './engine.mjs'
import {player} from '../mixed-drafts.mjs'

export const daysShown=[1,3,7,14,30,60,90]
export const styles={
 idle:{minutes:30,sessions:2,sorties:0},
 mixed:{minutes:30,sessions:2,sorties:2},
 casual:{minutes:16,sessions:2,sorties:1,lengths:[600,360]},
 active:{minutes:60,sessions:3,sorties:4},
 ad:{minutes:30,sessions:2,sorties:2,ad:true},
 monthly:{minutes:30,sessions:2,sorties:2,service:'monthly'},
 pass:{minutes:30,sessions:2,sorties:2,service:'pass'},
 package:{minutes:30,sessions:2,sorties:2,service:'package'}
}
const mean=a=>a.reduce((sum,x)=>sum+x,0)/Math.max(1,a.length)
const wallet=s=>[s.gold,s.alloy,s.core,s.smith.scrolls.reduce((a,b)=>a+b),s.armory.parts,s.relicTickets]
const sum=x=>x.reduce((n,j)=>n+j,0)
// Recycle surplus using only legal two-item recipes, one step at a time.
// Save a lone usable piece of each grade and slot when short of catalysts.
function inventory(m,s,spend,random){
 const worn=m.wornPieces(s),salvage=[]
 const reserve=m.fusionFee?Math.floor(s.gold*.60):0
 const stash=worn.map(()=>m.grades.map(()=>[]))
 for(const g of s.bag){
  if(s.load.includes(g.uid))continue
  if(g.lock){
   if(!m.fusionFee&&g.rank<m.mythicRank)continue
   // The player intentionally unlocks surplus mythic items for fusion.
   g.lock=false
  }
  const slot=m.gear[g.id].slot
  if(g.rank<5&&s.smith.scrolls[slot]<1000&&random()<.34)salvage.push(g)
  else stash[slot][g.rank].push(g)
 }
 if(salvage.length)assert(spend('salvage',()=>m.dismantle(s,salvage)))
 for(const [slot,groups] of stash.entries()){
  for(let grade=0;grade<m.maxRank;grade++){
   const pool=groups[grade]
   const part=worn[slot]
   const fee=m.fusionFee?.(grade)??0
   if(part&&part.rank===grade&&pool.length&&s.gold>=reserve+fee){
    if(part.lock)part.lock=false
    if(!m.fuseOne(s,[part,pool.at(-1)]))break
    pool.pop()
   }
   while(pool.length>=2&&s.gold>=reserve+fee&&(!m.fusionFee||part?.rank!==m.maxRank)){
    const x=pool.at(-1),y=pool.at(-2)
    if(!m.fuseOne(s,[x,y]))break
    pool.length-=2;groups[grade+1].push(x)
   }
  }
  const recycle=m.fusionFee?groups.flatMap((pool,j)=>pool.slice(worn[slot]?.rank===m.maxRank?0:j>=m.mythicRank?16:6)):worn[slot]?.rank===m.maxRank?groups[m.maxRank]:[]
  if(recycle.length)assert(spend('salvage',()=>m.dismantle(s,recycle)))
 }
 m.autoEquip(s,0)
}
export function sortie(m,s,index,hit='touch'){
 const g=new m.Game(s.up,()=>{},s.run.pilot,0,s)
 const input=player(m,['random','combo','rare','survive','explore','flex'][index%6],index,hit)
 g.sortieId=(s.runs+1)+'-'+(index+1000000).toString(36)
 for(let k=0;k<54000&&g.hp>0&&!g.won&&!g.timedOut;k++){
  if(g.choices.length)g.choose(input.pick(g))
  else g.tick(1/60,...input.stick(g,Math.cos(g.t),Math.sin(g.t)))
 }
 assert(g.hp<=0||g.won||g.timedOut,'nonterminating sortie')
 const result=m.settleSortie(s,g)
 assert(result)
 return {stage:Math.min(m.allStages,s.run.best+1),hp:Math.ceil(g.hp),hpTotal:Math.ceil(g.max),contacts:g.circuit.contacts,level:g.lv,timeout:g.timedOut,gearLevel:m.wornLevels(s),seconds:Math.ceil(g.t),kills:g.kills,won:g.won,cuts:g.relayCount,gear:result.gains.items,gold:result.gains.gold}
}
export const variants={
 short:{minutes:10,sessions:1,sorties:0},shortmixed:{minutes:10,sessions:1,sorties:1},
 shortmember:{minutes:10,sessions:1,sorties:1,service:'monthly'},
 unattended:{minutes:30,sessions:2,sorties:0,noExtras:true},
 hourone:{...styles.mixed,service:'hour1'},hourtwo:{...styles.mixed,service:'hour2'},
 hourfour:{...styles.mixed,service:'hour4'},houreight:{...styles.mixed,service:'hour8'}
}
const verified=()=>true
function extrasFor(m,s,policy,spend,daily,slot){
 if(!m.collectCalendar||policy.noExtras)return
 if(daily){
  const trial=key=>{
   const q=m.serviceQuote(s,key)
   if(q&&!q.reason)assert(spend('shop-'+key,()=>m.grantService(s,q,verified)))
  }
  if(policy.service==='monthly')trial('member')
  if(policy.service==='pass'&&!s.beta.unlocked)assert(spend('pass',()=>m.redeem(s,'pass')))
  if(policy.service==='package'){
   if(!s.beta.claims.includes('starter'))assert(spend('starter',()=>m.redeem(s,'starter')))
   trial('growth')
  }
  if(policy.service?.startsWith('hour'))trial(policy.service)
  if(slot===0){
   while(m.huntCard(s,'quick').eligible)assert(spend('hunt',()=>m.hunt(s,'quick',verified)))
   if(policy.ad)assert(spend('ad',()=>m.finishMockAd(s,verified)))
  }
  const q=m.recycleQuote(s)
  if(q.minutes)assert(spend('recycle',()=>m.recycle(s,q,verified)))
 }
 if(m.calendar(s).count)spend('calendar',()=>m.collectCalendar(s,verified))
 if(daily&&s.core>=300&&s.run.best>=5)spend('tickets',()=>{
  while(s.core>=300&&m.ticketLimit(s)>0)assert(m.redeem(s,'ticket-red-1'))
 })
}
export function simulate(code,{style='idle',days=7,seed=1,stats='balanced',policy=styles[style]??variants[style],trace=false},extras=()=>{}){
 const m=engine(code,seed),s=m.initial(),start=m.clock(),tick=ms=>m.setTime(start+ms*1000)
 const snapshots=[],passages=[],latency=[],source={},sink={},entry=[],attempts=[],builds=[],profiles=[],reasons={hp:0,time:0}
 const zeros=()=>Array(6).fill(0)
 const relicRng=stream(seed*20003+191),salvageRng=stream(seed*7057+343)
 const dailyLog=[],opening=wallet(s)
 const totals=ledger=>Object.values(ledger).reduce((v,row)=>row.map((x,i)=>x+v[i]),zeros())
 const cost=()=>['training','tuning','fusion','pilot','talent'].reduce((n,k)=>n+(sink[k]?.[0]??0),0)
 let before=opening,incoming=zeros(),outgoing=zeros(),awaySeconds=0,offered=0
 let parent
 const spend=(key,fn)=>{
  const a=wallet(s)
  const prior=parent,child=parent=zeros()
  const v=fn(),b=wallet(s)
  parent=prior
  for(let i=0;i<a.length;i++){
   assert(Number.isSafeInteger(b[i])&&b[i]>=0,key+' balance '+b)
   if(prior)prior[i]+=b[i]-a[i]
   const ledger=b[i]-a[i]-child[i]<0?sink:source
   const row=ledger[key]??=zeros()
   row[i]+=Math.abs(b[i]-a[i]-child[i])
  }
  return v
 }
 let next=0,online=0,failed=0,totalFights=0,slot=0,day=0,n=0
 const session=Math.floor(policy.minutes*60/policy.sessions),interval=86400/policy.sessions
 const invest=(daily=false)=>{
  extrasFor(m,s,policy,spend,daily,slot)
  if(!policy.noExtras)spend('tasks',()=>{m.claimGoals(s,'all');m.redeem(s,'collect')})
  extras({m,s,policy,day,slot,daily,spend})
  if(s.relicTickets>0)spend('relic',()=>{while(s.relicTickets>0)if(!m.drawRelics(s,1,()=>true,relicRng,m.clock()))break})
  if(next!==s.next){
   m.autoEquip(s,0)
   spend('fusion',()=>inventory(m,s,spend,salvageRng))
   next=s.next
  }
  spend('pilot',()=>{
   for(let j=0;j<5;j++)if(!m.train(s,0,'lv'))break
   for(let j=0;j<5;j++)if(!m.forgeWeapon(s,0))break
  })
  spend('tuning',()=>{
   const wallet=s.gold
   const worn=m.wornPieces(s).filter(Boolean).sort((a,b)=>a.lv-b.lv)
   for(let round=0;round<5&&s.gold>wallet*.40;round++){
    for(const g of worn)if(s.gold>wallet*.40)m.upgrade(s,g,g.lv+1)
   }
  })
  if(s.runs)spend('talent',()=>{for(let i=0;i<s.tree.length&&s.gold>500;i++)m.talent(s,i)})
  spend('training',()=>{
   const pool=Math.floor(s.gold*.93)
   const t=stats==='attack'?m.trainingPlan(s.up,0,m.affordableLevel(0,s.up[0],pool)-s.up[0]):m.recommendedTraining(s.up,pool)
   assert(t.price<=pool&&m.pay(s,t.price));s.up.splice(0,s.up.length,...t.levels)
  })
  m.refreshEquipment(s)
 }
 for(day=1;day<=days;day++){
  for(slot=0;slot<policy.sessions;slot++){
   let time=(day-1)*86400+slot*interval
   tick(time)
   if(day===1&&slot===0)s.run.last=m.clock()
   else{
    const preview=m.awayTime?.(s,m.clock())
    if(preview){awaySeconds+=preview.seconds;offered+=preview.actual}
    spend('away',()=>m.resume(s,m.clock()))
   }
   m.resetFight(s)
   invest(true)
   if(s.run.cleared===m.endStage&&s.run.best!==m.allStages)assert(m.travel(s.run,s.run.difficulty+1,1))
   const runs=Math.floor(policy.sorties/policy.sessions)+Number(slot<policy.sorties%policy.sessions)
   for(let j=0;j<runs;j++){
    const ix=seed*61+n++*59
    m.seed(ix*1337+777)
    const tone=style==='casual'||(ix%5===0||ix%5===2)?'casual':'touch'
    const report=spend('sortie',()=>sortie(m,s,ix,tone))
    report.tone=tone
    entry.push(report);time+=report.seconds;online+=report.seconds
    tick(time);invest()
   }
   const end=(day-1)*86400+slot*interval+(policy.lengths?.[slot]??session)
   if(time>end)throw Error('sortie exceeds session budget')
   let seconds=0
   m.seed(seed*7717+day*80021+slot*2573)
   spend('lobby',()=>{
    for(;time<end;time++){
     tick(time)
     if(s.run.cleared===m.endStage){
      if(s.run.best===m.allStages){m.advance(s,end-time);online+=end-time;time=end;break}
      m.travel(s.run,s.run.difficulty+1,1)
     }
     let lost=false
     for(let k=0;k<10;k++){
      const b=s.run.best
      if(trace&&!builds[b]){
       builds[b]=[m.status(s).power,m.wornLevels(s),sum(s.up),s.gold,m.level(s.run),m.goldPerMinute?.(s)]
      }
      const battle=trace?m.encounter(s):null
      const intel=battle?.stage.boss?m.bossIntel?.(s):0
      const idleIntel=battle?.stage.boss?m.idleIntel?.(s):0
      m.advance(s,.1,result=>{
       totalFights++
       if(result==='clear'){
        assert.equal(s.run.best,b+1,'not a single new frontier')
        passages[b]=time+(k+1)/10;latency[b]=online+(k+1)/10
        if(trace){
         const a=m.gearSpecs?.(s,s.run.pilot).auto
         builds[b].push(m.status(s).power,m.wornLevels(s),sum(s.up),s.gold,m.level(s.run),
          cost(),s.crew[0].lv,s.up[0],a?.attack,a?.hp,a?.armor,mean(m.wornPieces(s).filter(Boolean).map(g=>g.rank)),
          m.quote(s.up[0],1,0).price,m.goldPerMinute?.(s),s.run.seconds,
          battle?.elapsed??battle?.g.t,battle?.cuts,battle?.g.kills,s.armory.levels[s.run.pilot],s.up[1],s.up[9]??0,entry.length,battle?.timeLimit,intel,idleIntel)
         if(seed<=4&&style==='mixed'&&[29,149,299,599,899,1199,1499].includes(b))profiles.push(m.encode(s))
        }
       }else{
        failed++;lost=true;reasons[result]++
        if(trace)attempts[b]=(attempts[b]||0)+1
       }
      })
     }
     online++;seconds++
     if(seconds%180===0||lost&&seconds>=60){
      invest();seconds=0
     }
    }
   })
   tick(time);s.run.last=m.clock()
   invest()
  }
  const incomingTotal=totals(source),outgoingTotal=totals(sink),after=wallet(s)
  const gain=incomingTotal.map((v,i)=>v-incoming[i]),spent=outgoingTotal.map((v,i)=>v-outgoing[i])
  assert.deepEqual(after,before.map((n,i)=>n+gain[i]-spent[i]),style+' wallet day '+day)
  assert.equal(passages.length,s.run.best)
  dailyLog.push({day,best:s.run.best,gain,spent,after,online,awaySeconds,offered,failed,rounds:totalFights,
   pilot:s.crew[0].lv,train:sum(s.up),gear:m.wornLevels(s),rate:m.goldPerMinute?.(s),vault:sum(s.vault.map(v=>v.copies))})
  incoming=incomingTotal;outgoing=outgoingTotal;before=after
  if(daysShown.includes(day)||day===days){
   snapshots.push({day,best:s.run.best,power:m.rating(s),gold:s.gold,blue:s.alloy,red:s.core,train:sum(s.up),level:m.level(s.run),hero:s.crew[0].lv,weapon:s.armory.levels[0],gear:m.wornLevels(s),grade:+mean(m.wornPieces(s).filter(Boolean).map(g=>g.rank)).toFixed(2),failed,rounds:totalFights,online,runs:s.runs,wins:s.wins,cut:sum(entry.map(x=>x.cuts)),drops:s.next-1,vault:s.vault.reduce((n,v)=>n+v.copies,0),parts:s.armory.parts,at:m.goldPerMinute?.(s),levels:[...s.up]})
  }
 }
 if(style==='idle')assert.equal(s.runs,0)
 assert.equal(online,policy.minutes*60*days)
 return {style,seed,stats,days,opening,dailyLog,snapshots,passages,latency,attempts,source,sink,entry,builds,profiles,reasons}
}
