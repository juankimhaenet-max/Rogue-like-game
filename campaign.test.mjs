import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/meta';export * from './src/infrastructure/profileCodec';export * from './src/domain/campaign';export * from './src/domain/economy';export * from './src/application/expedition'",resolveDir:process.cwd()},external:["./render"],bundle:true,write:false,format:'cjs'})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports,s=m.migrate('{"gold":500,"version":3}')
assert.equal(s.gold,500)
assert.equal(m.rebirth(s.run),false)
s.run.last=1000
assert(m.resume(s,1000+86400000))
assert.equal(s.bag.length,168)
assert.equal(m.resume(s,1000+86400000),'')
assert.equal(m.resume(s,1000),'')
assert.equal(s.bag.length,168)
for(let i=0;i<300;i++)m.give(s,i%48,i%6)
s.bag[9].lock=true;s.load[1]=s.bag[9].uid
assert.deepEqual(m.migrate(m.encode(s)),s)
const rich=m.initial()
rich.run.xp=1e8;rich.up.fill(1500);rich.run.peak=9800
// The chapter 10 boss is now a gear check even at the account level cap.
for(let slot=0;slot<8;slot++){
 const g=m.give(rich,slot*6,5);g.lv=15;rich.load[slot]=g.uid
}
for(let i=0;i<60000&&rich.run.cleared<300;i++){
 m.advance(rich,.25)
 if(rich.run.cleared===239)assert.equal(m.rebirth(rich.run),false)
}
assert.equal(rich.run.best,300)
const xp=rich.run.xp
assert(m.rebirth(rich.run))
assert.equal(rich.run.cleared,0)
assert.equal(rich.run.best,300)
assert.equal(rich.run.xp,xp)
assert.equal(m.multiplier(rich.run),1.1)
for(const [i,best] of [0,75,300,600,1500].entries()){
 const p=m.initial()
 p.run.best=best
 m.gearDrop(p,true,()=>.6)
 assert.equal(p.bag[0].rank,i)
 const rolls=[0,.6,.6];m.gearDrop(p,true,()=>rolls.shift())
 assert.equal(p.bag[1].rank,Math.min(i+1,4));assert.equal(p.bag[1].lock,i<4)
}
for(let i=0;i<m.rules.fusion.length;i++){
 const x=m.initial();assert.equal(x.core,0);x.gold=m.fusionFee(i)
 const items=Array.from({length:m.rules.fusion[i]},(_,j)=>m.give(x,j%6,i))
 assert(m.consume(x,items));assert.equal(x.bag[0].rank,i+1)
}
console.log('300 sectors, offline cap, duplicate prevention, loot, merges and rebirth passed')
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(4500)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('dialog',d=>d.accept())
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
await p.waitForTimeout(1000)
await p.screenshot({path:'reports/story.png'})
await p.locator('[data-action=story]').tap()
await p.locator('[data-action=rebirth]').tap()
assert(await p.getByRole('button',{name:'1-1로 돌아가고 환생하기',exact:true}).isDisabled())
await p.getByRole('button',{name:'닫기',exact:true}).tap()
await p.locator('.town-dock').getByRole('button',{name:'스킬',exact:true}).tap()
assert.equal(await p.locator('.move-cell').count(),6)
await p.locator('.lobby-back').tap()
await p.setViewportSize({width:320,height:568})
await p.screenshot({path:'reports/story-small.png'})
assert(await p.locator('.home article').evaluate(a=>a.scrollHeight<=a.clientHeight+1))
const fixture=m.initial()
fixture.run.cleared=fixture.run.best=89
await p.setViewportSize({width:390,height:844})
await p.evaluate(profile=>localStorage.ag1=JSON.stringify(profile),fixture)
await p.reload()
await p.locator('.server').waitFor()
await p.screenshot({path:'reports/story-boss.png'})
fixture.run.cleared=fixture.run.best=239
fixture.run.xp=1e8
// A high account level by itself cannot force this boss after the economy rework.
fixture.up.fill(3000)
for(let slot=0;slot<8;slot++){
 const piece=m.give(fixture,slot*6,5);piece.lv=15;fixture.load[slot]=piece.uid
}
fixture.run.progress=.99;fixture.run.weapon=0
fixture.run.last=Date.now()-3600000
await p.evaluate(profile=>localStorage.ag1=JSON.stringify(profile),fixture)
await p.reload()
await p.locator('.city-run[data-area="8"]').waitFor({timeout:15000})
await p.locator('#cache-receipt .cache-primary').tap()
await p.locator('[data-action=story]').tap()
await p.getByText(/환생 가능/).tap({timeout:15000})
await p.getByRole('button',{name:'1-1로 돌아가고 환생하기',exact:true}).tap()
await p.locator('.decision [data-confirm]').tap()
const after=await p.evaluate(()=>JSON.parse(localStorage.ag1))
assert.equal(after.run.cycles,1);assert.equal(after.run.best,240)
assert.equal(after.run.cleared,0);assert(after.bag.length>=14)
assert.deepEqual(errors,[])
console.log('Story UI, level unlocks, 8th chapter unlock, offline and persisted rebirth passed')
}finally{await b.close()}
