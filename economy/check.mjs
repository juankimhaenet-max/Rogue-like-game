// This suite exercises shipped modules, with a monotonic fake clock and an
// in-memory account only. It never reads player storage or production APIs.
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {bundle,engine,stream} from './engine.mjs'
import {simulate} from './play.mjs'
import serverTime from '../api/time.js'

const code=await bundle(),m=engine(code),ok=()=>true,cancel=()=>false
const clone=s=>m.migrate(m.encode(s)),total=v=>v.reduce((a,b)=>a+b,0)
const fresh=(best=0)=>{
 const s=m.initial()
 s.run.best=best
 s.run.difficulty=Math.min(m.difficulties.length-1,Math.floor(best/m.endStage))
 s.run.cleared=best-s.run.difficulty*m.endStage
 m.unlockTraining(s.up,best)
 return s
}
let checks=0
const test=async(name,fn)=>{
 const t=performance.now()
 await fn()
 console.log('OK',++checks,name,Math.round(performance.now()-t)+'ms')
}
await test('1500 playable stages, advisory ratings and non-decreasing loot',()=>{
 const last=[0,0]
 for(let n=1;n<=m.allStages;n++){
  const s=fresh(n-1),stage=m.sector(s.run),here=m.routeSpecs(s.run)
  assert.equal(stage.n+(stage.difficultyIndex*m.endStage),n)
  assert(here.required>=500&&Number.isSafeInteger(here.required))
  assert(m.minuteRate(n)>m.minuteRate(n-1))
  assert(Number.isSafeInteger(m.firstPrize(s,stage).gold))
  assert.equal(m.firstPrize(s,stage).red,Number(stage.boss))
  const hp=m.bossMaxHp(stage)
  assert(Number.isSafeInteger(hp)&&hp>0)
  assert(m.gradeTarget(n)>=m.gradeTarget(n-1))
  assert(m.recommendedLevel(n)>=m.recommendedLevel(n-1))
  for(const j of [0,1]){
   const w=m.dropWeights(n-1,!!j)
   assert(Math.abs(total(w)-1)<1e-9&&w.every(p=>p>=0&&p<=1))
   const avg=total(w.map((p,i)=>p*i))
   assert(avg>=last[j]-1e-9)
   last[j]=avg
   for(const q of [0,.25,.5,.999999999,1]){
    const r=m.rollGrade(n-1,!!j,q)
    assert(w[r]>0&&r<m.mythicRank)
   }
  }
  assert(last[1]>=last[0]-1e-9)
  if(n%30===0){
   assert(m.canEnter(s.run,s.run.difficulty,stage.n))
   assert(m.recordOutage(s.run,m.targetFor(s.run),3,'barrier'))
   assert(m.routeSpecs(s.run).required<here.required)
   const f=m.encounter(s)
   assert.equal(f.g.enemies[0].max,m.reducedHp(hp,3))
  }
 }
 for(const [id,p] of [[0,1e-6],[8,1e-6],[9,.03],[10,.03]]){
  assert.equal(m.mythicRoll(9799,id,()=>0),undefined)
  assert.equal(m.mythicRoll(9800,id,()=>p),undefined)
  assert.notEqual(m.mythicRoll(9800,id,()=>p-1e-12),undefined)
 }
})
await test('all '+total(m.statRules.max)+' price steps, caps, max and recommendations',()=>{
 let cumulative=0
 for(const [i,cap] of m.statRules.max.entries()){
  let gold=0,last=0
  for(let k=0;k<cap;k++){
   const q=m.quote(k,1,i)
   assert(q.n===1&&q.price>=last&&q.price>0)
   assert(m.bonus(i,k+1)>m.bonus(i,k))
   last=q.price;gold+=last
   assert.equal(gold,m.quote(0,k+1,i).price)
   if(i<6&&k<3000)assert.equal(last,m.training[i].price+Math.floor(k/m.training[i].stepEvery))
   if(k%99===0){
    assert.equal(m.affordableLevel(i,0,gold-1),k)
    assert.equal(m.affordableLevel(i,0,gold),k+1)
    const max=m.previewTraining(i,0,gold,'max')
    assert(max.ready&&max.after===k+1&&max.price===gold)
    assert(m.previewTraining(i,k,gold,'next').after>k)
   }
  }
  assert.equal(m.quote(cap,1,i).n,0)
  assert.equal(m.quote(0,1e12,i).price,gold)
  cumulative+=gold
 }
 assert(Number.isSafeInteger(cumulative))
 assert.deepEqual(m.recommendedTraining(Array(10).fill(0),cumulative).levels,m.statRules.max)
 const rnd=stream(812)
 for(let j=0;j<2000;j++){
  const up=m.statRules.max.map(cap=>Math.floor(rnd()*cap)),gold=Math.floor(rnd()**4*cumulative)
  const plan=m.recommendedTraining(up,gold)
  assert.equal(plan.price,total(plan.levels.map((v,i)=>m.quote(up[i],v-up[i],i).price)))
  assert(plan.price<=gold)
  assert(plan.levels.every((v,i)=>v>=up[i]&&(v===m.statCap(i)||m.quote(v,1,i).price>gold-plan.price)))
 }
 assert.equal(m.recommendedTraining(Array(6).fill(0),9).levels.filter(Boolean).length,3)
 const s=fresh()
 for(const bad of [-1,.5,Infinity,NaN,Number.MAX_SAFE_INTEGER+1])assert(!m.pay(s,bad))
 assert.throws(()=>m.sumSafe(Number.MAX_SAFE_INTEGER,1))
 assert.equal(m.amountLabel(10n**20n),'1해')
 assert.equal(m.amountLabel(10n**15n,'global'),'1aa')
 assert.equal(m.compactAmount(19999),'1.9만')
})
await test('slot spend and exact refunds, dismantling, single and batch fusion',()=>{
 const s=fresh(750),slot=0,piece=m.give(s,0,m.maxRank),last=m.price(45)
 const spare=m.give(s,1,0)
 s.gold=last.gold;s.alloy=last.alloy;s.smith.scrolls[slot]=last.scrolls
 assert(!m.upgrade(s,piece,2))
 for(let lv=1;lv<=45;lv++){
  const cost=m.upgradeCost(piece,lv),gold=s.gold,blue=s.alloy,n=s.smith.scrolls[0]
  assert(m.upgrade(s,piece,lv))
  assert.equal(s.gold,gold-cost.gold);assert.equal(s.alloy,blue-cost.alloy)
  assert.equal(s.smith.scrolls[0],n-cost.scrolls)
  assert.equal(spare.lv,lv)
  assert(!m.upgrade(s,piece,lv))
 }
 assert.deepEqual([s.gold,s.alloy,s.smith.scrolls[slot]],[0,0,0])
 assert(!m.upgrade(s,piece,46));assert(m.upgrade(s,piece,0));assert(!m.upgrade(s,piece,0))
 assert.deepEqual([s.gold,s.alloy,s.smith.scrolls[slot]],[last.gold,last.alloy,last.scrolls])
 for(let id=1;id<m.slots.length;id++){
  const piece=m.give(s,m.regular[0][id],8)
  s.smith.scrolls[id]=last.scrolls
  for(let level=1;level<=45;level++)assert(m.upgrade(s,piece,level))
  assert.deepEqual(m.refundFor(s,id),last)
  assert(m.upgrade(s,piece,0))
  assert.deepEqual([s.gold,s.alloy,s.smith.scrolls[id]],[last.gold,last.alloy,last.scrolls])
 }
 const credited=s.growth.missions.growth
 assert(m.upgrade(s,piece,1));assert.equal(s.growth.missions.growth,credited)
 assert(!m.dismantle(s,[spare,spare]));spare.lock=true
 assert(!m.dismantle(s,[spare]));spare.lock=false
 assert(m.dismantle(s,[spare]));assert(!m.dismantle(s,[spare]))
 const b=fresh()
 const a=m.give(b,0,4),c=m.give(b,1,4)
 b.load[0]=a.uid;b.gold=m.fusionFee(4)-1
 const plan=m.planSet(b,0,5)
 assert(!m.fuseOne(b,[a,c]));assert(!m.applySet(b,plan));assert.equal(b.bag.length,2)
 b.gold++;assert(m.applySet(b,plan));assert.equal(a.rank,5);assert.equal(b.gold,0)
 assert.equal(b.load[0],a.uid);assert(!m.applySet(b,plan));assert(!m.fuseOne(b,[a,c]))
 assert.equal(b.growth.missions.fusion,1)
 const q=fresh()
 q.smith.scrolls.fill(999999);q.armory.parts=120000;q.alloy=500000
 const sale=m.recycleQuote(q)
 assert(sale.gold>0&&sale.minutes<=1440)
 assert(m.recycle(q,sale,ok));assert(!m.recycle(q,sale,ok));assert.equal(q.gold,sale.gold)
 assert(q.smith.scrolls.every(n=>n>=last.scrolls)&&q.alloy>=last.alloy*q.smith.levels.length)
})


await test('offline caps, elapsed time, partial credits, replay and rollback',()=>{
 const start=m.clock(),s=fresh(456)
 s.run.last=start
 const prev=structuredClone(s)
 assert.equal(m.resume(s,start-120000),'')
 assert.deepEqual(prev,s)
 const report=[]
 assert(m.resume(s,start+24*3600000,r=>report.push(r)))
 assert.equal(report[0].cap,12);assert.equal(report[0].seconds,30240)
 assert.equal(s.gold,m.timeValue(prev,30240))
 assert.equal(s.run.best,456);assert.equal(s.run.cleared,156)
 assert.equal(s.bag.length,168)
 const last=m.encode(s)
 assert.equal(m.resume(s,start+24*3600000),'');assert.equal(m.encode(s),last)
 const reloaded=m.migrate(last)
 assert.equal(m.resume(reloaded,start+24*3600000),'')
 assert.equal(reloaded.gold,s.gold);assert.equal(reloaded.bag.length,s.bag.length)
 const gap=fresh(100);gap.run.last=start;gap.growth.freezeMs=60000
 m.resume(gap,start+3600000)
 assert.equal(gap.run.seconds,2478)
 const a=fresh(137),b=fresh(137)
 for(let k=0;k<7500;k++)m.accrue(a,.1)
 m.accrue(b,750)
 for(const key of ['gold','core','alloy','next'])assert.equal(a[key],b[key])
 for(const k of ['goldCarry','xp'])assert.equal(a.run[k],b.run[k])
 for(const method of ['quick','red']){
  const r=fresh(1200);r.core=999
  const card=m.huntCard(r,method),preview=m.minutesValue(r,card.minutes)
  const before=m.encode(r)
  assert(!m.hunt(r,method,cancel))
  assert.equal(m.encode(r),before)
  assert.throws(()=>m.hunt(r,method,()=>{throw Error('quota')}))
  assert.equal(m.encode(r),before)
  const reward=m.hunt(r,method,()=>{assert(!m.hunt(r,method,ok));return true},start,card.left)
  assert.equal(reward.gold,preview.gold)
  assert.equal(reward.items,preview.items)
  assert(!m.hunt(r,method,ok,start,card.left))
  assert.equal(r.core,999-card.price+reward.red)
  assert.equal(r.run.best,1200)
 }
})
await test('KST daily, Monday weekly, calendar and membership expiry',()=>{
 const epoch=m.clock(),s=fresh(91)
 assert.equal(m.dayKey(),'2027-01-04')
 const zero=m.startDay(m.dayIndex())
 assert.equal(zero,Date.UTC(2027,0,3,15))
 assert.equal(m.weekIndex(zero-1)+1,m.weekIndex(zero))
 assert.equal(m.calendar(s).count,1)
 const before=m.encode(s)
 assert(!m.collectCalendar(s,cancel))
 assert.equal(before,m.encode(s))
 assert(m.collectCalendar(s,ok));assert(!m.collectCalendar(s,ok))
 assert(!m.collectCalendar(s,ok,zero-1))
 for(const row of m.growthRules.weekly)m.track(s,row.key,row.target)
 assert.equal(m.calendar(s).count,4)
 assert.equal(m.collectCalendar(s,ok).length,4)
 assert(!m.collectCalendar(clone(s),ok))
 const tickets=s.relicTickets
 for(let k=1;k<=6;k++)assert(m.collectCalendar(s,ok,zero+k*m.dayMs))
 assert.equal(s.relicTickets,tickets+1)
 assert(m.rollover(s,zero+7*m.dayMs))
 assert(!s.growth.missions.done.length)
 assert(!m.rollover(s,zero))
 const a=fresh()
 const offer=m.serviceQuote(a,'member')
 assert(m.grantService(a,offer,ok));assert(!m.grantService(a,offer,ok))
 assert.equal(a.core,m.growthRules.member.dailyRed)
 assert.equal(m.dailyHunts(a),2)
 for(let d=0;d<30;d++)assert(m.collectCalendar(a,ok,epoch+d*m.dayMs))
 const days=30
 assert.equal(a.core,days*(m.growthRules.member.dailyRed+m.growthRules.daily.red))
 const end=m.startDay(a.growth.subEnd)
 assert.equal(m.maxHours(a,end-1),16)
 assert.equal(m.maxHours(a,end),12)
 assert.equal(m.dailyHunts(a,end),1)
 a.run.last=end-14*3600000
 assert.equal(m.awayTime(a,end+8*3600000).cap,14)
 assert.equal(m.awayTime(a,end+8*3600000).seconds,14*3600*.7)
 m.setTime(epoch)
})
await test('mock authorization, changed quotes, duplicate calls, optional ads, linked accounts',async()=>{
 const at=m.clock()
 for(const best of [0,249,900,1500]){
  for(const id of ['hour1','hour2','hour4','hour8','growth']){
   const s=fresh(best),q=m.serviceQuote(s,id),base=m.encode(s)
   assert.equal(q.gold,m.timeValue(s,q.minutes*60))
   assert(!m.grantService(s,{...q,gold:q.gold+1},ok))
   assert(!await m.authorize(s,q,ok,async()=>'cancelled'))
   assert(!await m.authorize(s,q,cancel))
   assert.equal(m.encode(s),base)
   const results=await Promise.all([m.authorize(s,q,ok),m.authorize(s,q,ok)])
   assert.equal(results.filter(Boolean).length,1)
   assert.equal(q.gold,s.gold);assert.equal(q.items,s.bag.length)
   assert.equal(q.xp,s.run.xp);assert.equal(q.blue,s.alloy);assert.equal(q.red,s.core)
   assert.equal(q.scrolls,total(s.smith.scrolls));assert.equal(q.parts,s.armory.parts)
   assert.equal(q.tickets,s.relicTickets);assert.equal(s.run.best,best)
   assert(!m.grantService(clone(s),q,ok))
   assert(m.serviceQuote(s,id,at+m.dayMs).reason===(id==='growth'?'이번 주 완료':''))
  }
 }
 const a=fresh(),q=m.serviceQuote(a,'hour1')
 assert(!await m.authorize(a,q,ok,async()=>{a.run.best++;return 'approved'}))
 assert.equal(a.gold,0);assert.equal(a.bag.length,0)
 const orig=m.encode(a)
 for(const ad of [async()=>'cancelled',async()=>'unavailable',async()=>{throw Error('load')}])
  assert.equal(typeof await m.optionalAd(a,ad,ok),'string')
 assert.equal(typeof await m.optionalAd(a,async()=>'finished',cancel),'string')
 assert.equal(m.encode(a),orig)
 const two=await Promise.all([m.optionalAd(a,async()=>'finished',ok),m.optionalAd(a,async()=>'finished',ok)])
 assert.equal(two.filter(x=>typeof x!=='string').length,1)
 assert.equal(a.growth.today.ad,1);assert(a.growth.lab)
 const b=fresh()
 assert(m.grantService(b,m.serviceQuote(b,'skip'),ok))
 let calls=0
 await m.optionalAd(b,async()=>{calls++;return 'finished'},ok)
 assert.equal(calls,0);assert.equal(b.growth.today.ad,1)
 const u=fresh();u.core=2000
 m.linkShop(true)
 try{
  for(const id of ['starter','pass','ticket-cash-1','cash-red','style-ink'])assert(m.redeem(u,id))
  assert(!m.finishMockAd(u,ok))
  const prior=u.core,tickets=u.relicTickets
  assert(m.redeem(u,'ticket-red-10'))
  assert.equal(u.relicTickets,tickets+10);assert.equal(u.core,prior-2000)
  assert(m.grantService(u,m.serviceQuote(u,'growth'),ok))
  assert(m.grantService(u,m.serviceQuote(u,'skip'),ok))
  assert.equal(typeof await m.optionalAd(u,async()=>{calls++;return 'finished'},ok),'object')
  assert.equal(calls,0)
  assert(!u.growth.lab)
  assert(m.hunt(u,'quick',ok))
 }finally{m.linkShop(false)}
})


await test('aggregate short absences, retain the fractional credit and stop clock replay',()=>{
 const start=m.clock()
 let s=fresh(5)
 s.run.last=start
 for(let i=1;i<=9;i++){m.resume(s,start+i*1000);s=clone(s)}
 assert.equal(s.run.seconds,6)
 assert.equal(s.growth.carry,300000)
 m.resume(s,start+9*1000)
 assert.equal(s.run.seconds,6)
 const old=fresh(5);old.run.last=start
 m.resume(old,start+9000)
 assert.deepEqual([s.gold,s.run.seconds,s.growth.carry],[old.gold,old.run.seconds,old.growth.carry])
})

await test('API no-store, hosted offline freeze, clock request deduplication and opt-in mock isolation',async()=>{
 const headers={},res={setHeader:(k,v)=>headers[k]=v,status(c){this.code=c;return this},end(){},json(j){this.body=j}}
 serverTime({method:'POST'},res);assert.equal(res.code,405)
 serverTime({method:'GET'},res)
 assert.equal(res.code,200);assert.match(headers['Cache-Control'],/no-store/);assert(Number.isSafeInteger(res.body.now))
 const mod={exports:{}}
 let ms=100,now=0,requests=0
 const fetchTime=async(uri,init)=>{
  assert.equal(uri,'/api/time');assert.equal(init.cache,'no-store');requests++
  return {ok:true,json:async()=>({now})}
 }
 new Function('module','require','location','fetch','performance',code)(mod,()=>({}),{hostname:'game.invalid',protocol:'https:'},fetchTime,{now:()=>ms})
 const a=mod.exports,s=a.initial()
 assert.equal(a.mockEnabled(),false);assert.equal(a.gameTime(),0)
 assert.equal(await a.syncGameTime(),false)
 assert.equal(a.rewardFor(s,'cash-red').red,2000)
 assert.equal(a.rewardFor(s,'supplies'),undefined)
 assert.equal(a.resume(s,a.gameTime()),'')
 assert.equal(s.growth.visits,0)
 now=m.clock()
 assert.deepEqual(await Promise.all([a.syncGameTime(),a.syncGameTime()]),[true,true])
 assert.equal(requests,2);assert.equal(a.gameTime(),now)
 ms+=2700;assert.equal(a.gameTime(),now+2700)
 now-=5000;await a.syncGameTime();assert.equal(a.gameTime(),now+7700)
})

await test('frontier acceleration cannot multiply income or consume charge on replay',()=>{
 const s=fresh(),start=m.clock()
 s.run.rush=120;s.run.last=start
 m.resume(s,start+3600000)
 assert.equal(s.run.rush,120);assert.equal(s.run.best,0)
 const other=clone(s);other.run.rush=0
 const fight=m.encounter(s),normal=m.encounter(other)
 for(let i=0;i<5;i++){m.advance(s,.1);m.advance(other,.1)}
 assert(Math.abs(s.run.rush-119)<1e-6)
 assert(Math.abs(fight.g.t-normal.g.t*3)<.06)
 assert.equal(s.run.seconds,other.run.seconds);assert.equal(s.gold,other.gold)
 const r=fresh(240);r.run.rush=120
 const perMinute=m.goldPerMinute(r),gold=r.gold
 assert(m.rebirth(r.run))
 assert.equal(m.goldPerMinute(r),perMinute)
 for(let i=0;i<10;i++)m.advance(r,.1)
 assert.equal(r.run.rush,120);assert.equal(r.gold,gold)
 // A pure prize preview is non-zero. Only the actual clear may credit it.
 for(let i=0;i<200&&!r.run.cleared;i++)m.advance(r,.1)
 assert.equal(r.run.cleared,1)
 assert.equal(r.gold,gold+m.timeValue(r,Math.floor(r.run.seconds/10)*10))
 assert.equal(r.run.best,240);assert.equal(r.run.rush,120)
})

await test('manual interruption and victory never cash out twice, and upgrades remain lobby-only',()=>{
 for(const [sec,won] of [[1,false],[29,false],[30,false],[301,false],[539,false],[420,true],[540,true]]){
  const s=fresh(60),g=new m.Game(s.up,()=>{},0,0,s)
  g.t=sec;g.won=won;g.sortieId='1-abc';g.kills=15
  const expected=m.boostCredit(won?540:Math.min(sec,300),0,won)
  const paid=m.settleSortie(s,g);assert(paid)
  assert.equal(paid.gains.boost,expected)
  const saved=m.encode(s)
  assert(!m.settleSortie(s,g));assert(!m.recoverRun(s));assert.equal(m.encode(s),saved)
  if(!won){
   const t=fresh(60)
   assert(m.rememberRun(t,g))
   const x=clone(t)
   assert.equal(m.recoverRun(x).gains.boost,expected)
   assert(!m.settleSortie(x,g));assert(!m.recoverRun(clone(x)))
  }
 }
 const s=fresh(60),base=new m.Game(s.up,()=>{},0,0,s)
 s.up.fill(3000);s.run.rush=3599
 const g=new m.Game(s.up,()=>{},0,0,s)
 assert.equal(base.max,g.max);assert.deepEqual(base.upgrades,g.upgrades)
 g.t=150
 assert.equal(m.settleSortie(s,g).gains.boost,1)
 assert.equal(s.run.rush,3600)
})
await test('matching seed reproduces progress, encounter times, rewards and all six ledgers',()=>{
 const params={style:'mixed',seed:8,days:1,trace:true}
 const a=simulate(code,params)
 assert.deepEqual(a,simulate(code,params));assert(a.entry.length&&a.builds.length>0)
})
await test('pass preview and payout agree at all milestones, with archived receipt values',()=>{
 for(const best of [5,300,900,1500]){
  const s=fresh(best)
  s.seconds=2400;s.best=540;s.wins=1
  const preview=m.passPreview(s)
  assert(m.redeem(s,'pass'))
  const plus={gold:0,red:0,blue:0}
  for(let i=0;i<m.passSteps.length;i++){
   const step=m.passSteps[i],id='track-'+i+'-plus'
   const row=m.redeem(s,id)
   if(!row){assert(step.stat==='stage'&&s.run.best<step.target);continue}
   assert.equal(row.gold,m.timeValue(s,step.plusMinutes*60))
   for(const key in plus)plus[key]+=row[key]
   assert(!m.redeem(s,id));assert.equal(m.recordedValue(s.beta.history[0]).red,row.red)
  }
  assert.deepEqual(preview.earned,plus)
  if(best===1500)assert.deepEqual(preview.total,plus)
  const copy=clone(s);assert.deepEqual(copy.beta.history,s.beta.history)
  assert.equal(m.recordedValue({id:'track-9-plus',at:0}).red,8)
 }
})
await test('boss study only during real absences, bounded, no phantom victory or extra attempts',()=>{
 const start=m.clock()
 const sleep=(s,h)=>{
  if(!s.run.last)s.run.last=start
  const time=s.run.last+h*3600000
  m.resume(s,time);m.resume(s,time)
 }
 const s=fresh(4)
 sleep(s,8);assert.equal(m.bossIntel(s),0)
 s.growth.failures=5
 m.accrue(s,14400);assert.equal(m.idleIntel(s),0)
 sleep(s,1);assert.equal(m.idleIntel(s),0)
 sleep(s,1);assert.equal(m.idleIntel(s),1)
 sleep(s,24);assert.equal(m.idleIntel(s),7)
 sleep(s,8);assert.equal(m.idleIntel(s),8)
 assert.equal(m.bossIntel(s),9);assert.equal(s.growth.failures,5)
 assert.equal(s.run.best,4);assert.equal(m.idleIntel(clone(s)),8)
 s.up.fill(500)
 for(let tick=0;tick<400&&s.run.best===4;tick++)m.advance(s,.1)
 assert.equal(s.run.best,5);assert.equal(m.bossIntel(s),0)
 const replay=fresh(9);replay.run.cleared=4;replay.growth.failures=100
 sleep(replay,12);assert.equal(m.idleIntel(replay),0)
})
await test('restoration optional post-cap spending, exact cost, gifts and rollback',()=>{
 const s=clone(fresh(m.allStages))
 const cost=m.restorationPrice
 s.gold=cost*21
 assert.equal(m.restorationQuote(s,1),undefined)
 s.up=m.training.map((_,k)=>m.statCap(k))
 s.run.best--;assert(!m.restorationQuote(s,1));s.run.best++
 for(const bad of [-1,0,1.9,11,Infinity])assert(!m.restorationQuote(s,bad))
 const token=m.restorationQuote(s,10)
 assert(token&&token.price===cost*10&&token.gifts.length===3)
 const raw=m.encode(s)
 assert(!m.restoreDistrict(s,token,cancel));assert.equal(m.encode(s),raw)
 assert(!m.restoreDistrict(s,{...token,price:0},ok))
 const power=m.status(s).power
 assert(m.restoreDistrict(s,token,ok));assert(!m.restoreDistrict(s,token,ok))
 const copy=clone(s)
 assert.equal(copy.growth.restored,10)
 assert.equal(s.gold,cost*11);assert.equal(copy.growth.lab,false)
 assert.equal(m.status(copy).power,power)
 assert(m.looks.every((v,h)=>m.frameReady(copy,h+1)&&copy.beta.claims.includes(v.id)))
 assert.equal(copy.beta.history.length,0)
 assert(m.restoreDistrict(copy,m.restorationQuote(copy,10),ok))
 assert.equal(copy.beta.claims.length,3)
 assert(!m.restoreDistrict(copy,m.restorationQuote(copy,2),ok))
})
console.log(checks,'economy integration groups passed')
