import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[412,915],[430,932],[768,1024]]){
const page=await b.newPage({isMobile:true,hasTouch:true,viewport:{width,height},deviceScaleFactor:2})
const errors=[];page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(4500)
const now=new Date('2026-12-30T03:00:00Z')
await page.clock.install({time:now})
await page.clock.pauseAt(new Date(+now+1000))
const step=ms=>page.clock.runFor(ms)
await page.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await page.getByRole('button',{name:'게스트로 시작',exact:true}).click()
async function checkScreen(){
 const bad=await page.evaluate(()=>[...document.querySelectorAll('article,button,.hud-items,.hud-status,.hud-score,.hud-clock')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName))
 assert.deepEqual(bad,[],width+' overflow '+bad)
}
await checkScreen()
await step(160)
await page.locator('.town-dock .launch').tap()
await step(160)
await checkScreen()
await page.locator('.hud-zone').waitFor()
const canvas=await page.locator('canvas').boundingBox()
assert(canvas&&canvas.height>canvas.width)
await page.setViewportSize({width,height:height-76})
await step(160)
await page.waitForFunction(()=>{const c=document.querySelector('canvas');return c.clientHeight===innerHeight&&Math.abs(c.height/c.width-innerHeight/c.clientWidth)<.01})
await checkScreen()
await page.setViewportSize({width,height})
const client=await page.context().newCDPSession(page)
for(const type of ['touchStart','touchMove','touchEnd']){
 await client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:type==='touchStart'?200:310,y:height*.65}]})
 await step(type==='touchMove'?680:100)
}
// Control game time while tapping, so the level-up cannot replace a visible pause button in the middle of a gesture.
const pause=async()=>{
 const draft=page.locator('.rewards:not([hidden]) .pick').first()
 if(await draft.isVisible()){await draft.tap();await step(40)}
 await page.locator('.pauseBtn').tap()
 await page.getByText('정산 후 종료').waitFor()
}
await pause()
await page.getByText('계속하기').tap()
await step(160)
await pause()
await page.getByText('정산 후 종료').tap()
await page.getByRole('button',{name:'로비',exact:true}).tap()
await page.evaluate(()=>{const s=JSON.parse(localStorage.ag1);s.bag.push({uid:s.next++,id:0,rank:0,lv:0,lock:false});localStorage.ag1=JSON.stringify(s)})
await page.reload()
await page.locator('.launch').waitFor()
await step(160)
await checkScreen()
await page.getByRole('button',{name:'장비',exact:true}).tap()
await page.locator('.gear-grid button').first().tap()
await page.getByText('상세 정보',{exact:true}).tap()
await page.locator('dialog').getByText('닫기',{exact:true}).tap()
assert.deepEqual(errors,[])
console.log(width,height,'touch flow passed')
await page.context().close()
}
}finally{await b.close()}
