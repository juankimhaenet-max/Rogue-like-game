import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(3000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
const bar=p.locator('.town-dock'),key=bar.locator('.center-key')
const tap=i=>bar.locator('button').nth(i-1).tap()
await key.waitFor()
assert.equal(await bar.locator("button").count(),5)
assert.equal(await p.getByText("보급",{exact:true}).count(),0)
for(const [width,height] of [[390,844],[320,568],[430,932]]){
 await p.setViewportSize({width,height})
 assert.notEqual(await p.locator('.battle-strip .ability').first().evaluate(el=>getComputedStyle(el).backgroundImage),'none')
 await p.locator('.battle-strip').tap()
 await p.locator('.sr-train').waitFor()
 await tap(3)
 await p.getByRole('button',{name:'작전 기록'}).tap()
 await tap(1)
 const box=await bar.boundingBox()
 assert(await bar.locator("button").nth(4).isEnabled())
 for(const i of [1,2,4,5]){
  await tap(i)
  assert.equal(await key.innerText(),'전투')
  assert.equal(await bar.locator('button').nth(i-1).getAttribute('aria-current'),'page')
  assert.deepEqual(await bar.boundingBox(),box)
  assert(await bar.locator('button').evaluateAll(bs=>bs.every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})))
  if(width===390&&i===1)await p.screenshot({path:'reports/dock-team.png'})
 }
 await tap(2)
 await p.locator('.gear-hero').tap()
 await tap(3)
 assert.equal(await key.innerText(),'시작')
 await tap(3)
 await p.locator('.hud-zone').waitFor()
 await p.locator('.pauseBtn').tap()
 await p.getByText('정산 후 종료').tap()
 await p.getByText('메인 화면').tap()
 assert.equal(await key.innerText(),'시작')
}
await p.evaluate(()=>localStorage.ag1=JSON.stringify({gold:1245000,alloy:39244,core:1300,up:[54,20,12,34,85,23],run:{research:Array.from({length:40},(_,i)=>i<3?100:0),skills:[0,1,2]}}))
await p.reload()
await p.locator('.battle-strip').waitFor()
assert.equal(await p.locator('.battle-strip .ability').count(),4)
await p.screenshot({path:'reports/arcade-lobby.png'})
assert.deepEqual(errors,[])
}finally{await browser.close()}
