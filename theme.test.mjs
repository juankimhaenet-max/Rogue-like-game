import {navigate} from './test-nav.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(3500)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.evaluate(()=>localStorage.ag1=JSON.stringify({gold:10000,alloy:300,core:30,bag:Array.from({length:24},(_,id)=>({id,uid:id+1,rank:id%5,lv:1,lock:false})),next:25,load:[1,7,13,19,0,0,0,0],run:{research:Array.from({length:40},(_,i)=>i<4?165:0),skills:[0,1,2]}}))
await p.reload()
const tap=i=>navigate(p,i)
const shot=async name=>{
 await p.screenshot({path:'reports/theme-'+name+'.png'})
 const bad=await p.locator('section article,.showcase,.move-book,.catalog,.detail,.hud-items,.hud-status,.hud-score').evaluateAll(nodes=>nodes.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.className))
 assert.deepEqual(bad,[],name+' overflow '+bad)
}
for(const [i,name] of [[0,'goals'],[1,'gear'],[3,'skills'],[4,'vault']]){
 await tap(i);await shot(name)
 if(i===3)assert.equal(await p.locator('.move-cell i svg').evaluateAll(xs=>xs.filter(e=>e.clientWidth>30).length),6)
 if(i===4)assert(await p.locator('.display-piece').evaluateAll(bs=>bs.length===12&&bs.every(b=>b.scrollHeight<=b.clientHeight+1)))
 if(i===1){await p.locator('.gear-hero').tap();await shot('team');await p.locator('.crew-room [data-close]').tap();await p.locator('.gear-grid button').first().tap();await shot('gear-detail')}
}
await tap(2)
await tap(2)
await p.locator('.hud-zone').waitFor()
await p.setViewportSize({width:320,height:568})
await shot('small')
assert.equal(await p.locator('#heroes,#maps').count(),0)
await p.waitForTimeout(700)
await shot('hud')
await p.locator('.pauseBtn').tap()
await shot('pause')
await p.getByText('정산 후 종료').tap()
await shot('end')
assert.deepEqual(errors,[])
console.log('Screens passed',p.url())
}finally{await browser.close()}
