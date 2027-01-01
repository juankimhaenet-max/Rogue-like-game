import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {daysShown,styles,variants} from './play.mjs'
import {projections} from './projection.mjs'

export const names={
 idle:'방치 중심',mixed:'직접 전투 병행',casual:'캐주얼',active:'적극 플레이',
 ad:'선택 광고',monthly:'멤버십',pass:'패스 플러스',package:'정비 패키지',
 short:'10분 자동',shortmixed:'10분 병행',shortmember:'10분 멤버십',unattended:'무료 수령 생략',
 hourone:'매일 1시간',hourtwo:'매일 2시간',hourfour:'매일 4시간',houreight:'매일 8시간'
}
export const labels={
 hunt:'빠른 사냥',calendar:'출석·주간',tasks:'목표·패스 회수',salvage:'장비 분해',fusion:'합성',pilot:'대원·고유 무기',tuning:'부위 강화',training:'자동 강화',
 sortie:'직접 전투',talent:'전투 특성',relic:'유물 뽑기',lobby:'자동 전투·첫 돌파',away:'방치 정산',tickets:'티켓 교환',recycle:'잉여 재료 환원',
 pass:'플러스 개방',starter:'스타터',ad:'선택 광고', 'shop-member':'멤버십','shop-growth':'정비 키트'
}
export const currencies=['골드','다이아','레드다이아','부위 스크롤','무기 부품','유물 티켓']
export const phases=[300,600,900,1200,1500]
export const checkpoints=[1,10,30,50,100,150,200,300,500,600,900,1000,1200,1500]
export const round=(n,d=2)=>Number.isFinite(n)?Number(n.toFixed(d)):null
const sum=xs=>xs.reduce((s,n)=>s+n,0)
export const avg=(a,fn=x=>x)=>a.length?sum(a.map(fn))/a.length:null
const ratio=(a,b)=>b?round(a/b,3):null
const prop=(a,p)=>a.length?round(100*a.filter(p).length/a.length,2):null
export function q(xs,part=.5){
 if(!xs.length)return null
 const a=xs.slice().sort((x,y)=>x-y)
 const ix=(a.length-1)*part,lo=Math.floor(ix)
 return a[lo]+(a[Math.ceil(ix)]-a[lo])*(ix-lo)
}
export const quant=(rows,fn,part=.5)=>round(q(rows.map(fn),part))
const mean=(rows,fn)=>round(avg(rows,fn))
const by=(rows,keys)=>Object.fromEntries(keys.map(k=>[k,rows.filter(r=>r.style===k).sort((x,y)=>x.seed-y.seed)]))
const read=(root,file)=>JSON.parse(readFileSync(join(root,file),'utf8'))
function readRuns(path,styles,days){
 const rows=readdirSync(path).filter(f=>/^[a-z]+-[0-9]+\.json$/.test(f)).map(f=>read(path,f))
 const groups=by(rows,styles)
 const seeds=groups[styles[0]].map(r=>r.seed)
 assert(seeds.length>0&&new Set(seeds).size===seeds.length,path)
 for(const [style,rr] of Object.entries(groups)){
  assert.deepEqual(rr.map(r=>r.seed),seeds,style+' paired cases')
  for(const r of rr){
   assert.equal(r.days,days);assert.equal(r.dailyLog.length,days)
   assert.equal(r.passages.length,r.dailyLog.at(-1).best)
   assert(!r.passages.some((n,i)=>!Number.isFinite(n)||n<=(r.passages[i-1]||0)))
   assert(!r.latency.some((n,i)=>!Number.isFinite(n)||n<=(r.latency[i-1]||0)))
   for(const [i,day] of r.dailyLog.entries()){
    assert.equal(day.day,i+1)
    const last=r.dailyLog[i-1]?.after??r.opening
    assert.deepEqual(day.after,day.gain.map((v,k)=>last[k]+v-day.spent[k]))
    assert(day.after.every(n=>Number.isSafeInteger(n)&&n>=0))
   }
  }
 }
 return groups
}
function phase(rows,stage){
 const hits=rows.filter(r=>r.passages.length>=stage)
 const wall=hits.map(r=>r.passages[stage-1]/86400)
 return {stage,count:hits.length,all:rows.length,days:round(avg(wall)),p10:round(q(wall,.1)),p50:round(q(wall)),p90:round(q(wall,.9)),last:wall.length?round(Math.max(...wall)):null,
  hours:mean(hits,r=>r.latency[stage-1]/3600),attempts:mean(hits,r=>sum(r.attempts.slice(0,stage).map(n=>n||0))),
  spent:mean(hits,r=>r.builds[stage-1]?.[11]),training:mean(hits,r=>r.builds[stage-1]?.[8]),tuned:mean(hits,r=>r.builds[stage-1]?.[7])}
}
function compare(reference,rr,stage){
 const paired=rr.map(r=>[reference.find(s=>s.seed===r.seed),r]).filter(([a])=>a)
 const hit=([r,t])=>r.passages.length>=stage&&t.passages.length>=stage
 const pairs=paired.filter(hit),base=avg(pairs,p=>p[0].passages[stage-1]),trial=avg(pairs,p=>p[1].passages[stage-1])
 return {stage,matched:pairs.length,total:paired.length,base:pairs.length?round(base/86400):null,trial:pairs.length?round(trial/86400):null,
  // Suppress incomplete comparisons rather than drop slower participants.
  speed:pairs.length===paired.length?ratio(base,trial):null,
  lead:pairs.length===paired.length?round((base-trial)/86400):null,
  faster:pairs.length===paired.length?prop(pairs,([a,b])=>a.passages[stage-1]>b.passages[stage-1]):null}
}
function battles(rows){
 const wins=rows.filter(r=>r.won)
 return {n:rows.length,wins:wins.length,win:prop(rows,r=>r.won),boss:quant(wins,r=>r.seconds-300),p90:quant(wins,r=>r.seconds-300,.9),
  relay:mean(rows,r=>r.cuts),timeOut:prop(rows,r=>r.timeout),empty:prop(rows,r=>r.cuts===0)}
}
function summary(rows){
 const {days,style}=rows[0]
 const curve=Array.from({length:days},(_,i)=>{
  const r=rows.map(v=>v.dailyLog[i]),front=r.map(x=>x.best)
  const total=field=>currencies.map((_,k)=>mean(r,y=>y[field][k]))
  return {day:i+1,best:round(avg(front)),low:round(q(front,.1)),p50:round(q(front)),high:round(q(front,.9)),min:Math.min(...front),max:Math.max(...front),
   gain:total('gain'),spent:total('spent'),after:total('after'),online:mean(r,y=>y.online/3600),away:mean(r,y=>y.awaySeconds/3600),
   failed:mean(r,y=>y.failed),train:mean(r,y=>y.train),gear:mean(r,y=>y.gear),rate:mean(r,y=>y.rate),vault:mean(r,y=>y.vault)}
 })
 const snaps=daysShown.filter(d=>d<=days).map(d=>{
  const s=rows.map(r=>r.snapshots.find(v=>v.day===d)),gains=rows.map(r=>sum(r.dailyLog.slice(0,d).map(day=>day.gain[0])))
  return {...curve[d-1],power:mean(s,v=>v.power),grade:mean(s,v=>v.grade),hero:mean(s,v=>v.hero),level:mean(s,v=>v.level),weapon:mean(s,v=>v.weapon),
   drops:mean(s,v=>v.drops),runs:mean(s,v=>v.runs),won:mean(s,v=>v.wins),earned:round(avg(gains)),perHour:round(avg(gains)/curve[d-1].online),
   per24:round(avg(gains)/d/24)}
 })
 const ledger=key=>Object.fromEntries([...new Set(rows.flatMap(r=>Object.keys(r[key])))].sort().map(id=>[id,currencies.map((_,i)=>mean(rows,r=>r[key][id]?.[i]??0))]))
 const runs=rows.flatMap(r=>r.entry)
 const bands=phases.map(to=>({to,...battles(runs.filter(y=>y.stage>to-300&&y.stage<=to))}))
 const streak=rows.map(r=>{
  let stopped=0,longest=0,prior=0
  for(const d of r.dailyLog){
   stopped=d.best===prior&&d.best<1500?stopped+1:0
   longest=Math.max(longest,stopped);prior=d.best
  }
  return longest
 })
 return {name:names[style],style,n:rows.length,days,policy:styles[style]??variants[style],curve,snaps,goals:phases.map(n=>phase(rows,n)),
  source:ledger('source'),sink:ledger('sink'),manual:battles(runs),bands,
  hp:mean(rows,r=>r.reasons.hp),timeout:mean(rows,r=>r.reasons.time),maxDaysNoProgress:Math.max(...streak),
  end:rows.map(r=>({seed:r.seed,stage:r.passages.length,days:r.passages[1499]?round(r.passages[1499]/86400):null,hours:r.latency[1499]?round(r.latency[1499]/3600):null}))}
}
function slice(rows,index){
 const r=rows.filter(y=>y.passages.length>index)
 const wall=y=>y.passages[index]-(y.passages[index-1]||0)
 const online=y=>y.latency[index]-(y.latency[index-1]||0)
 const value=k=>row=>row.builds[index][k]
 const debt=y=>y.builds[index][11]-(y.builds[index-1]?.[11]||0)
 const failures=y=>y.attempts[index]||0
 const median=k=>quant(r,value(k))
 return {n:r.length,seconds:mean(r,wall),p90:quant(r,wall,.9),online:mean(r,online),wait:mean(r,y=>wall(y)-online(y)),
  timeTotal:mean(r,y=>y.latency[index]),days:round(avg(r,y=>y.passages[index])/86400,4),
  failures:mean(r,failures),p90loss:quant(r,failures,.9),failPct:prop(r,y=>failures(y)>0),fight:mean(r,value(21)),
  gold:mean(r,debt),cumulative:mean(r,value(11)),enter:median(0),power:median(6),hp:median(15),attack:median(14),armor:median(16),
  level:median(10),hero:median(12),tuned:median(7),rank:median(17),lv:median(13),training:median(8),rate:median(19),
  next:median(18),minutes:quant(r,v=>v.builds[index][18]/v.builds[index][19]),
  intel:mean(r,value(29)),study:mean(r,value(30)),cuts:mean(r,value(22))}
}

function stageBalance(m,groups){
 const s=m.initial(),rows=[]
 assert.deepEqual([m.endStage,m.allStages],[300,1500])
 for(let n=1;n<=m.allStages;n++){
  s.run.difficulty=Math.floor((n-1)/m.endStage);s.run.best=n-1;s.run.cleared=(n-1)%m.endStage
  const a=m.sector(s.run),guide=m.routeSpecs(s.run),boss=a.boss
  const fight=new m.Encounter(s)
  const hp=fight.g.enemies[0].max
  assert.equal(hp,boss?m.bossMaxHp(a):Math.round(a.hpScale*(48+(a.chapter%3)*7)))
  const hit=boss?(10+a.chapter+Math.floor(a.part/10))*a.bossDamage:(5+a.chapter)*a.monsterDamage
  const rate=m.minuteRate(n),hour=m.timeGold(m.milliMinute(n),Math.round(m.income.awayRate*3600))
  const first=m.firstPrize(s,a)
  const r=m.gradeTarget(n-1),lv=m.recommendedLevel(n-1)
  const step=Math.min(lv+1,m.balance.gearCaps.at(-1)),changes={}
  const curr=m.price(lv),next=m.price(step)
  for(const k of ['gold','alloy','scrolls'])changes[k]=next[k]-curr[k]
  const idle=slice(groups.idle,n-1),mixed=slice(groups.mixed,n-1)
  assert.equal(idle.n,groups.idle.length,'idle is right censored at '+n)
  assert.equal(mixed.n,groups.mixed.length,'mixed is right censored at '+n)
  rows.push({n,name:guide.stage,area:a.story[0],boss,hp,hit:round(hit),required:guide.required,pieces:m.grades[r],rank:r,lv,
   nextNeedsFusion:step>m.balance.gearCaps[r],base:rate,hour,bonus:first.gold,exp:first.xp,changes,
   gearMinutes:round(changes.gold/idle.rate),idleDrops:m.dropWeights(n-1).map(t=>round(t*100,4)),manualDrops:m.dropWeights(n-1,true).map(t=>round(t*100,4)),idle,mixed})
 }
 return rows
}
function pairedControls(data){
 const {auto,manual}=data
 assert.equal(auto.length,1344);assert.equal(manual.length,360)
 const outcomes=[]
 for(const stage of [30,150,300,600,900,1200,1500]){
  const at=auto.filter(v=>v.stage===stage)
  const evaluate=arr=>({wins:arr.filter(v=>v.won).length,n:arr.length,rate:mean(arr,x=>x.rate)})
  outcomes.push({stage,...Object.fromEntries(['base','cuts','learn','both'].map(key=>[key,evaluate(at.filter(x=>x.assist===key))])),
    heroes:[0,1,2].map(k=>evaluate(at.filter(x=>x.assist==='base'&&x.hero===k)))})
 }
 const setups=[300,900,1500].map(stage=>{
  const at=manual.filter(v=>v.stage===stage)
  const byKey=(build,hero=0)=>battles(at.filter(x=>x.build===build&&x.hero===hero))
  return {stage,heroes:[0,1,2].map(h=>byKey('full',h)),bare:byKey('bare'),noRelics:byKey('noRelics')}
 })
 return {outcomes,setups}
}
export function calculate(m,root){
 const sets={
  main:readRuns(join(root,'main'),Object.keys(styles),90),
  old:readRuns(join(root,'old'),['idle','mixed'],14),
  attack:readRuns(join(root,'attack'),['idle','mixed'],30),
  hours:readRuns(join(root,'hours'),['hourone','hourtwo','hourfour','houreight'],30),
  short:readRuns(join(root,'short'),['short','shortmixed','shortmember','unattended'],180),
  tail:readRuns(join(root,'tail'),['idle','mixed'],540)
 }
 const stages=stageBalance(m,sets.main)
 const endgame=lateStudy(m,sets.tail)
 const matchedAttack={},highestStat=Math.max(...Object.values(sets.main).flatMap(rr=>rr.map(y=>Math.max(...y.snapshots.at(-1).levels))))
 let checkedOverlap=0
 for(const style of ['idle','mixed']){
  const main=sets.main[style]
  for(const long of sets.tail[style]){
   const y=main.find(v=>v.seed===long.seed)
   if(!y)continue
   assert.deepEqual(long.dailyLog.slice(0,90),y.dailyLog,style+' #'+long.seed+' first 90 days')
   checkedOverlap++
  }
  const matched=sets.attack[style].map(a=>main.find(y=>y.seed===a.seed)).filter(Boolean)
  matchedAttack[style]=mean(matched,y=>y.dailyLog[29].best)
 }
 for(const [i,s] of stages.entries()){
  assert(s.base>(i?stages[i-1].base:m.income.start))
  assert(s.hour>(i?stages[i-1].hour:0))
  assert(s.idle.gold>=0&&s.mixed.gold>=0)
 }
 const report={stages,endgame,matchedAttack,highestStat,checkedOverlap,virtual:projections(m),config:m.economy,training:m.training.map(v=>v.name),migration:read(root,'migration.json'),
  control:pairedControls(read(root,'main/controls.json')),cases:0,days:0,rounds:0,runs:0,comparisons:{},walls:{}}
 for(const [group,rr] of Object.entries(sets)){
  report[group]={}
  for(const [style,rows] of Object.entries(rr)){
   assert(rows.every(y=>(group==='attack')===(y.stats==='attack')))
   report.cases+=rows.length;report.days+=sum(rows.map(r=>r.days))
   report.runs+=sum(rows.map(r=>r.entry.length))
   report.rounds+=sum(rows.map(r=>r.dailyLog.at(-1).rounds))
   report[group][style]=summary(rows)
  }
 }
 for(const [k,group] of Object.entries({...sets.main,...sets.hours})){
  if(k==='idle'||k==='casual'||k==='active')continue
  const ref=k==='mixed'?sets.main.idle:sets.main.mixed
  report.comparisons[k]=phases.map(t=>compare(ref,group,t))
 }
 for(const key of ['idle','mixed']){
  const top=stages.filter(y=>y.boss).sort((a,b)=>b[key].seconds-a[key].seconds).slice(0,10)
  report.walls[key]=top.map(y=>({name:y.name,n:y.n,...y[key]}))
 }
 return {report,sets}
}

// Replay the voluntary cosmetic sink against observed daily closing balances.
// The underlying 540-day runs never spend this gold automatically.
function lateStudy(m,groups){
 const maxTrain=sum(m.statRules.max),reserve=m.restorationPrice
 const out={cap:maxTrain,price:reserve,finalAttack:m.quote(m.statCap(0)-1,1).price,
  allGold:sum(m.statRules.max.map((end,i)=>m.quote(0,end,i).price)),groups:{}}
 for(const [key,rr] of Object.entries(groups)){
  const rows=rr.map(r=>{
   const cap=r.dailyLog.find(v=>v.train===maxTrain)?.day??null
   const equipment=r.dailyLog.find(v=>v.gear===360)?.day??null
   const t=m.initial()
   t.run.best=m.allStages;t.up=m.statRules.max.slice()
   const gold=r.dailyLog.at(-1).after[0]
   let used=0
   for(const v of r.dailyLog){
    if(v.best!==m.allStages||v.train!==maxTrain||v.gear!==360)continue
    t.gold=v.after[0]-used
    assert(t.gold>=0)
    const n=Math.min(m.growthRules.restoration.batchMax,Math.max(0,Math.floor(t.gold/reserve)-1))
    if(n){
     const quote=m.restorationQuote(t,n)
     const paid=m.restoreDistrict(t,quote,()=>true)
     assert(paid&&paid.price===n*reserve)
     used+=paid.price
    }
   }
   assert.equal(used,t.growth.restored*reserve)
   return {seed:r.seed,cap,equipment,gold,rebuilt:t.growth.restored,left:gold-used}
  })
  const at=rows.filter(x=>x.cap),tuned=rows.filter(x=>x.equipment)
  out.groups[key]={n:rr.length,completed:at.length,days:mean(at,r=>r.cap),p90:quant(at,r=>r.cap,.9),equipmentCount:tuned.length,equipment:mean(tuned,r=>r.equipment),
   meanBalance:mean(rows,r=>r.gold),remaining:mean(rows,r=>r.left),districts:mean(rows,r=>r.rebuilt),rows}
 }
 return out
}
